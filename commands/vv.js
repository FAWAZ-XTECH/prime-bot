module.exports = {
  name: "vv",
  aliases: ["viewonce", "reveal", "vo"],
  category: "general",
  desc: "Reply to View Once + .vv = Bot resends it as normal",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, reply }) {
    // ===== GET QUOTED MESSAGE =====
    const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted) {
      return reply("❌ Usage:\nReply to a View Once photo/video + .vv");
    }

    // ===== DETECT VIEW ONCE =====
    const vo = quoted.viewOnceMessage || quoted.viewOnceMessageV2 || quoted.viewOnceMessageV2Extension;
    if (!vo) {
      return reply("❌ That is NOT a View Once message.\nReply to a View Once photo/video + .vv");
    }

    const inner = vo.message || {};
    const isImage = !!inner.imageMessage;
    const isVideo = !!inner.videoMessage;
    const isAudio = !!inner.audioMessage;

    if (!isImage && !isVideo && !isAudio) {
      return reply("❌ Only View Once Image / Video / Audio supported.");
    }

    await reply("⏳ Revealing View Once...");

    try {
      const { downloadContentFromMessage } = await import("@whiskeysockets/baileys");
      let buffer = Buffer.from([]);
      const mediaMsg = inner.imageMessage || inner.videoMessage || inner.audioMessage;
      const mediaType = isImage ? "image" : isVideo ? "video" : "audio";
      const stream = await downloadContentFromMessage(mediaMsg, mediaType);
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

      const caption = inner.imageMessage?.caption || inner.videoMessage?.caption || "👁️ View Once Revealed\n⚡ PRIME MD";

      if (isImage) {
        await sock.sendMessage(from, { image: buffer, caption }, { quoted: m });
      } else if (isVideo) {
        await sock.sendMessage(from, { video: buffer, caption }, { quoted: m });
      } else if (isAudio) {
        await sock.sendMessage(from, { audio: buffer, mimetype: "audio/mp4", ptt: true }, { quoted: m });
      }
    } catch (e) {
      console.log("[VV ERROR]", e.message);
      await reply("❌ Failed to reveal.\n• View Once may have expired\n• Try again quickly after it's sent");
    }
  }
};
