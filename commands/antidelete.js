const fs = require("fs");
const path = require("path");
const { downloadContentFromMessage } = require("@whiskeysockets/baileys");

const DIR = path.join(__dirname, "..", "database");

function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function clean(v) { return String(v || "").split(":")[0].split("@")[0]; }
function toJid(v) {
  const c = clean(v);
  if (!c) return null;
  // Keep original domain if it was @lid
  if (String(v).includes("@lid")) return c + "@lid";
  return c + "@s.whatsapp.net";
}
function getBotId(sock, fallback) {
  return digits(fallback || sock?.sessionBotId || sock?.__antideleteBotId || sock?.user?.id || sock?.user?.lid);
}
function getFile(botId) { return path.join(DIR, `antidelete_${botId}.json`); }
function load(botId) {
  try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; }
}
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }

function getText(m) {
  const msg = m.message || {};
  return msg.conversation || msg.extendedTextMessage?.text || msg.imageMessage?.caption || msg.videoMessage?.caption || msg.documentMessage?.caption || "";
}

async function downloadMedia(msg, type) {
  let buffer = Buffer.from([]);
  const stream = await downloadContentFromMessage(msg, type);
  for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
  return buffer;
}

function attachEngine(sock, config) {
  if (config) {
    sock.__antideleteConfig = config;
    const b = digits(config.botId || config.sessionNumber);
    if (b) sock.__antideleteBotId = b;
  }
  if (!sock || sock.__antideleteAttached) return;
  sock.__antideleteAttached = true;

  const cache = new Map();
  sock.__antideleteCache = cache;

  // ===== CACHE ALL MESSAGES =====
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify' && type !== 'append') return;
    for (const m of messages) {
      if (!m?.message || !m.key?.id) continue;
      cache.set(m.key.id, m);
      if (cache.size > 1000) cache.delete(cache.keys().next().value);
    }
  });

  // ===== DETECT DELETE / REVOKE =====
  sock.ev.on('messages.update', async (updates) => {
    for (const upd of updates) {
      try {
        const revoke = upd.update?.message?.protocolMessage;
        if (!revoke || revoke.type !== 0) continue;

        const deletedKey = revoke.key;
        const from = deletedKey.remoteJid;
        if (!from) continue;

        const botId = getBotId(sock);
        if (!botId) continue;
        const db = load(botId);
        const setting = db[from] || db["global"];
        if (!setting?.enabled) continue;

        const original = cache.get(deletedKey.id);
        if (!original) continue;

        const senderRaw = deletedKey.participant || original.key.participant || from;
        const senderJid = toJid(senderRaw);
        const senderNum = digits(senderRaw);
        if (senderNum === digits(sock.user?.id) || senderNum === digits(sock.user?.lid)) continue;

        const text = getText(original);
        const msg = original.message || {};
        const type = msg.imageMessage ? "🖼️ Image" : msg.videoMessage ? "🎥 Video" : msg.audioMessage ? "🎵 Audio" : msg.stickerMessage ? "😀 Sticker" : msg.documentMessage ? "📄 Document" : "💬 Text";

        let report = `╭─❏ 「 ANTI-DELETE 🗑️ 」\n│\n│ 👀 @${senderNum} deleted a message!\n│\n│ 📝 Type: ${type}\n│ 💬 Message: ${text || "(Media / No text)"}\n│ 📍 Chat: ${from.endsWith("@g.us") ? "Group" : "DM"}\n│\n╰───────────────\n> © Powered By PRIME MD ⚡`;

        if (from.endsWith("@g.us")) {
          await sock.sendMessage(from, { text: report, mentions: [senderJid] }).catch(() => {});
          try {
            if (msg.imageMessage) {
              const buf = await downloadMedia(msg.imageMessage, "image");
              await sock.sendMessage(from, { image: buf, caption: `🖼️ Deleted image from @${senderNum}`, mentions: [senderJid] });
            }
            if (msg.videoMessage) {
              const buf = await downloadMedia(msg.videoMessage, "video");
              await sock.sendMessage(from, { video: buf, caption: `🎥 Deleted video from @${senderNum}`, mentions: [senderJid] });
            }
            if (msg.audioMessage) {
              const buf = await downloadMedia(msg.audioMessage, "audio");
              await sock.sendMessage(from, { audio: buf, mimetype: "audio/mp4", ptt: true });
            }
            if (msg.stickerMessage) {
              const buf = await downloadMedia(msg.stickerMessage, "sticker");
              await sock.sendMessage(from, { sticker: buf });
            }
          } catch (e) { console.log("[ANTIDELETE MEDIA ERROR]", e.message); }
        } else {
          const owner = config?.mainOwner?.[0] || process.env.MAIN_OWNER;
          if (owner) await sock.sendMessage(digits(owner) + "@s.whatsapp.net", { text: report }).catch(() => {});
        }
      } catch (e) { console.log("[ANTIDELETE UPDATE ERROR]", e.message); }
    }
  });
  console.log(`✅ ANTIDELETE ENGINE ATTACHED for ${getBotId(sock)}`);
}

module.exports = {
  name: "antidelete",
  aliases: ["antirevoke", "ad", "antidel"],
  desc: "Anti Delete - Bot shows deleted messages",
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

    const action = (args[0] || "status").toLowerCase();
    const botId = getBotId(sock, number || config?.botId || config?.sessionNumber);
    const db = load(botId);
    const chat = from.endsWith("@g.us") ? from : "global";

    if (!from.endsWith("@g.us")) {
      if (!isOwner) return reply("⛔ Only owner can configure antidelete in DM.");
    } else {
      let isAdmin = isOwner;
      try {
        const meta = await sock.groupMetadata(from);
        const userNum = clean(sender);
        const user = meta.participants.find(p => clean(p.id) === userNum);
        if (user?.admin === "admin" || user?.admin === "superadmin") isAdmin = true;
      } catch {}
      if (!isAdmin) return reply("⛔ Only group admins can configure antidelete.");
    }

    if (action === "on") {
      db[chat] = { enabled: true }; save(botId, db);
      return reply("✅ *ANTIDELETE ON*\nBot will show deleted messages.");
    }
    if (action === "off") {
      db[chat] = { enabled: false }; save(botId, db);
      return reply("❌ *ANTIDELETE OFF*");
    }
    if (action === "status") {
      const s = db[chat];
      return reply(`🗑️ *ANTIDELETE*\nStatus: ${s?.enabled ? "✅ ON" : "❌ OFF"}\n\n.antidelete on\n.antidelete off`);
    }
    return reply("❌ Use: .antidelete on / off / status");
  }
};
