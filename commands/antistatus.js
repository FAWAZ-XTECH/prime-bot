const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "database");

function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function getBotId(sock, fallback) {
  return digits(fallback || sock?.sessionBotId || sock?.__antistatusBotId || sock?.user?.id || sock?.user?.lid);
}
function getFile(botId) { return path.join(DIR, `antistatus_${botId}.json`); }
function load(botId) {
  try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; }
}
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }

function attachEngine(sock, config) {
  if (config) {
    sock.__antistatusConfig = config;
    const b = digits(config.botId || config.sessionNumber);
    if (b) sock.__antistatusBotId = b;
  }
  if (!sock || sock.__antistatusAttached) return;
  sock.__antistatusAttached = true;

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      if (type !== 'notify') return;
      for (const m of messages) {
        try {
          if (!m?.message) continue;
          if (m.key.fromMe) continue;
          // Only status
          if (m.key.remoteJid !== "status@broadcast") continue;

          const botId = getBotId(sock);
          if (!botId) continue;
          const db = load(botId);
          const setting = db["global"];
          if (!setting?.enabled) continue;

          const sender = m.key.participant || m.key.remoteJid;
          const senderNum = digits(sender);

          // ===== 1. AUTO VIEW STATUS - Mark as read =====
          if (setting.autoView) {
            try {
              await sock.readMessages([m.key]);
            } catch {}
          }

          // ===== 2. SAVE STATUS - Forward to Owner DM =====
          if (setting.saveStatus) {
            const msg = m.message || {};
            const text = msg.conversation || msg.extendedTextMessage?.text || msg.imageMessage?.caption || msg.videoMessage?.caption || "";
            const isImage = !!msg.imageMessage;
            const isVideo = !!msg.videoMessage;
            const isText = !isImage && !isVideo;

            const owner = config?.mainOwner?.[0] || process.env.MAIN_OWNER;
            if (!owner) continue;
            const ownerJid = String(owner).replace(/[^0-9]/g, "") + "@s.whatsapp.net";

            let header = `╭─❏ 「 STATUS SAVED 📱 」
│
│ 👤 From: @${senderNum}
│ 📝 Type: ${isImage ? "🖼️ Image" : isVideo ? "🎥 Video" : "💬 Text"}
│ 💬 Caption: ${text || "No caption"}
│
╰───────────────
> © Powered By PRIME MD ⚡`;

            await sock.sendMessage(ownerJid, { text: header, mentions: [sender] });

            try {
              const { downloadContentFromMessage } = await import("@whiskeysockets/baileys");
              if (isImage) {
                let buffer = Buffer.from([]);
                const stream = await downloadContentFromMessage(msg.imageMessage, "image");
                for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
                await sock.sendMessage(ownerJid, { image: buffer, caption: `🖼️ Status from @${senderNum}` });
              }
              if (isVideo) {
                let buffer = Buffer.from([]);
                const stream = await downloadContentFromMessage(msg.videoMessage, "video");
                for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
                await sock.sendMessage(ownerJid, { video: buffer, caption: `🎥 Status from @${senderNum}` });
              }
              if (isText && text) {
                await sock.sendMessage(ownerJid, { text: `💬 Status text from @${senderNum}:\n\n${text}` });
              }
            } catch (e) { console.log("[ANTISTATUS Download failed]", e.message); }
          }
        } catch (e) { console.log("[ANTISTATUS ERROR]", e.message); }
      }
    } catch {}
  });
  console.log(`✅ ANTISTATUS ENGINE ATTACHED for ${getBotId(sock)}`);
}

module.exports = {
  name: "antistatus",
  aliases: ["status", "autostatus", "savestatus"],
  desc: "Anti Status - Auto view + Save status to Owner DM",
  category: "Owner",
  ownerOnly: true, // ONLY OWNER - privacy
  attachEngine,
  onMessage: async (a, b) => { try { const sock = a?.sock || a; const cfg = a?.config || b?.config; if (sock) attachEngine(sock, cfg); } catch {} },

  execute: async (a, b, c) => {
    let sock, m, args, from, sender, isOwner, config, reply, number;
    if (a && a.sock) { ({ sock, m, args = [], from, sender, isOwner, config, reply, number } = a); }
    else { sock = a; m = b; const ctx = c || {}; args = ctx.args || []; from = ctx.from || m?.chat || m?.from; sender = ctx.sender || m?.sender; isOwner = ctx.isOwner || m?.isOwner; config = ctx.config; reply = ctx.reply || m?.reply; number = ctx.number; }
    if (!reply) reply = async (txt) => await sock.sendMessage(from, { text: txt }, { quoted: m });
    if (!config) config = { mainOwner: [] };
    attachEngine(sock, config);

    const botId = getBotId(sock, number || config?.botId || config?.sessionNumber);
    const db = load(botId);
    if (!db["global"]) db["global"] = { enabled: false, autoView: true, saveStatus: true };

    const action = (args[0] || "status").toLowerCase();
    const sub = (args[1] || "").toLowerCase();

    if (action === "on") {
      db["global"].enabled = true; save(botId, db);
      return reply("✅ *ANTISTATUS ON*\n• Auto-view status ✅\n• Save status to your DM ✅");
    }
    if (action === "off") {
      db["global"].enabled = false; save(botId, db);
      return reply("❌ *ANTISTATUS OFF*");
    }
    if (action === "view") {
      // .antistatus view on / off - only auto-view, no save
      const enable = sub === "on";
      db["global"].autoView = enable; db["global"].enabled = true; save(botId, db);
      return reply(enable ? "✅ Auto-View ON" : "❌ Auto-View OFF");
    }
    if (action === "save") {
      // .antistatus save on / off - only save, no view
      const enable = sub === "on";
      db["global"].saveStatus = enable; db["global"].enabled = true; save(botId, db);
      return reply(enable ? "✅ Save Status ON - Statuses sent to your DM" : "❌ Save Status OFF");
    }
    if (action === "status") {
      const s = db["global"];
      return reply(`📱 *ANTISTATUS*\nStatus: ${s.enabled ? "✅ ON" : "❌ OFF"}\nAuto-View: ${s.autoView ? "✅ ON" : "❌ OFF"}\nSave to DM: ${s.saveStatus ? "✅ ON" : "❌ OFF"}\n\n.antistatus on\n.antistatus off\n.antistatus view on/off\n.antistatus save on/off`);
    }
    return reply("❌ Use: .antistatus on / off / view / save / status");
  }
};
