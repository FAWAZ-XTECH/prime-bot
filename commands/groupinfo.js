module.exports = {
  name: "groupinfo",
  aliases: ["ginfo", "gcinfo", "info"],
  category: "group",
  desc: "Show group info",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, from, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");
    try {
      const meta = await sock.groupMetadata(from);
      const total = meta.participants.length;
      const admins = meta.participants.filter(p => p.admin === "admin" || p.admin === "superadmin").length;
      const owner = meta.participants.find(p => p.admin === "superadmin");
      const created = meta.creation ? new Date(meta.creation * 1000).toLocaleDateString("en-GB") : "Unknown";
      const locked = meta.announce ? "🔒 Closed (Admins only)" : "🔓 Open (Everyone)";
      const restricted = meta.restrict ? "🔒 Admins only can edit" : "🔓 Everyone can edit";

      let text = `📋 *GROUP INFO*\n\n`;
      text += `🏷️ Name: ${meta.subject}\n`;
      text += `🆔 ID: ${meta.id}\n`;
      text += `👑 Owner: ${owner ? "@" + owner.id.split("@")[0] : "Unknown"}\n`;
      text += `👥 Members: ${total}\n`;
      text += `⭐ Admins: ${admins}\n`;
      text += `📅 Created: ${created}\n`;
      text += `💬 Chat: ${locked}\n`;
      text += `✏️ Edit: ${restricted}\n`;
      text += `📝 Desc: ${meta.desc ? meta.desc.slice(0, 200) : "No description"}\n\n⚡ PRIME MD`;

      // Try send with group pic
      try {
        const pp = await sock.profilePictureUrl(from, "image");
        await sock.sendMessage(from, { image: { url: pp }, caption: text, mentions: owner ? [owner.id] : [] });
      } catch {
        await sock.sendMessage(from, { text, mentions: owner ? [owner.id] : [] });
      }
    } catch { await reply("❌ Failed to get group info."); }
  }
};
