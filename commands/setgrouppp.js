module.exports = {
  name: "setgrouppp",
  aliases: ["setpp", "setgcicon"],
  category: "group",
  desc: "Set group profile picture",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");

    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const me = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      isAdmin = (me?.admin === "admin" || me?.admin === "superadmin") && (user?.admin === "admin" || user?.admin === "superadmin");
      if (me?.admin !== "admin" && me?.admin !== "superadmin") return reply("❌ Bot must be admin.");
    } catch { return reply("❌ Failed."); }
    if (!isAdmin) return reply("❌ Only group admins.");

    // Get image - sent image OR reply to image
    const msg = m.message;
    const imgMsg = msg?.imageMessage || msg?.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage;
    if (!imgMsg) return reply("Usage:\nSend image + .setgrouppp\nReply to image + .setgrouppp");

    try {
      const { downloadContentFromMessage } = await import("@whiskeysockets/baileys");
      let buffer = Buffer.from([]);
      const stream = await downloadContentFromMessage(imgMsg, "image");
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
      await sock.updateProfilePicture(from, buffer);
      await reply("✅ Group picture updated!\n⚡ PRIME MD");
    } catch { await reply("❌ Failed to set group pic."); }
  }
};
