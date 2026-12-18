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

    const clean = (id = "") => id.split(":")[0].split("@")[0];

    try {
      const meta = await sock.groupMetadata(from);

      // Bot JID - handle both @s.whatsapp.net and @lid
      const botNum = clean(sock.user.id);
      const botLid = sock.user.lid ? clean(sock.user.lid) : null;

      const me = meta.participants.find(p => {
        const num = clean(p.id);
        return num === botNum || (botLid && num === botLid) || p.id === sock.user.id;
      });

      const userNum = clean(sender);
      const user = meta.participants.find(p => clean(p.id) === userNum);

      const botIsAdmin = me?.admin === "admin" || me?.admin === "superadmin";
      const userIsAdmin = user?.admin === "admin" || user?.admin === "superadmin";

      if (!botIsAdmin) return reply("❌ Bot must be admin first. Promote bot to admin.");

      // Owner bypass, else must be admin
      if (!isOwner && !userIsAdmin) return reply("❌ Only group admins can use this.");

      await sock.groupUpdateSubject(from, args.join(" "));
      return reply(`✅ Group name changed to: *${args.join(" ")}*\n⚡ PRIME MD`);
    } catch (e) {
      console.log("setgcname error:", e);
      return reply("❌ Failed to change name. Make sure bot is admin.");
    }
  }
};
