module.exports = {
  name: "setgcdesc",
  aliases: ["setdesc", "changedesc"],
  category: "group",
  desc: "Change group description",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, from, args, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");
    if (!args.length) return reply("Usage: .setgcdesc New description here");

    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const me = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      isAdmin = (me?.admin === "admin" || me?.admin === "superadmin") && (user?.admin === "admin" || user?.admin === "superadmin");
      if (me?.admin !== "admin" && me?.admin !== "superadmin") return reply("❌ Bot must be admin.");
    } catch { return reply("❌ Failed."); }
    if (!isAdmin) return reply("❌ Only group admins.");

    try {
      await sock.groupUpdateDescription(from, args.join(" "));
      await reply(`✅ Group description updated:\n\n${args.join(" ")}\n\n⚡ PRIME MD`);
    } catch { await reply("❌ Failed to change description."); }
  }
};
