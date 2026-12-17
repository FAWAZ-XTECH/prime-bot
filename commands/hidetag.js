module.exports = {
  name: "hidetag",
  aliases: ["hide", "htag", "hidden"],
  category: "group",
  desc: "1 cmd = 3 features: Hide Tag Text + Hide Tag Reply + Hide Tag Media",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, isOwner, reply }) {

    // ===== ONLY IN GROUP =====
    if (!from.endsWith("@g.us")) {
      return reply("❌ This command only works in groups.");
    }

    // ===== CHECK ADMIN =====
    let isAdmin = isOwner;
    if (!isAdmin) {
      try {
        const meta = await sock.groupMetadata(from);
        const me = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
        const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
        isAdmin = (me?.admin === "admin" || me?.admin === "superadmin") && (user?.admin === "admin" || user?.admin === "superadmin");
      } catch {}
    }
    if (!isAdmin) return reply("❌ Only group admins can use hidetag.");

    const meta = await sock.groupMetadata(from);
    const members = meta.participants.map(p => p.id);

    // Quoted message
    const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const quotedText = quoted?.conversation || quoted?.extendedTextMessage?.text || quoted?.imageMessage?.caption || quoted?.videoMessage?.caption || "";
    const quotedImage = quoted?.imageMessage;
    const quotedVideo = quoted?.videoMessage;

    const customText = args.join(" ");

    // ===== FEATURE 3: HIDE TAG MEDIA =====
    // Reply to image/video + .hidetag New caption
    if (quotedImage) {
      try {
        const { downloadContentFromMessage } = await import("@whiskeysockets/baileys");
        let buffer = Buffer.from([]);
        const stream = await downloadContentFromMessage(quotedImage, "image");
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
        return sock.sendMessage(from, { image: buffer, caption: customText || quotedImage.caption || "📢", mentions: members }, { quoted: m });
      } catch { return reply("❌ Failed to download image."); }
    }
    if (quotedVideo) {
      try {
        const { downloadContentFromMessage } = await import("@whiskeysockets/baileys");
        let buffer = Buffer.from([]);
        const stream = await downloadContentFromMessage(quotedVideo, "video");
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
        return sock.sendMessage(from, { video: buffer, caption: customText || quotedVideo.caption || "📢", mentions: members }, { quoted: m });
      } catch { return reply("❌ Failed to download video."); }
    }

    // ===== FEATURE 2: HIDE TAG REPLY =====
    // Reply to any message + .hidetag
    if (quotedText) {
      return sock.sendMessage(from, { text: customText || quotedText, mentions: members }, { quoted: m });
    }

    // ===== FEATURE 1: HIDE TAG TEXT =====
    // .hidetag Hello everyone
    if (!customText) {
      return reply("Usage:\n.hidetag Hello everyone\n\nReply to a message + .hidetag\nReply to image/video + .hidetag New caption");
    }
    await sock.sendMessage(from, { text: customText, mentions: members }, { quoted: m });
  }
};
