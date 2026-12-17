module.exports = {
  name: "kick",
  aliases: ["remove", "k"],
  category: "group",
  desc: "Kick member from group",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");

    // ===== ADMIN CHECK =====
    let isAdmin = isOwner;
    let meta;
    try {
      meta = await sock.groupMetadata(from);
      const me = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      isAdmin = (me?.admin === "admin" || me?.admin === "superadmin") && (user?.admin === "admin" || user?.admin === "superadmin");
      if (me?.admin !== "admin" && me?.admin !== "superadmin") return reply("❌ Bot must be admin to kick.");
    } catch { return reply("❌ Failed to get group info."); }
    if (!isAdmin) return reply("❌ Only group admins can kick.");

    // ===== GET TARGET - 3 ways =====
    // 1. Reply to message + .kick
    // 2. .kick @user
    // 3. .kick 92300xxxxxxx
    let target = null;
    const quoted = m.message?.extendedTextMessage?.contextInfo?.participant;
    const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];

    if (quoted) target = quoted;
    else if (mentioned) target = mentioned;
    else if (args[0]) {
      const num = String(args[0]).replace(/[^0-9]/g, "");
      if (num) target = num + "@s.whatsapp.net";
    }
    if (!target) return reply("Usage:\n.kick @user\nReply to user + .kick\n.kick 92300xxxxxxx");

    // Cannot kick admins / owner
    const targetInfo = meta.participants.find(p => p.id === target);
    if (targetInfo?.admin === "admin" || targetInfo?.admin === "superadmin") {
      return reply("❌ Cannot kick an admin.");
    }

    try {
      await sock.groupParticipantsUpdate(from, [target], "remove");
      await reply(`✅ Kicked @${target.split("@")[0]}\n⚡ PRIME MD`, { mentions: [target] });
    } catch (e) {
      await reply("❌ Failed to kick. Bot must be admin.");
    }
  }
};
