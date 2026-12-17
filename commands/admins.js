module.exports = {
  name: "admins",
  aliases: ["adminlist", "listadmin"],
  category: "group",
  desc: "List all group admins",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, from, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");
    try {
      const meta = await sock.groupMetadata(from);
      const admins = meta.participants.filter(p => p.admin === "admin" || p.admin === "superadmin");
      if (!admins.length) return reply("❌ No admins found.");
      let text = `👑 *ADMINS - ${meta.subject}*\n\n`;
      admins.forEach((p, i) => {
        text += `${i + 1}. @${p.id.split("@")[0]} ${p.admin === "superadmin" ? "👑 Owner" : "⭐ Admin"}\n`;
      });
      text += `\nTotal: *${admins.length}* admins\n⚡ PRIME MD`;
      await sock.sendMessage(from, { text, mentions: admins.map(p => p.id) });
    } catch { await reply("❌ Failed to get admins."); }
  }
};
