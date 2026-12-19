const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "database");
function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
const clean = (id = "") => String(id).split("@")[0].split(":")[0];

function getSenderIds(m, sender) {
  const s = new Set();
  const add = (v) => { const d = digits(v); if (d) s.add(d); };
  add(sender); add(m?.sender); add(m?.key?.participant); add(m?.key?.participantAlt); add(m?.key?.remoteJidAlt);
  return s;
}
function getAllParticipantIds(p) {
  const ids = new Set();
  const add = (v) => { const d = digits(v); if (d) ids.add(d); };
  add(p.id); add(p.lid); add(p.phoneNumber); add(p.jid); add(p.pn);
  return ids;
}
function isPairedOwner(sock, senderIds) {
  if (!sock?.user) return false;
  return senderIds.has(digits(sock.user.id)) || (digits(sock.user.lid) && senderIds.has(digits(sock.user.lid)));
}
function isMainOwner(senderIds, config) {
  const list = [...(config?.mainOwner || []), process.env.MAIN_OWNER || "", process.env.OWNER_NUMBER || ""].map(digits).filter(Boolean);
  for (const id of senderIds) if (list.includes(id)) return true;
  return false;
}
function isAnyOwner(sock, m, sender, config) {
  if (m?.key?.fromMe || m?.fromMe) return true;
  if (m?.isOwner) return true;
  const ids = getSenderIds(m, sender);
  return isPairedOwner(sock, ids) || isMainOwner(ids, config);
}

function getBotId(sock, fallback) {
  return digits(fallback || sock?.sessionBotId || sock?.__antibotBotId || sock?.user?.id || sock?.user?.lid);
}
function getFile(botId) { return path.join(DIR, `antibot_${botId}.json`); }
function load(botId) {
  try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; }
}
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }
function getWarnFile(botId) { return path.join(DIR, `antibot_warn_${botId}.json`); }
function loadWarn(botId) {
  try { if (!fs.existsSync(getWarnFile(botId))) return {}; return JSON.parse(fs.readFileSync(getWarnFile(botId), "utf8")); } catch { return {}; }
}
function saveWarn(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getWarnFile(botId), JSON.stringify(data, null, 2)); }

async function getGroupInfo(sock, chat) {
  try {
    const metadata = await sock.groupMetadata(chat);
    const admins = new Set(); let botAdmin = false;
    const botIds = new Set([digits(sock.user?.id), digits(sock.user?.lid)]);
    for (const p of metadata.participants) {
      const pIds = getAllParticipantIds(p);
      if (p.admin === "admin" || p.admin === "superadmin") {
        for (const id of pIds) admins.add(id);
        for (const pid of pIds) if (botIds.has(pid)) botAdmin = true;
      }
    }
    return { metadata, admins, botAdmin };
  } catch { return { metadata: null, admins: new Set(), botAdmin: false }; }
}

// ===== ✅ FIXED DETECT OTHER BOTS - No more BAE5 alone =====
function isBotMessage(m) {
  if (!m) return false;
  const msg = m.message || {};
  const ctx = msg.extendedTextMessage?.contextInfo || msg.imageMessage?.contextInfo || msg.videoMessage?.contextInfo || msg.documentMessage?.contextInfo || {};

  // 1. Strongest: WhatsApp itself mark am as bot
  if (ctx.isBot) return true;
  if (m.key?.participant?.endsWith("@bot")) return true;

  // 2. Bot message stub - WhatsApp bot join / bot message
  if (m.messageStubType === 2) return true;

  // 3. BAE5 / 3EB0 ALONE no be proof - must combine with bot-like behaviour
  // e.g. message ID BAE5 + message na automated (has buttons / list / no normal text) OR sender dey send too fast
  // We NO go delete on BAE5 alone again - too many false positives
  // If you REALLY want strict mode, use .antibot strict on (see below)

  return false;
}
function isBotMessageStrict(m) {
  // Strict mode: BAE5 + (has buttons/list/template OR context isBot)
  if (isBotMessage(m)) return true;
  const id = m.key?.id || "";
  if (!(id.startsWith("BAE5") || id.startsWith("3EB0"))) return false;
  const msg = m.message || {};
  // Automated messages usually get buttons, list, template, or interactive
  if (msg.buttonsMessage || msg.listMessage || msg.templateMessage || msg.interactiveMessage || msg.pollCreationMessage) return true;
  // Bot prefix in text like "🤖" no be proof, skip
  return false;
}

