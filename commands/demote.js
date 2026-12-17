module.exports = {
  name: "demote",
  aliases: ["unadmin", "removeadmin"],
  category: "group",
  desc: "Demote admin to member",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");

    // ===== ADMIN CHECK =====
    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const me = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      isAdmin = (me?.admin === "admin" || me?.admin === "superadmin") && (user?.admin === "admin" || user?.admin === "superadmin");
      if (me?.admin !== "admin" && me?.admin !== "superadmin") return reply("❌ Bot must be admin to demote.");
    } catch { return reply("❌ Failed to get group info."); }
    if (!isAdmin) return reply("❌ Only group admins can demote.");

    // ===== GET TARGET =====
    let target = null;
    const quoted = m.message?.extendedTextMessage?.contextInfo?.participant;
    const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (quoted) target = quoted;
    else if (mentioned) target = mentioned;
    else if (args[0]) {
      const num = String(args[0]).replace(/[^0-9]/g, "");
      if (num) target = num + "@s.whatsapp.net";
    }
    if (!target) return reply("Usage:\n.demote @user\nReply to user + .demote\n.demote 92300xxxxxxx");

    try {
      await sock.groupParticipantsUpdate(from, [target], "demote");
      await reply(`⬇️ Demoted @${target.split("@")[0]} to Member\n⚡ PRIME MD`, { mentions: [target] });
    } catch {
      await reply("❌ Failed to demote. Bot must be admin.");
    }
  }
};
