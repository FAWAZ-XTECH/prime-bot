module.exports = {
  name: "setgcname",
  aliases: ["setname", "changename", "renamegc"],
  category: "group",
  desc: "Change group name",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, from, args, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");
    if (!args.length) return reply("Usage: .setgcname New Group Name");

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
      await sock.groupUpdateSubject(from, args.join(" "));
      await reply(`✅ Group name changed to: *${args.join(" ")}*\n⚡ PRIME MD`);
    } catch { await reply("❌ Failed to change name."); }
  }
};
