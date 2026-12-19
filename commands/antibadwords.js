const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "database");
const DEFAULT_WORDS = ["fuck", "shit", "bitch", "bastard", "dick", "pussy", "asshole", "motherfucker", "fuck you", "idiot", "stupid"];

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
  return digits(fallback || sock?.sessionBotId || sock?.__antiwordBotId || sock?.user?.id || sock?.user?.lid);
}
function getFile(botId) { return path.join(DIR, `antiword_${botId}.json`); }
function load(botId) {
  try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; }
}
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }
function getWarnFile(botId) { return path.join(DIR, `antiword_warn_${botId}.json`); }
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

function getText(m) {
  const msg = m.message || {};
  // ✅ FIXED: handle viewOnce V2 + poll + extended properly
  const inner = msg.viewOnceMessage?.message || msg.viewOnceMessageV2?.message || msg.viewOnceMessageV2Extension?.message || msg;
  return inner.conversation || inner.extendedTextMessage?.text || inner.imageMessage?.caption || inner.videoMessage?.caption || inner.documentMessage?.caption || "";
}

function findBadWord(text, words) {
  const t = text.toLowerCase();
  for (const w of words) {
    const word = String(w).toLowerCase().trim();
    if (!word) continue;
    // ✅ FIXED: \b no work for words with symbols, use boundary check both ways
    const esc = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`, "i");
    if (regex.test(t)) return word;
  }
  return null;
}

function attachEngine(sock, config) {
  if (config) {
    sock.__antiwordConfig = config;
    const b = digits(config.botId || config.sessionNumber);
    if (b) sock.__antiwordBotId = b;
  }
  if (!sock || sock.__antiwordAttached) return;
  sock.__antiwordAttached = true;

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      if (type !== 'notify') return;
      for (const m of messages) {
        try {
          if (!m?.message) continue;
          const from = m.key.remoteJid;
          if (!from || !from.endsWith("@g.us")) continue;
          if (m.key.fromMe) continue;
          const text = getText(m);
          if (!text) continue;

          const sender = m.key.participant || m.key.remoteJid;
          const senderIds = getSenderIds(m, sender);
          const me = digits(sender);
          const botId = getBotId(sock);
          if (!botId) continue;
          const db = load(botId);
          const setting = db[from];
          if (!setting || !setting.enabled) continue;
          if (!(setting.words || []).length) continue;

          const badWord = findBadWord(text, setting.words);
          if (!badWord) continue;

          const cfg = sock.__antiwordConfig || config || { mainOwner: [] };
          const { metadata, admins, botAdmin } = await getGroupInfo(sock, from);
          let isAdmin = false;
          for (const id of senderIds) if (admins.has(id)) isAdmin = true;
          if (isAdmin) continue;
          if (isPairedOwner(sock, senderIds) || isMainOwner(senderIds, cfg)) continue;

          // ✅ FIXED: Kick target must be REAL JID, no be LID
          const offenderP = metadata?.participants?.find(p => { const pIds = getAllParticipantIds(p); for (const id of senderIds) if (pIds.has(id)) return true; return false; });
          const offenderJid = m.key.participantAlt || offenderP?.jid || offenderP?.phoneNumber && (offenderP.phoneNumber + "@s.whatsapp.net") || m.key.participant;
          // If still LID, use participantAlt else fallback - WhatsApp go reject LID kick
          const kickJid = offenderJid.includes("@lid") && m.key.participantAlt ? m.key.participantAlt : offenderJid;
          const display = clean(m.key.participantAlt || offenderJid);
          const mode = setting.mode || "delete";

          if (!botAdmin) {
            const warnFile = path.join(DIR, `antiword_nobotadmin_${botId}.json`);
            let last = 0; try { last = JSON.parse(fs.readFileSync(warnFile, "utf8")).last || 0; } catch {}
            if (Date.now() - last > 5 * 60 * 1000) {
              fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(warnFile, JSON.stringify({ last: Date.now() }));
              await sock.sendMessage(from, { text: "⚠️ Antiword is ON but I am not admin, so I cannot delete messages. Make me admin." }).catch(()=>{});
            }
            continue;
          }

          let deleted = false;
          try { await sock.sendMessage(from, { delete: m.key }); deleted = true; } catch (e) { console.log("[ANTIWORD] Delete failed:", e.message); }
          if (!deleted) continue;

          if (mode === "delete") {
            await sock.sendMessage(from, { text: `🚫 @${display} Bad word detected! Message deleted.`, mentions: [kickJid] }).catch(()=>{});
            continue;
          }
          if (mode === "warn") {
            const warns = loadWarn(botId); const key = `${from}_${me}`;
            warns[key] = (warns[key] || 0) + 1; const count = warns[key]; saveWarn(botId, warns);
            if (count >= 3) {
              delete warns[key]; saveWarn(botId, warns);
              await sock.sendMessage(from, { text: `🚫 @${display} Reached 3 bad-word warnings. Removing.`, mentions: [kickJid] }).catch(()=>{});
              try { await sock.groupParticipantsUpdate(from, [kickJid], "remove"); } catch {}
            } else {
              await sock.sendMessage(from, { text: `⚠️ @${display} Bad word! Warning ${count}/3.`, mentions: [kickJid] }).catch(()=>{});
            }
            continue;
          }
          if (mode === "kick") {
            await sock.sendMessage(from, { text: `🚫 @${display} Bad word! You have been removed.`, mentions: [kickJid] }).catch(()=>{});
            try { await sock.groupParticipantsUpdate(from, [kickJid], "remove"); } catch {}
            continue;
          }
        } catch (e) { console.log("[ANTIWORD ERROR]", e.message); }
      }
    } catch {}
  });
  console.log(`✅ ANTIWORD ENGINE ATTACHED for ${getBotId(sock)}`);
}

module.exports = {
  name: "antiword",
  aliases: ["aw", "badword", "antibadword"],
  desc: "Anti bad word - delete / warn / kick + custom word list",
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
    if (!db[chat]) db[chat] = { enabled: false, mode: "delete", words: [...DEFAULT_WORDS] };
    if (!Array.isArray(db[chat].words)) db[chat].words = [...DEFAULT_WORDS];
    const action = (args[0] || "status").toLowerCase();
    const rest = args.slice(1).join(" ").toLowerCase().trim();

    if (action === "on") {
      // ✅ FIXED: .antiword on alone = default to delete, no more dead end
      const mode = (args[1] || "delete").toLowerCase();
      if (!["delete", "warn", "kick"].includes(mode)) return reply(`🚫 *ANTIWORD*\nChoose a mode:\n.antiword on delete\n.antiword on warn\n.antiword on kick`);
      db[chat].enabled = true; db[chat].mode = mode; save(botId, db);
      return reply(`🚫 *ANTIWORD ON*\nMode: ${mode.toUpperCase()}\nWords: ${db[chat].words.length ? db[chat].words.join(", ") : "none - add with .antiword add <word>"}\nBot Admin: ${botAdmin ? "YES ✅" : "NO ❌"}`);
    }
    if (action === "off") { db[chat].enabled = false; save(botId, db); return reply("❌ Antiword disabled."); }
    if (action === "add") {
      if (!rest) return reply("❌ Usage: .antiword add fuck\n.antiword add fuck, bitch, idiot");
      const newWords = rest.split(",").map(w => w.trim()).filter(Boolean);
      for (const w of newWords) if (!db[chat].words.includes(w)) db[chat].words.push(w);
      save(botId, db);
      return reply(`✅ Added: ${newWords.join(", ")}\nTotal words: ${db[chat].words.length}`);
    }
    if (action === "remove" || action === "del" || action === "delete") {
      if (!rest) return reply("❌ Usage: .antiword remove fuck");
      db[chat].words = db[chat].words.filter(w => w !== rest); save(botId, db);
      return reply(`❌ Removed: ${rest}`);
    }
    if (action === "list" || action === "words") {
      const list = db[chat].words;
      if (!list.length) return reply("📋 No bad words set.\nUse: .antiword add fuck, bitch");
      return reply(`📋 *BAD WORDS (${list.length})*\n\n${list.map((w, i) => `${i + 1}. ${w}`).join("\n")}`);
    }
    if (action === "clear") { db[chat].words = []; save(botId, db); return reply("✅ Cleared all bad words."); }
    if (action === "reset") {
      const warns = loadWarn(botId); let cleared = 0;
      for (const k of Object.keys(warns)) { if (k.startsWith(chat + "_")) { delete warns[k]; cleared++; } }
      saveWarn(botId, warns); return reply(`✅ Cleared ${cleared} warn(s).`);
    }
    if (action === "status") {
      const s = db[chat] || {};
      return reply(`🚫 *ANTIWORD*\nStatus: ${s.enabled ? "✅ ON" : "❌ OFF"}\nMode: ${(s.mode || "not selected").toUpperCase()}\nBot Admin: ${botAdmin ? "YES ✅" : "NO ❌"}\nWords: ${(s.words || []).length ? s.words.join(", ") : "none"}\n\n.antiword on delete / warn / kick\n.antiword add fuck, bitch\n.antiword list\n.antiword remove fuck\n.antiword off`);
    }
    return reply("❌ Use: .antiword on delete / warn / kick, add, list, remove, off, status");
  }
};antiword on kick\nBot Admin: ${botAdmin ? "YES ✅" : "NO ❌"}`);
      db[chat].enabled = true; db[chat].mode = mode; save(botId, db);
      return reply(`🚫 *ANTIWORD ON*\nMode: ${mode.toUpperCase()}\nWords: ${db[chat].words.length ? db[chat].words.join(", ") : "none - add with .antiword add <word>"}\nBot Admin: ${botAdmin ? "YES ✅" : "NO ❌"}`);
    }
    if (action === "off") { db[chat].enabled = false; save(botId, db); return reply("❌ Antiword disabled."); }
    if (action === "add") {
      if (!rest) return reply("❌ Usage: .antiword add fuck\n.antiword add fuck, bitch, idiot");
      const newWords = rest.split(",").map(w => w.trim()).filter(Boolean);
      for (const w of newWords) if (!db[chat].words.includes(w)) db[chat].words.push(w);
      save(botId, db);
      return reply(`✅ Added: ${newWords.join(", ")}\nTotal words: ${db[chat].words.length}`);
    }
    if (action === "remove" || action === "del" || action === "delete") {
      if (!rest) return reply("❌ Usage: .antiword remove fuck");
      db[chat].words = db[chat].words.filter(w => w !== rest); save(botId, db);
      return reply(`❌ Removed: ${rest}`);
    }
    if (action === "list" || action === "words") {
      const list = db[chat].words;
      if (!list.length) return reply("📋 No bad words set.\nUse: .antiword add fuck, bitch");
      return reply(`📋 *BAD WORDS (${list.length})*\n\n${list.map((w, i) => `${i + 1}. ${w}`).join("\n")}`);
    }
    if (action === "clear") { db[chat].words = []; save(botId, db); return reply("✅ Cleared all bad words."); }
    if (action === "reset") {
      const warns = loadWarn(botId); let cleared = 0;
      for (const k of Object.keys(warns)) { if (k.startsWith(chat + "_")) { delete warns[k]; cleared++; } }
      saveWarn(botId, warns); return reply(`✅ Cleared ${cleared} warn(s).`);
    }
    if (action === "status") {
      const s = db[chat] || {};
      return reply(`🚫 *ANTIWORD*\nStatus: ${s.enabled ? "✅ ON" : "❌ OFF"}\nMode: ${(s.mode || "not selected").toUpperCase()}\nBot Admin: ${botAdmin ? "YES ✅" : "NO ❌"}\nWords: ${(s.words || []).length ? s.words.join(", ") : "none"}\n\n.antiword on delete / warn / kick\n.antiword add fuck, bitch\n.antiword list\n.antiword remove fuck\n.antiword off`);
    }
    return reply("❌ Use: .antiword on delete / warn / kick, add, list, remove, off, status");
  }
};