function attachEngine(sock, config) {
  if (config) {
    sock.__antibotConfig = config;
    const b = digits(config.botId || config.sessionNumber);
    if (b) sock.__antibotBotId = b;
  }
  if (!sock || sock.__antibotAttached) return;
  sock.__antibotAttached = true;

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      if (type !== 'notify') return;
      for (const m of messages) {
        try {
          if (!m?.message) continue;
          const from = m.key.remoteJid;
          if (!from || !from.endsWith("@g.us")) continue;
          if (m.key.fromMe) continue;

          const sender = m.key.participant || m.key.remoteJid;
          const senderIds = getSenderIds(m, sender);
          const me = digits(sender);
          const botId = getBotId(sock);
          if (!botId) continue;
          const db = load(botId);
          const setting = db[from];
          if (!setting || !setting.enabled) continue;

          // ✅ Check AFTER load setting, so strict mode fit work
          const isBot = setting.strict ? isBotMessageStrict(m) : isBotMessage(m);
          if (!isBot) continue;

          const cfg = sock.__antibotConfig || config || { mainOwner: [] };
          const { metadata, admins, botAdmin } = await getGroupInfo(sock, from);
          let isAdmin = false;
          for (const id of senderIds) if (admins.has(id)) isAdmin = true;
          if (isAdmin) continue;
          if (isPairedOwner(sock, senderIds) || isMainOwner(senderIds, cfg)) continue;

          // ✅ FIXED: Allowlist check ALL ids - LID + phone
          const allow = setting.allowlist || [];
          let allowed = false;
          for (const id of senderIds) if (allow.includes(id) || allow.includes(digits(id))) allowed = true;
          if (allowed) continue;

          // ✅ FIXED: Kick must use REAL JID, no be LID
          const offenderP = metadata?.participants?.find(p => { const pIds = getAllParticipantIds(p); for (const id of senderIds) if (pIds.has(id)) return true; return false; });
          const kickJid = m.key.participantAlt || offenderP?.jid || offenderP?.phoneNumber && (offenderP.phoneNumber + "@s.whatsapp.net") || m.key.participant;
          const display = clean(m.key.participantAlt || kickJid);
          const mode = setting.mode || "delete";

          if (!botAdmin) {
            const warnFile = path.join(DIR, `antibot_nobotadmin_${botId}.json`);
            let last = 0; try { last = JSON.parse(fs.readFileSync(warnFile, "utf8")).last || 0; } catch {}
            if (Date.now() - last > 5 * 60 * 1000) {
              fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(warnFile, JSON.stringify({ last: Date.now() }));
              await sock.sendMessage(from, { text: "⚠️ Antibot is ON but I am not admin, so I cannot delete bot messages. Make me admin." }).catch(()=>{});
            }
            continue;
          }

          let deleted = false;
          try { await sock.sendMessage(from, { delete: m.key }); deleted = true; } catch (e) { console.log("[ANTIBOT] Delete failed:", e.message); }
          if (!deleted) continue;

          if (mode === "delete") {
            await sock.sendMessage(from, { text: `🤖 @${display} Bots are not allowed here. Message deleted.`, mentions: [kickJid] }).catch(()=>{});
            continue;
          }
          if (mode === "warn") {
            const warns = loadWarn(botId); const key = `${from}_${me}`;
            warns[key] = (warns[key] || 0) + 1; const count = warns[key]; saveWarn(botId, warns);
            if (count >= 3) {
              delete warns[key]; saveWarn(botId, warns);
              await sock.sendMessage(from, { text: `🤖 @${display} Reached 3 bot warnings. Removing bot.`, mentions: [kickJid] }).catch(()=>{});
              try { await sock.groupParticipantsUpdate(from, [kickJid], "remove"); } catch {}
            } else {
              await sock.sendMessage(from, { text: `⚠️ @${display} Bots not allowed. Warning ${count}/3.`, mentions: [kickJid] }).catch(()=>{});
            }
            continue;
          }
          if (mode === "kick") {
            await sock.sendMessage(from, { text: `🤖 @${display} Bots not allowed. Bot removed.`, mentions: [kickJid] }).catch(()=>{});
            try { await sock.groupParticipantsUpdate(from, [kickJid], "remove"); } catch {}
            continue;
          }
        } catch (e) { console.log("[ANTIBOT ERROR]", e.message); }
      }
    } catch {}
  });
  console.log(`✅ ANTIBOT ENGINE ATTACHED for ${getBotId(sock)}`);
}

