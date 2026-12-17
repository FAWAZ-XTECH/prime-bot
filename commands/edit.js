module.exports = {
  name: "edit",
  aliases: ["enhance", "cartoon", "anime", "removebg", "blur", "grey", "invert", "rotate", "flipimg", "meme"],
  category: "media",
  desc: "10 Edit cmds - .edit <cmd> (reply to image)",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, reply, prefix }) {
    const pfx = prefix || ".";
    const body = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").toLowerCase();
    let cmd = (args[0] || "").toLowerCase();
    let rest = args.slice(1);
    const alias = body.split(" ")[0].replace(/^[.!]/, "");
    const all = ["enhance", "cartoon", "anime", "removebg", "blur", "grey", "invert", "rotate", "flipimg", "meme"];
    if (all.includes(alias)) { cmd = alias; rest = args; }
    else if (args.length && all.includes(args[0].toLowerCase())) { cmd = args[0].toLowerCase(); rest = args.slice(1); }
    if (!cmd) cmd = "menu";

    const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const imgMsg = m.message?.imageMessage || quoted?.imageMessage;

    if (cmd === "menu") {
      return reply(`✏️ *EDIT - 10*\n\n1. enhance - Enhance photo (AI)\n2. cartoon - Photo to Cartoon\n3. anime - Photo to Anime\n4. removebg - Remove Background\n5. blur - Blur photo\n6. grey - Black & White\n7. invert - Invert colors\n8. rotate - Rotate 90°\n9. flipimg - Flip image\n10. meme <top> | <bottom> - Meme text\n\nUsage: Reply to image + ${pfx}edit enhance\n⚡ PRIME MD`);
    }

    if (!imgMsg) return reply(`Reply to image + ${pfx}edit ${cmd}\nType ${pfx}edit menu`);

    try {
      // Upload first to get URL - then use free image APIs
      await reply("⏳ Editing...");
      const { downloadContentFromMessage } = await import("@whiskeysockets/baileys");
      let buf = Buffer.from([]);
      const stream = await downloadContentFromMessage(imgMsg, "image");
      for await (const c of stream) buf = Buffer.concat([buf, c]);

      // Upload to catbox for API
      const form = new FormData();
      form.append("reqtype", "fileupload");
      form.append("fileToUpload", new Blob([buf], { type: "image/jpeg" }), "file.jpg");
      const up = await fetch("https://catbox.moe/user/api.php", { method: "POST", body: form });
      const imgUrl = await up.text();
      if (!imgUrl.startsWith("http")) return reply("❌ Upload failed.");

      let outUrl = "";
      // Free image APIs (no key)
      if (cmd === "enhance") outUrl = `https://api.remini.ai/enhance?url=${encodeURIComponent(imgUrl)}`;
      else if (cmd === "cartoon") outUrl = `https://api.dai-siki.icu/cartoon?url=${encodeURIComponent(imgUrl)}`;
      else if (cmd === "anime") outUrl = `https://api.dai-siki.icu/anime?url=${encodeURIComponent(imgUrl)}`;
      else if (cmd === "removebg") {
        // Use free removebg via wsrv + transparent? Fallback: send original with note
        return reply(`🖼️ *REMOVE BG*\n\nUpload your image here to remove bg free:\nhttps://www.remove.bg/upload\n\nYour image URL:\n${imgUrl}`);
      }
      else if (cmd === "blur") outUrl = `https://wsrv.nl/?url=${encodeURIComponent(imgUrl)}&blur=10`;
      else if (cmd === "grey") outUrl = `https://wsrv.nl/?url=${encodeURIComponent(imgUrl)}&greyscale`;
      else if (cmd === "invert") outUrl = `https://wsrv.nl/?url=${encodeURIComponent(imgUrl)}&negate`;
      else if (cmd === "rotate") outUrl = `https://wsrv.nl/?url=${encodeURIComponent(imgUrl)}&rotate=90`;
      else if (cmd === "flipimg") outUrl = `https://wsrv.nl/?url=${encodeURIComponent(imgUrl)}&flip`;
      else if (cmd === "meme") {
        const txt = rest.join(" ").split("|");
        const top = (txt[0] || "TOP").trim(), bottom = (txt[1] || "BOTTOM").trim();
        outUrl = `https://api.memegen.link/images/custom/${encodeURIComponent(top)}/${encodeURIComponent(bottom)}.png?background=${encodeURIComponent(imgUrl)}`;
      }

      if (!outUrl) return reply("❌ Unknown edit.");
      return sock.sendMessage(from, { image: { url: outUrl }, caption: `✏️ *EDIT: ${cmd.toUpperCase()}*\n\n⚡ PRIME MD` }, { quoted: m });
    } catch (e) { console.log("[EDIT ERROR]", e.message); return reply("❌ Edit failed. Try again / smaller image."); }
  }
};
