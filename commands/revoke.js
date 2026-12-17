module.exports = {
  name: "revoke",
  aliases: ["revokelink", "resetlink"],
  category: "group",
  desc: "Revoke group invite link - Old link stops working",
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
      if (me?.admin !== "admin" && me?.admin !== "superadmin") return reply("❌ Bot must be admin.");
    } catch { return reply("❌ Failed."); }
    if (!isAdmin) return reply("❌ Only group admins can revoke.");

    try {
      const newCode = await sock.groupRevokeInvite(from);
      await reply(`✅ *LINK REVOKED*\nOld link is dead.\n\nNew link:\nhttps://chat.whatsapp.com/${newCode}\n\n⚡ PRIME MD`);
    } catch { await reply("❌ Failed to revoke. Bot must be admin."); }
  }
};
