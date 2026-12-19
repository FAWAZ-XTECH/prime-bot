const fs = require("fs");
const path = require("path");
const { downloadContentFromMessage } = require("@whiskeysockets/baileys");

const DIR = path.join(__dirname, "..", "database");

function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function clean(v) { return String(v || "").split(":")[0].split("@")[0]; }
function toJid(v) {
  const c = clean(v);
  if (!c) return null;
  if (String(v).includes("@lid")) return c + "@lid";
  return c + "@s.whatsapp.net";
}
function getBotId(sock, fallback) {
  return digits(fallback || sock?.sessionBotId || sock?.__antistatusBotId || sock?.user?.id || sock?.user?.lid);
}
function getFile(botId) { return path.join(DIR, `antistatus_${botId}.json`); }
function load(botId) {
  try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; }
}
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }

function unwrap(msg = {}) {
  return msg.ephemeralMessage?.message || msg.viewOnceMessage?.message || msg.viewOnceMessageV2?.message || msg;
}

async function downloadMedia(msg, type) {
  let buffer = Buffer.from([]);
  const stream = await downloadContentFromMessage(msg, type);
  for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
  return buffer;
}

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
      if (type !== 'notify' && type !== 'append') return;
      for (const m of messages) {
        try {
          if (!m?.message) continue;
          if (m.key.fromMe) continue;
          if (m.key.remoteJid !== "status@broadcast") continue;

          const botId = getBotId(sock);
          if (!botId) continue;
          const db = load(botId);
          const setting = db["global"];
          if (!setting?.enabled) continue;

          const senderRaw = m.key.participant || m.key.remoteJid;
          const senderJid = toJid(senderRaw);
          const senderNum = digits(senderRaw);

          // ===== 1. AUTO VIEW =====
          if (setting.autoView) {
            try { await sock.readMessages([m.key]); } catch {}
          }

          // ===== 2. SAVE STATUS =====
          if (setting.saveStatus) {
            const msg = unwrap(m.message);
            const text = msg.conversation || msg.extendedTextMessage?.text || msg.imageMessage?.caption || msg.videoMessage?.caption || msg.documentMessage?.caption || "";
            const isImage = !!msg.imageMessage;
            const isVideo = !!msg.videoMessage;
            const isAudio = !!msg.audioMessage;
            const isSticker = !!msg.stickerMessage;
            const isText = !isImage && !isVideo && !isAudio && !isSticker;

            const cfg = sock.__antistatusConfig || config || {};
            const owner = cfg.mainOwner?.[0] || process.env.MAIN_OWNER || process.env.OWNER_NUMBER;
            if (!owner) continue;
            const ownerJid = digits(owner) + "@s.whatsapp.net";

            // Don't forward bot's own status
            if (senderNum === digits(sock.user?.id) || senderNum === digits(sock.user?.lid)) continue;

            let header = `╭─❏ 「 STATUS SAVED 📱 」\n│\n│ 👤 From: @${senderNum}\n│ 📝 Type: ${isImage ? "🖼️ Image" : isVideo ? "🎥 Video" : isAudio ? "🎵 Audio" : isSticker ? "😀 Sticker" : "💬 Text"}\n│ 💬 Caption: ${text || "No caption"}\n│\n╰───────────────\n> © Powered By PRIME MD ⚡`;

            await sock.sendMessage(ownerJid, { text: header, mentions: [senderJid] });

            try {
              if (isImage) {
                const buf = await downloadMedia(msg.imageMessage, "image");
                await sock.sendMessage(ownerJid, { image: buf, caption: `🖼️ Status from @${senderNum}`, mentions: [senderJid] });
              } else if (isVideo) {
                const buf = await downloadMedia(msg.videoMessage, "video");
                await sock.sendMessage(ownerJid, { video: buf, caption: `🎥 Status from @${senderNum}`, mentions: [senderJid] });
              } else if (isAudio) {
                const buf = await downloadMedia(msg.audioMessage, "audio");
                await sock.sendMessage(ownerJid, { audio: buf, mimetype: "audio/mp4", ptt: msg.audioMessage?.ptt || false });
              } else if (isSticker) {
                const buf = await downloadMedia(msg.stickerMessage, "sticker");
                await sock.sendMessage(ownerJid, { sticker: buf });
              } else if (isText && text) {
                // Already in header, don't double-send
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
  ownerOnly: true,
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
      const enable = sub === "on";
      db["global"].autoView = enable; db["global"].enabled = true; save(botId, db);
      return reply(enable ? "✅ Auto-View ON" : "❌ Auto-View OFF");
    }
    if (action === "save") {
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
