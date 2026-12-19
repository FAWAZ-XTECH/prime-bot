module.exports = {
  name: "admins",
  aliases: ["adminlist", "listadmin"],
  category: "group",
  desc: "List all group admins",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, from, reply, m }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");
    try {
      const meta = await sock.groupMetadata(from);
      const admins = meta.participants.filter(p => p.admin === "admin" || p.admin === "superadmin");
      if (!admins.length) return reply("❌ No admins found.");

      const clean = (id = "") => String(id).split("@")[0].split(":")[0];

      let text = `👑 *ADMINS - ${meta.subject}*\n\n`;
      const mentions = [];
      admins.forEach((p, i) => {
        // ✅ Baileys fit give p.id = LID, p.jid = real JID, p.lid = LID
        // Use real JID for mention, LID go fail for some people
        const realJid = p.jid || (p.id.endsWith("@lid") ? null : p.id) || p.id;
        const display = clean(p.jid || p.id); // show real number if dey
        const tagId = realJid || p.id;
        mentions.push(tagId);
        text += `${i + 1}. @${clean(tagId)} ${p.admin === "superadmin" ? "👑 Owner" : "⭐ Admin"}\n`;
      });
      text += `\nTotal: *${admins.length}* admins\n⚡ PRIME MD`;
      await sock.sendMessage(from, { text, mentions }, { quoted: m });
    } catch (e) {
      console.log("[ADMINS ERROR]", e.message);
      await reply("❌ Failed to get admins.");
    }
  }
};
