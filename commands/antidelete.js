const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "database");

function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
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

function attachEngine(sock, config) {
  if (config) {
    sock.__antideleteConfig = config;
    const b = digits(config.botId || config.sessionNumber);
    if (b) sock.__antideleteBotId = b;
  }
  if (!sock || sock.__antideleteAttached) return;
  sock.__antideleteAttached = true;

  // ===== CACHE ALL MESSAGES =====
  const cache = new Map();
  sock.__antideleteCache = cache;

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      if (type !== 'notify' && type !== 'append') return;
      for (const m of messages) {
        try {
          if (!m?.message) continue;
          // Cache message for later recovery
          cache.set(m.key.id, m);
          // Keep cache small - max 500
          if (cache.size > 500) {
            const first = cache.keys().next().value;
            cache.delete(first);
          }
        } catch {}
      }
    } catch {}
  });

  // ===== DETECT DELETE / REVOKE =====
  sock.ev.on('messages.update', async (updates) => {
    try {
      for (const upd of updates) {
        try {
          // WhatsApp delete = message with protocolMessage type 0 (REVOKE)
          const revoke = upd.update?.message?.protocolMessage;
          if (!revoke || revoke.type !== 0) continue;

          const deletedKey = revoke.key;
          const from = deletedKey.remoteJid;
          if (!from) continue;

          const botId = getBotId(sock);
          if (!botId) continue;
          const db = load(botId);

          // Check if antidelete ON for this chat (group or DM)
          // For groups: check group setting. For DM: check global or DM setting
          const setting = db[from] || db["global"];
          if (!setting?.enabled) continue;

          const original = cache.get(deletedKey.id);
          if (!original) continue;

          const sender = deletedKey.participant || original.key.participant || from;
          const senderNum = digits(sender);
          // Don't report bot's own deletes
          if (senderNum === digits(sock.user?.id)) continue;

          const text = getText(original);
          const msg = original.message || {};
          const type = msg.imageMessage ? "🖼️ Image" : msg.videoMessage ? "🎥 Video" : msg.audioMessage ? "🎵 Audio" : msg.stickerMessage ? "😀 Sticker" : msg.documentMessage ? "📄 Document" : "💬 Text";

          let report = `╭─❏ 「 ANTI-DELETE 🗑️ 」
│
│ 👀 @${senderNum} deleted a message!
│
│ 📝 Type: ${type}
│ 💬 Message: ${text || "(Media / No text)"}
│ 📍 Chat: ${from.endsWith("@g.us") ? "Group" : "DM"}
│
╰───────────────
> © Powered By PRIME MD ⚡`;

          // In group: send to group. In DM: send to owner / same chat
          if (from.endsWith("@g.us")) {
            await sock.sendMessage(from, { text: report, mentions: [sender + "@s.whatsapp.net" in {} ? sender : sender] }).catch(() => {});
            // Resend media if it was image/video
            try {
              if (msg.imageMessage) {
                const { downloadContentFromMessage } = await import("@whiskeysockets/baileys");
                let buffer = Buffer.from([]);
                const stream = await downloadContentFromMessage(msg.imageMessage, "image");
                for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
                await sock.sendMessage(from, { image: buffer, caption: `🖼️ Deleted image from @${senderNum}`, mentions: [sender] });
              }
              if (msg.videoMessage) {
                const { downloadContentFromMessage } = await import("@whiskeysockets/baileys");
                let buffer = Buffer.from([]);
                const stream = await downloadContentFromMessage(msg.videoMessage, "video");
                for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
                await sock.sendMessage(from, { video: buffer, caption: `🎥 Deleted video from @${senderNum}`, mentions: [sender] });
              }
            } catch {}
          } else {
            // DM delete - send to owner
            const owner = config?.mainOwner?.[0] || process.env.MAIN_OWNER;
            if (owner) await sock.sendMessage(owner + "@s.whatsapp.net", { text: report }).catch(() => {});
          }
        } catch (e) { console.log("[ANTIDELETE UPDATE ERROR]", e.message); }
      }
    } catch {}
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

    // In group: per-group setting. In DM: global
    const chat = from.endsWith("@g.us") ? from : "global";

    if (!from.endsWith("@g.us")) {
      // DM - owner only
      if (!isOwner) return reply("⛔ Only owner can configure antidelete in DM.");
    } else {
      // Group - admin only
      let isAdmin = isOwner;
      try {
        const meta = await sock.groupMetadata(from);
        const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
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
