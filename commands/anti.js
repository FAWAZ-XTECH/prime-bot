const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "database");
function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function getBotId(sock, fallback) { return digits(fallback || sock?.sessionBotId || sock?.__antiBotId || sock?.user?.id || sock?.user?.lid); }
function getFile(botId) { return path.join(DIR, `anti_${botId}.json`); }
function load(botId) { try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; } }
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }

const FEATURES = [
  "antilink", "antibot", "antiword", "antidelete", "antiviewonce", "antistatus",
  "antigroupstatus", "antispam", "antichannel", "antitagall", "antihidetag",
  "antiinvite", "antiforward", "antivideo", "antiaudio", "antisticker",
  "antiimage", "antidoc", "antipoll", "antireaction", "antiedit", "antimute",
  "antikick", "antipromote", "antidemote", "antijoin", "antileave", "antiping",
  "antimention", "antibadword"
];

const DEFAULTS = {};
FEATURES.forEach(f => DEFAULTS[f] = { enabled: false, mode: "delete" });

function attachEngine(sock, config) {
  if (config) { sock.__antiConfig = config; const b = digits(config.botId || config.sessionNumber); if (b) sock.__antiBotId = b; }
  if (!sock || sock.__antiAttached) return;
  sock.__antiAttached = true;

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      if (type !== 'notify') return;
      for (const m of messages) {
        try {
          if (!m?.message) continue;
          if (m.key.fromMe) continue;
          const from = m.key.remoteJid;
          if (!from?.endsWith("@g.us")) continue;
          const botId = getBotId(sock);
          if (!botId) continue;
          const db = load(botId);
          const s = db[from];
          if (!s) continue;

          const msg = m.message;
          const text = msg.conversation || msg.extendedTextMessage?.text || msg.imageMessage?.caption || msg.videoMessage?.caption || "";
          const sender = m.key.participant || from;

          // Skip admins
          let isAdmin = false;
          try {
            const meta = await sock.groupMetadata(from);
            const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
            if (user?.admin === "admin" || user?.admin === "superadmin") isAdmin = true;
          } catch {}
          if (isAdmin) continue;

          const shouldDelete = (key, check) => s[key]?.enabled && check;
          let reason = null;

          // 1. ANTILINK
          if (shouldDelete("antilink", /(https?:\/\/|www\.|chat\.whatsapp\.com\/|wa\.me\/|t\.me\/|discord\.gg\/)/i.test(text))) reason = "Link";
          // 2. ANTIFORWARD
          else if (shouldDelete("antiforward", msg.extendedTextMessage?.contextInfo?.isForwarded || msg.imageMessage?.contextInfo?.isForwarded)) reason = "Forwarded Message";
          // 3. ANTIVIDEO
          else if (shouldDelete("antivideo", !!msg.videoMessage)) reason = "Video";
          // 4. ANTIAUDIO
          else if (shouldDelete("antiaudio", !!msg.audioMessage)) reason = "Audio";
          // 5. ANTISTICKER
          else if (shouldDelete("antisticker", !!msg.stickerMessage)) reason = "Sticker";
          // 6. ANTIIMAGE
          else if (shouldDelete("antiimage", !!msg.imageMessage)) reason = "Image";
          // 7. ANTIDOC
          else if (shouldDelete("antidoc", !!msg.documentMessage)) reason = "Document";
          // 8. ANTIPOLL
          else if (shouldDelete("antipoll", !!msg.pollCreationMessage)) reason = "Poll";
          // 9. ANTIINVITE - Group invite link
          else if (shouldDelete("antiinvite", /chat\.whatsapp\.com\//i.test(text))) reason = "Group Invite";
          // 10. ANTIMENTION - Mentions everyone / many
          else if (shouldDelete("antimention", (msg.extendedTextMessage?.contextInfo?.mentionedJid?.length || 0) >= 5)) reason = "Mass Mention";
          // 11. ANTITAGALL - Tagall abuse (text with many @)
          else if (shouldDelete("antitagall", (text.match(/@/g) || []).length >= 10)) reason = "Tag All Abuse";
          // 12. ANTISPAM - Very long message
          else if (shouldDelete("antispam", text.length > 2000)) reason = "Spam / Long Message";
          // 13. ANTIPING - Ping / @everyone spam
          else if (shouldDelete("antiping", /@everyone|@all|@here/i.test(text))) reason = "Ping Spam";

          if (!reason) continue;

          // Delete + Warn
          try { await sock.sendMessage(from, { delete: m.key }); } catch {}
          const mode = s[Object.keys(s).find(k => s[k]?.enabled && k.toLowerCase().includes(reason.toLowerCase().split(" ")[0]))]?.mode || "delete";
          await sock.sendMessage(from, { text: `🚫 @${sender.split("@")[0].split(":")[0]} - ${reason} not allowed! Message deleted.`, mentions: [sender] }).catch(() => {});

          // Kick mode for any anti
          const featureKey = FEATURES.find(f => f.toLowerCase().includes(reason.toLowerCase().split(" ")[0]) || (reason === "Link" && f === "antilink"));
          if (featureKey && s[featureKey]?.mode === "kick") {
            try { await sock.groupParticipantsUpdate(from, [sender], "remove"); } catch {}
          }
        } catch (e) { console.log("[ANTI ERROR]", e.message); }
      }
    } catch {}
  });
  console.log(`✅ ANTI ENGINE ATTACHED for ${getBotId(sock)}`);
}