module.exports = {
  name: "antibot",
  aliases: ["ab", "antibots", "nobots"],
  desc: "Anti bot - delete / warn / kick other bots",
  category: "Group",
  ownerOnly: false,
  attachEngine,
  onMessage: async (a, b) => { try { const sock = a?.sock || a; const cfg = a?.config || b?.config; if (sock) attachEngine(sock, cfg); } catch {} },
  execute: async (a, b, c) => {
    let sock, m, args, from, sender, isOwner, config, reply, number;
    if (a && a.sock) { ({ sock, m, args = [], from, sender, isOwner, config, reply, number } = a); }
    else { sock = a; m = b; const ctx = c || {}; args = ctx.args || []; from = ctx.from || m?.chat || m?.from; sender = ctx.sender || m?.sender; isOwner = ctx.isOwner || m?.isOwner; config = ctx.config; reply = ctx.reply || m?.reply; number = ctx.number; }
    if (!reply) reply = async (txt) => await sock.sendMessage(from, { text: txt }, { quoted: m });
    if (!config) config = { mainOwner: [] };
    attachEngine(sock, config);
    const chat = from;
    if (!chat || !chat.endsWith("@g.us")) return reply("❌ This command works inside groups only.");
    const info = await getGroupInfo(sock, chat); const admins = info.admins; const botAdmin = info.botAdmin;
    const senderIds = getSenderIds(m, sender);
    let isSenderAdmin = false; for (const id of senderIds) if (admins.has(id)) isSenderAdmin = true;
    if (!isSenderAdmin && !isAnyOwner(sock, m, sender, config)) return reply("⛔ Only group admins and bot owners can configure this.");
    const botId = getBotId(sock, number || config?.botId || config?.sessionNumber);
    if (!botId) return reply("❌ Bot not ready yet, try again in 5 seconds.");
    const db = load(botId);
    if (!db[chat]) db[chat] = { enabled: false, mode: "delete", allowlist: [], strict: false };
    if (!Array.isArray(db[chat].allowlist)) db[chat].allowlist = [];
    const action = (args[0] || "status").toLowerCase();
    const mode = (args[1] || "").toLowerCase();

    if (action === "on") {
      // ✅ FIXED: .antibot on alone = delete
      const m2 = ["delete", "warn", "kick"].includes(mode) ? mode : "delete";
      db[chat].enabled = true; db[chat].mode = m2; save(botId, db);
      return reply(`🤖 *ANTIBOT ON*\nMode: ${m2.toUpperCase()}\nStrict: ${db[chat].strict ? "ON (BAE5+buttons)" : "OFF (only WhatsApp-marked bots)"}\nBot Admin: ${botAdmin ? "YES ✅" : "NO ❌ - Make bot admin"}\nAdmins exempt ✅`);
    }
    if (action === "off") { db[chat].enabled = false; save(botId, db); return reply("❌ Antibot disabled."); }
    if (action === "strict") {
      const v = (args[1] || "").toLowerCase();
      if (!["on", "off"].includes(v)) return reply("Usage: .antibot strict on/off\nStrict = also delete BAE5 + buttons/list messages (fit delete some normal users, use with care)");
      db[chat].strict = v === "on"; save(botId, db);
      return reply(`✅ Strict mode ${v === "on" ? "ON" : "OFF"}`);
    }
    if (action === "allow") {
      const num = String(args[1] || "").replace(/[^0-9]/g, "");
      if (!num) return reply("❌ Usage: .antibot allow 234810xxxxxxx");
      if (db[chat].allowlist.includes(num)) return reply(`⚠️ ${num} already allowed.`);
      db[chat].allowlist.push(num); save(botId, db); return reply(`✅ Allowed bot: ${num}`);
    }
    if (action === "unallow") {
      const num = String(args[1] || "").replace(/[^0-9]/g, "");
      db[chat].allowlist = db[chat].allowlist.filter(w => w !== num); save(botId, db); return reply(`❌ Removed from allowlist: ${num}`);
    }
    if (action === "allowlist") {
      const list = db[chat].allowlist;
      if (!list.length) return reply("📋 Allowlist empty.\nUse: .antibot allow 234810xxxxxxx");
      return reply(`📋 *ANTIBOT ALLOWLIST*\n\n${list.map((w, i) => `${i + 1}. ${w}`).join("\n")}`);
    }
    if (action === "reset") {
      const warns = loadWarn(botId); let cleared = 0;
      for (const k of Object.keys(warns)) { if (k.startsWith(chat + "_")) { delete warns[k]; cleared++; } }
      saveWarn(botId, warns); return reply(`✅ Cleared ${cleared} warn(s).`);
    }
    if (action === "status") {
      const s = db[chat] || {};
      return reply(`🤖 *ANTIBOT*\nStatus: ${s.enabled ? "✅ ON" : "❌ OFF"}\nMode: ${(s.mode || "not selected").toUpperCase()}\nStrict: ${s.strict ? "ON" : "OFF"}\nBot Admin: ${botAdmin ? "YES ✅" : "NO ❌"}\nAllowlist: ${(s.allowlist || []).length ? s.allowlist.join(", ") : "none"}\n\n.antibot on delete / warn / kick\n.antibot strict on/off\n.antibot off\n.antibot allow 234810xxxxxxx\n.antibot reset`);
    }
    return reply("❌ Use: .antibot on delete / warn / kick, off, status, allow, reset");
  }
};
