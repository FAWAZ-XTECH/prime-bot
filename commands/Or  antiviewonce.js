const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "database");

function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function getBotId(sock, fallback) {
  return digits(fallback || sock?.sessionBotId || sock?.__antiviewonceBotId || sock?.user?.id || sock?.user?.lid);
}
function getFile(botId) { return path.join(DIR, `antiviewonce_${botId}.json`); }
function load(botId) {
  try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; }
}
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }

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
      if (type !== 'notify') return;
      for (const m of messages) {
        try {
          if (!m?.message) continue;
          if (m.key.fromMe) continue;
          const from = m.key.remoteJid;
          if (!from) continue;

          // ===== DETECT VIEW ONCE =====
          const msg = m.message;
          const vo = msg.viewOnceMessage || msg.viewOnceMessageV2 || msg.viewOnceMessageV2Extension;
          if (!vo) continue;

          const botId = getBotId(sock);
          if (!botId) continue;
          const db = load(botId);
          const setting = db[from] || db["global"];
          if (!setting?.enabled) continue;

          const sender = m.key.participant || from;
          const senderNum = digits(sender);
          const inner = vo.message || {};
          const isImage = !!inner.imageMessage;
          const isVideo = !!inner.videoMessage;
          const isAudio = !!inner.audioMessage;
          if (!isImage && !isVideo && !isAudio) continue;

          const caption = inner.imageMessage?.caption || inner.videoMessage?.caption || "";

          try {
            const { downloadContentFromMessage } = await import("@whiskeysockets/baileys");
            let buffer = Buffer.from([]);
            const mediaMsg = inner.imageMessage || inner.videoMessage || inner.audioMessage;
            const mediaType = isImage ? "image" : isVideo ? "video" : "audio";
            const stream = await downloadContentFromMessage(mediaMsg, mediaType);
            for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

            let report = `╭─❏ 「 ANTI-VIEWONCE 👁️ 」
│
│ 👀 @${senderNum} sent View Once!
│ 📝 Type: ${isImage ? "🖼️ Image" : isVideo ? "🎥 Video" : "🎵 Audio"}
│ 💬 Caption: ${caption || "No caption"}
│
╰───────────────
> © Powered By PRIME MD ⚡`;

            if (from.endsWith("@g.us")) {
              await sock.sendMessage(from, { text: report, mentions: [sender] });
              if (isImage) await sock.sendMessage(from, { image: buffer, caption: `🖼️ View Once Image from @${senderNum}`, mentions: [sender] });
              if (isVideo) await sock.sendMessage(from, { video: buffer, caption: `🎥 View Once Video from @${senderNum}`, mentions: [sender] });
              if (isAudio) await sock.sendMessage(from, { audio: buffer, mimetype: "audio/mp4", ptt: true });
            } else {
              // DM - send to owner
              const owner = config?.mainOwner?.[0] || process.env.MAIN_OWNER;
              const target = owner ? owner.replace(/[^0-9]/g, "") + "@s.whatsapp.net" : from;
              await sock.sendMessage(target, { text: report });
              if (isImage) await sock.sendMessage(target, { image: buffer, caption: `🖼️ View Once Image from @${senderNum}` });
              if (isVideo) await sock.sendMessage(target, { video: buffer, caption: `🎥 View Once Video from @${senderNum}` });
              if (isAudio) await sock.sendMessage(target, { audio: buffer, mimetype: "audio/mp4", ptt: true });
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
        const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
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