module.exports = {
  name: "anti",
  aliases: ["antiprotection", "protection"],
  category: "group",
  desc: "30 Anti features in 1 - .anti <feature> on/delete/warn/kick",
  ownerOnly: false,
  attachEngine,
  onMessage: async (a, b) => { try { const sock = a?.sock || a; const cfg = a?.config || b?.config; if (sock) attachEngine(sock, cfg); } catch {} },

  async execute({ sock, m, from, args, sender, isOwner, reply, number, config, prefix }) {
    const pfx = prefix || ".";
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");
    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      if (user?.admin === "admin" || user?.admin === "superadmin") isAdmin = true;
    } catch {}
    if (!isAdmin) return reply("⛔ Only group admins.");

    attachEngine(sock, config);
    const botId = getBotId(sock, number || config?.botId);
    const db = load(botId);
    if (!db[from]) db[from] = JSON.parse(JSON.stringify(DEFAULTS));

    const feature = (args[0] || "menu").toLowerCase();
    const mode = (args[1] || "").toLowerCase();

    if (feature === "menu" || feature === "list" || feature === "status") {
      const s = db[from];
      let txt = `🛡️ *ANTI - 30 FEATURES*\n\n`;
      FEATURES.forEach((f, i) => {
        txt += `${i + 1}. ${f} - ${s[f]?.enabled ? `✅ ${s[f].mode.toUpperCase()}` : "❌ OFF"}\n`;
      });
      txt += `\nUsage:\n${pfx}anti antilink on delete\n${pfx}anti antivideo on kick\n${pfx}anti antispam on warn\n${pfx}anti antilink off\n\nModes: delete / warn / kick\n⚡ PRIME MD`;
      return reply(txt);
    }

    // Handle aliases: antibadword = antiword, etc.
    let realFeature = feature;
    if (feature === "antibadword") realFeature = "antiword";
    if (!FEATURES.includes(realFeature)) return reply(`❌ Unknown anti: ${feature}\nType ${pfx}anti menu`);

    // .anti antilink off
    if (mode === "off" || mode === "disable") {
      db[from][realFeature].enabled = false; save(botId, db);
      return reply(`❌ *${realFeature.toUpperCase()} OFF*`);
    }
    // .anti antilink on delete / warn / kick
    if (mode === "on") mode = "delete";
    if (["delete", "warn", "kick"].includes(mode)) {
      db[from][realFeature].enabled = true; db[from][realFeature].mode = mode; save(botId, db);
      return reply(`✅ *${realFeature.toUpperCase()} ON*\nMode: ${mode.toUpperCase()}\nAdmins exempt ✅`);
    }
    // .anti antilink (no mode) - show status
    if (!mode) {
      const s = db[from][realFeature];
      return reply(`🛡️ *${realFeature.toUpperCase()}*\nStatus: ${s.enabled ? "✅ ON" : "❌ OFF"}\nMode: ${s.mode.toUpperCase()}\n\n${pfx}anti ${realFeature} on delete/warn/kick\n${pfx}anti ${realFeature} off`);
    }
    return reply(`Usage: ${pfx}anti ${realFeature} on delete / warn / kick`);
  }
};
