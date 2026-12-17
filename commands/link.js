module.exports = {
  name: "link",
  aliases: ["grouplink", "invite", "invitelink"],
  category: "group",
  desc: "Get group invite link",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, from, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");
    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const me = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      isAdmin = (me?.admin === "admin" || me?.admin === "superadmin") && (user?.admin === "admin" || user?.admin === "superadmin");
    } catch {}
    if (!isAdmin) return reply("❌ Only group admins can get link.");

    try {
      const code = await sock.groupInviteCode(from);
      await reply(`🔗 *GROUP LINK*\n\nhttps://chat.whatsapp.com/${code}\n\n⚡ PRIME MD`);
    } catch { await reply("❌ Failed to get link. Bot must be admin."); }
  }
};
