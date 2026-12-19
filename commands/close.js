module.exports = {
  name: "close",
  aliases: ["closegroup", "lock"],
  category: "group",
  desc: "Close group - Only admins can send messages",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, from, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");

    const clean = (id = "") => String(id).split(":")[0].split("@")[0];

    try {
      const meta = await sock.groupMetadata(from);

      const botNum = clean(sock.user.id);
      const botLid = sock.user.lid ? clean(sock.user.lid) : null;

      const me = meta.participants.find(p => {
        const num = clean(p.id);
        return num === botNum || (botLid && num === botLid) || p.id === sock.user.id;
      });

      const userNum = clean(sender);
      const user = meta.participants.find(p => clean(p.id) === userNum || clean(p.lid) === userNum);

      const botIsAdmin = me?.admin === "admin" || me?.admin === "superadmin";
      const userIsAdmin = user?.admin === "admin" || user?.admin === "superadmin";

      if (!botIsAdmin) return reply("❌ Bot must be admin first. Promote bot to admin.");
      if (!isOwner && !userIsAdmin) return reply("❌ Only group admins can close group.");

      await sock.groupSettingUpdate(from, "announcement");
      return reply("🔒 *GROUP CLOSED*\n\nOnly admins can now send messages.\n⚡ PRIME MD");
    } catch (e) {
      console.log("close error:", e);
      return reply("❌ Failed to close group. Make sure bot is admin.");
    }
  }
};
