module.exports = {
  name: "media",
  aliases: ["tourl", "ss", "screenshot", "get", "fetch", "download", "mediainfo", "toimage2", "tovideo2", "sticker2"],
  category: "media",
  desc: "10 Media cmds - .media <cmd>",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, reply, prefix }) {
    const pfx = prefix || ".";
    const body = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").toLowerCase();
    let cmd = (args[0] || "").toLowerCase();
    let rest = args.slice(1);
    const alias = body.split(" ")[0].replace(/^[.!]/, "");
    const all = ["tourl", "ss", "screenshot", "get", "fetch", "download", "mediainfo", "toimage2", "tovideo2", "sticker2"];
    if (all.includes(alias)) { cmd = alias; rest = args; }
    else if (args.length && all.includes(args[0].toLowerCase())) { cmd = args[0].toLowerCase(); rest = args.slice(1); }
    if (!cmd) cmd = "menu";

    const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const download = async (media, type) => {
      const { downloadContentFromMessage } = await import("@whiskeysockets/baileys");
      let buf = Buffer.from([]);
      const s = await downloadContentFromMessage(media, type);
      for await (const c of s) buf = Buffer.concat([buf, c]);
      return buf;
    };

    if (cmd === "menu") {
      return reply(`🖼️ *MEDIA - 10*\n\n1. tourl - Image/Video to URL (reply)\n2. ss <link> - Website Screenshot\n3. screenshot <link> - Same as ss\n4. get <link> - Download image from link\n5. mediainfo - Info of replied media\n6. toimage2 - Sticker to Image\n7. tovideo2 - Sticker to Video\n8. sticker2 - Image to Sticker\n9. fetch <link> - Fetch file info\n10. download <link> - Download file\n\nUse: ${pfx}media tourl OR .tourl\n⚡ PRIME MD`);
    }

    try {
      // 1. TOURL - Upload to free catbox (no key)
      if (cmd === "tourl") {
        const media = m.message?.imageMessage || quoted?.imageMessage || m.message?.videoMessage || quoted?.videoMessage || m.message?.documentMessage || quoted?.documentMessage;
        if (!media) return reply("Reply to image/video/doc + .media tourl");
        await reply("⏳ Uploading...");
        const type = m.message?.videoMessage || quoted?.videoMessage ? "video" : m.message?.documentMessage || quoted?.documentMessage ? "document" : "image";
        const buf = await download(media, type);
        const mime = media.mimetype || "image/jpeg";
        const ext = mime.split("/")[1] || "jpg";
        const form = new FormData();
        form.append("reqtype", "fileupload");
        form.append("fileToUpload", new Blob([buf], { type: mime }), `file.${ext}`);
        const res = await fetch("https://catbox.moe/user/api.php", { method: "POST", body: form });
        const url = await res.text();
        if (!url.startsWith("http")) return reply("❌ Upload failed. Try smaller file.");
        return reply(`✅ *MEDIA URL*\n\n${url}\n\n⚡ PRIME MD`);
      }
      // 2. SS / SCREENSHOT - Free screenshot API
      if (cmd === "ss" || cmd === "screenshot") {
        const link = rest[0];
        if (!link) return reply("Usage: .media ss https://google.com");
        const url = `https://image.thum.io/get/width/1200/crop/800/fullpage/${link}`;
        return sock.sendMessage(from, { image: { url }, caption: `📸 *SCREENSHOT*\n\n${link}` }, { quoted: m });
      }
      // 3. GET / DOWNLOAD - Download image from link
      if (cmd === "get" || cmd === "download" || cmd === "fetch") {
        const link = rest[0];
        if (!link) return reply("Usage: .media get https://link.jpg");
        await reply("⏳ Downloading...");
        const res = await fetch(link);
        const buf = Buffer.from(await res.arrayBuffer());
        const ct = res.headers.get("content-type") || "";
        if (ct.includes("video")) return sock.sendMessage(from, { video: buf, caption: "✅ Downloaded" }, { quoted: m });
        if (ct.includes("audio")) return sock.sendMessage(from, { audio: buf, mimetype: "audio/mp4" }, { quoted: m });
        return sock.sendMessage(from, { image: buf, caption: "✅ Downloaded" }, { quoted: m });
      }
      // 4. MEDIAINFO
      if (cmd === "mediainfo") {
        const media = m.message?.imageMessage || quoted?.imageMessage || m.message?.videoMessage || quoted?.videoMessage || m.message?.audioMessage || quoted?.audioMessage || m.message?.stickerMessage || quoted?.stickerMessage || m.message?.documentMessage || quoted?.documentMessage;
        if (!media) return reply("Reply to any media + .media mediainfo");
        return reply(`🖼️ *MEDIA INFO*\n\nMimetype: ${media.mimetype || "unknown"}\nCaption: ${media.caption || "none"}\nAnimated: ${media.isAnimated ? "Yes" : "No"}\nSeconds: ${media.seconds || "N/A"}\nFileLength: ${media.fileLength ? (media.fileLength / 1024).toFixed(1) + " KB" : "N/A"}`);
      }
      // 5. TOIMAGE2 / TOVIDEO2 / STICKER2
      if (cmd === "toimage2") {
        const st = quoted?.stickerMessage; if (!st) return reply("Reply to sticker");
        const buf = await download(st, "image");
        return sock.sendMessage(from, { image: buf, caption: "🖼️ Sticker to Image" }, { quoted: m });
      }
      if (cmd === "tovideo2") {
        const st = quoted?.stickerMessage; if (!st) return reply("Reply to sticker");
        const buf = await download(st, "image");
        return sock.sendMessage(from, { video: buf, caption: "🎥 Sticker to Video" }, { quoted: m });
      }
      if (cmd === "sticker2") {
        const img = m.message?.imageMessage || quoted?.imageMessage || m.message?.videoMessage || quoted?.videoMessage;
        if (!img) return reply("Reply to image/video");
        const buf = await download(img, m.message?.videoMessage || quoted?.videoMessage ? "video" : "image");
        return sock.sendMessage(from, { sticker: buf }, { quoted: m });
      }
      return reply("❌ Unknown media cmd. Type .media menu");
    } catch (e) { console.log("[MEDIA ERROR]", e.message); return reply("❌ Media failed. Try smaller file."); }
  }
};
