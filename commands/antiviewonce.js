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
  return digits(fallback || sock?.sessionBotId || sock?.__antiviewonceBotId || sock?.user?.id || sock?.user?.lid);
}
function getFile(botId) { return path.join(DIR, `antiviewonce_${botId}.json`); }
function load(botId) {
  try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; }
}
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }

// ✅ Unwrap ephemeral -> viewOnce -> inner
function extractViewOnce(m) {
  const msg = m.message || {};
  const candidates = [
    msg,
    msg.ephemeralMessage?.message,
    msg.viewOnceMessage,
    msg.viewOnceMessageV2,
    msg.ephemeralMessage?.message?.viewOnceMessage,
    msg.ephemeralMessage?.message?.viewOnceMessageV2,
  ];
  for (const c of candidates) {
    if (!c) continue;
    const vo = c.viewOnceMessage || c.viewOnceMessageV2 || c.viewOnceMessageV2Extension;
    if (vo?.message) return vo.message;
    // Already inner (e.g. ephemeral -> viewOnce already unwrapped)
    if (c.imageMessage || c.videoMessage || c.audioMessage) {
      // Only if parent was viewOnce - check by caller, handled below
    }
  }
  // Direct: ephemeral -> viewOnce
  const direct = msg.ephemeralMessage?.message?.viewOnceMessage?.message
    || msg.ephemeralMessage?.message?.viewOnceMessageV2?.message
    || msg.viewOnceMessage?.message
    || msg.viewOnceMessageV2?.message
    || msg.viewOnceMessageV2Extension?.message;
  return direct || null;
}

async function downloadMedia(mediaMsg, type) {
  let buffer = Buffer.from([]);
  const stream = await downloadContentFromMessage(mediaMsg, type);
  for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
  return buffer;
}

function attachEngine(sock, config) {
  if (config) {
    sock.__antiviewonceConfig = config;
    const b = digits(config.botId || config.sessionNumber);
    if (b) sock.__antiviewonceBotId = b;
  }
  if (!sock || sock.__antiviewonceAttached) return;
  sock.__antiviewonceAttached = true;

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      if (type !== 'notify' && type !== 'append') return;
      for (const m of messages) {
        try {
          if (!m?.message) continue;
          if (m.key.fromMe) continue;
          const from = m.key.remoteJid;
          if (!from) continue;

          const inner = extractViewOnce(m);
          if (!inner) continue;

          const botId = getBotId(sock);
          if (!botId) continue;
          const db = load(botId);
          const setting = db[from] || db["global"];
          if (!setting?.enabled) continue;

          const senderRaw = m.key.participant || from;
          const senderJid = toJid(senderRaw);
          const senderNum = digits(senderRaw);
          if (senderNum === digits(sock.user?.id) || senderNum === digits(sock.user?.lid)) continue;

          const isImage = !!inner.imageMessage;
          const isVideo = !!inner.videoMessage;
          const isAudio = !!inner.audioMessage;
          const isSticker = !!inner.stickerMessage;
          if (!isImage && !isVideo && !isAudio && !isSticker) continue;

          const caption = inner.imageMessage?.caption || inner.videoMessage?.caption || "";

          try {
            const mediaMsg = inner.imageMessage || inner.videoMessage || inner.audioMessage || inner.stickerMessage;
            const mediaType = isImage ? "image" : isVideo ? "video" : isAudio ? "audio" : "sticker";
            const buffer = await downloadMedia(mediaMsg, mediaType);

            let report = `╭─❏ 「 ANTI-VIEWONCE 👁️ 」\n│\n│ 👀 @${senderNum} sent View Once!\n│ 📝 Type: ${isImage ? "🖼️ Image" : isVideo ? "🎥 Video" : isAudio ? "🎵 Audio" : "😀 Sticker"}\n│ 💬 Caption: ${caption || "No caption"}\n│\n╰───────────────\n> © Powered By PRIME MD ⚡`;

            if (from.endsWith("@g.us")) {
              await sock.sendMessage(from, { text: report, mentions: [senderJid] });
              if (isImage) await sock.sendMessage(from, { image: buffer, caption: `🖼️ View Once Image from @${senderNum}`, mentions: [senderJid] });
              if (isVideo) await sock.sendMessage(from, { video: buffer, caption: `🎥 View Once Video from @${senderNum}`, mentions: [senderJid] });
              if (isAudio) await sock.sendMessage(from, { audio: buffer, mimetype: "audio/mp4", ptt: true });
              if (isSticker) await sock.sendMessage(from, { sticker: buffer });
            } else {
              const cfg = sock.__antiviewonceConfig || config || {};
              const owner = cfg.mainOwner?.[0] || process.env.MAIN_OWNER || process.env.OWNER_NUMBER;
              const target = owner ? digits(owner) + "@s.whatsapp.net" : from;
              await sock.sendMessage(target, { text: report, mentions: [senderJid] });
              if (isImage) await sock.sendMessage(target, { image: buffer, caption: `🖼️ View Once Image from @${senderNum}`, mentions: [senderJid] });
              if (isVideo) await sock.sendMessage(target, { video: buffer, caption: `🎥 View Once Video from @${senderNum}`, mentions: [senderJid] });
              if (isAudio) await sock.sendMessage(target, { audio: buffer, mimetype: "audio/mp4", ptt: true });
              if (isSticker) await sock.sendMessage(target, { sticker: buffer });
            }
          } catch (e) { console.log("[ANTIVIEWONCE Download failed]", e.message); }
        } catch (e) { console.log("[ANTIVIEWONCE ERROR]", e.message); }
      }
    } catch {}
  });
  console.log(`✅ ANTIVIEWONCE ENGINE ATTACHED for ${getBotId(sock)}`);
}

module.exports = {
  name: "antiviewonce",
  aliases: ["antivo", "av", "viewonce"],
  desc: "Anti View Once - Bot resends View Once media",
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
      if (!isOwner) return reply("⛔ Only owner can configure antiviewonce in DM.");
    } else {
      let isAdmin = isOwner;
      try {
        const meta = await sock.groupMetadata(from);
        const userNum = clean(sender);
        const user = meta.participants.find(p => clean(p.id) === userNum || clean(p.lid) === userNum);
        if (user?.admin === "admin" || user?.admin === "superadmin") isAdmin = true;
      } catch {}
      if (!isAdmin) return reply("⛔ Only group admins can configure antiviewonce.");
    }

    if (action === "on") {
      db[chat] = { enabled: true }; save(botId, db);
      return reply("✅ *ANTI-VIEWONCE ON*\nBot will resend View Once photos/videos.");
    }
    if (action === "off") {
      db[chat] = { enabled: false }; save(botId, db);
      return reply("❌ *ANTI-VIEWONCE OFF*");
    }
    if (action === "status") {
      const s = db[chat];
      return reply(`👁️ *ANTI-VIEWONCE*\nStatus: ${s?.enabled ? "✅ ON" : "❌ OFF"}\n\n.antiviewonce on\n.antiviewonce off`);
    }
    return reply("❌ Use: .antiviewonce on / off / status");
  }
};
