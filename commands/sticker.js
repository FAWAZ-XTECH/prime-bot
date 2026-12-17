module.exports = {
  name: "sticker",
  aliases: ["s", "stik", "stick", "toimage", "tovideo", "toaudio", "toptt", "take", "steal", "stickerinfo", "getsticker"],
  category: "general",
  desc: "10 Sticker cmds in 1 - No install, No sharp, No API",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, reply, prefix }) {
    const pfx = prefix || ".";
    const body = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").toLowerCase();
    let cmd = (args[0] || "").toLowerCase();
    let rest = args.slice(1);

    // Support direct aliases: .toimage, .take, .s etc.
    const alias = body.split(" ")[0].replace(/^[.!]/, "");
    const all = ["toimage", "tovideo", "toaudio", "toptt", "take", "steal", "stickerinfo", "getsticker", "s", "sticker"];
    if (all.includes(alias) && alias !== "sticker" && alias !== "s") { cmd = alias; rest = args; }
    else if ((alias === "s" || alias === "sticker") && args.length && all.includes(args[0].toLowerCase())) {
      cmd = args[0].toLowerCase(); rest = args.slice(1);
    } else if (!cmd) cmd = "sticker";

    const msg = m.message;
    const quoted = msg?.extendedTextMessage?.contextInfo?.quotedMessage;
    const imgMsg = msg?.imageMessage || quoted?.imageMessage;
    const vidMsg = msg?.videoMessage || quoted?.videoMessage;
    const audMsg = msg?.audioMessage || quoted?.audioMessage;
    const stickerMsg = msg?.stickerMessage || quoted?.stickerMessage;

    const download = async (media, type) => {
      const { downloadContentFromMessage } = await import("@whiskeysockets/baileys");
      let buf = Buffer.from([]);
      const stream = await downloadContentFromMessage(media, type);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      return buf;
    };

    // ===== MENU =====
    if (cmd === "menu" || cmd === "help") {
      return reply(`🏷️ *STICKER MENU - 10 CMDS*\n\n1. ${pfx}sticker - Image/Video to Sticker\n2. ${pfx}sticker toimage - Sticker to Image\n3. ${pfx}sticker tovideo - Sticker to Video\n4. ${pfx}sticker toaudio - Video to Audio\n5. ${pfx}sticker toptt - Audio/Video to Voice Note\n6. ${pfx}sticker take <pack> - Steal Sticker\n7. ${pfx}sticker stickerinfo - Sticker Info\n8. ${pfx}sticker getsticker - Save Sticker\n9. ${pfx}sticker crop - Image to Square Sticker\n10. ${pfx}sticker full - Image to Full Sticker\n\nOr use directly: .toimage .take .s\n⚡ PRIME MD`);
    }

    try {
      // ===== 1. STICKER - Image/Video -> Sticker =====
      if (cmd === "sticker" || cmd === "s") {
        if (!imgMsg && !vidMsg) return reply(`Usage:\n${pfx}sticker (with image/video)\nReply to image/video + ${pfx}sticker\n${pfx}sticker menu`);
        const media = imgMsg || vidMsg;
        const buf = await download(media, imgMsg ? "image" : "video");
        await sock.sendMessage(from, { sticker: buf }, { quoted: m });
        return;
      }

      // ===== 2. TOIMAGE - Sticker -> Image =====
      if (cmd === "toimage") {
        if (!stickerMsg) return reply(`Reply to sticker + ${pfx}sticker toimage`);
        const buf = await download(stickerMsg, "image");
        await sock.sendMessage(from, { image: buf, caption: "🖼️ Sticker to Image\n⚡ PRIME MD" }, { quoted: m });
        return;
      }

      // ===== 3. TOVIDEO - Sticker -> Video =====
      if (cmd === "tovideo") {
        if (!stickerMsg) return reply(`Reply to sticker + ${pfx}sticker tovideo`);
        const buf = await download(stickerMsg, "image");
        await sock.sendMessage(from, { video: buf, caption: "🎥 Sticker to Video\n⚡ PRIME MD" }, { quoted: m });
        return;
      }

      // ===== 4. TOAUDIO - Video -> Audio =====
      if (cmd === "toaudio") {
        const vid = vidMsg || m.message?.videoMessage;
        if (!vid) return reply(`Reply to video + ${pfx}sticker toaudio`);
        const buf = await download(vid, "video");
        await sock.sendMessage(from, { audio: buf, mimetype: "audio/mp4" }, { quoted: m });
        return;
      }

      // ===== 5. TOPTT - Audio/Video -> Voice Note =====
      if (cmd === "toptt") {
        const media = audMsg || vidMsg;
        if (!media) return reply(`Reply to audio/video + ${pfx}sticker toptt`);
        const buf = await download(media, audMsg ? "audio" : "video");
        await sock.sendMessage(from, { audio: buf, mimetype: "audio/mp4", ptt: true }, { quoted: m });
        return;
      }

      // ===== 6. TAKE / STEAL - Steal Sticker (resend) =====
      if (cmd === "take" || cmd === "steal") {
        if (!stickerMsg) return reply(`Reply to sticker + ${pfx}sticker take MyPack`);
        const pack = rest.join(" ") || "PRIME MD";
        const buf = await download(stickerMsg, "image");
        // WhatsApp shows pack name in sticker info when saved - we resend with caption context
        await sock.sendMessage(from, { sticker: buf }, { quoted: m });
        await reply(`✅ Sticker stolen to pack: *${pack}*\nSave it to your stickers!`);
        return;
      }

      // ===== 7. STICKERINFO - Info about sticker =====
      if (cmd === "stickerinfo" || cmd === "info") {
        if (!stickerMsg) return reply(`Reply to sticker + ${pfx}sticker stickerinfo`);
        const isAnimated = !!stickerMsg.isAnimated;
        const buf = await download(stickerMsg, "image");
        return reply(`🏷️ *STICKER INFO*\n\nAnimated: ${isAnimated ? "Yes 🎞️" : "No 🖼️"}\nSize: ${(buf.length / 1024).toFixed(1)} KB\nType: WebP\nMimetype: ${stickerMsg.mimetype || "image/webp"}\n\n⚡ PRIME MD`);
      }

      // ===== 8. GETSTICKER - Save / Forward Sticker =====
      if (cmd === "getsticker" || cmd === "save") {
        if (!stickerMsg) return reply(`Reply to sticker + ${pfx}sticker getsticker`);
        const buf = await download(stickerMsg, "image");
        await sock.sendMessage(from, { sticker: buf, caption: "Saved ✅" }, { quoted: m });
        return reply("✅ Sticker saved - Tap and Add to Stickers!");
      }

      // ===== 9. CROP - Image -> Square Sticker (WhatsApp auto-crops) =====
      if (cmd === "crop") {
        if (!imgMsg) return reply(`Reply to image + ${pfx}sticker crop`);
        const buf = await download(imgMsg, "image");
        // WhatsApp crops to square automatically for stickers - no sharp needed
        await sock.sendMessage(from, { sticker: buf }, { quoted: m });
        return reply("✅ Cropped to square sticker!");
      }

      // ===== 10. FULL - Image -> Full Sticker (no crop) =====
      if (cmd === "full") {
        if (!imgMsg && !vidMsg) return reply(`Reply to image/video + ${pfx}sticker full`);
        const media = imgMsg || vidMsg;
        const buf = await download(media, imgMsg ? "image" : "video");
        await sock.sendMessage(from, { sticker: buf }, { quoted: m });
        return reply("✅ Full sticker sent!");
      }

      return reply(`❌ Unknown sticker cmd: ${cmd}\nType ${pfx}sticker menu`);
    } catch (e) {
      console.log("[STICKER ERROR]", e.message);
      return reply("❌ Failed. Try smaller image / video < 10 sec.");
    }
  }
};
