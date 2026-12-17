module.exports = {
  name: "open",
  aliases: ["opengroup", "unlock"],
  category: "group",
  desc: "Open group - Everyone can send messages",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, from, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");

    // Admin check
    let isAdmin = isOwner;
    if (!isAdmin) {
      try {
        const meta = await sock.groupMetadata(from);
        const me = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
        const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
        isAdmin = (me?.admin === "admin" || me?.admin === "superadmin") && (user?.admin === "admin" || user?.admin === "superadmin");
      } catch {}
    }
    if (!isAdmin) return reply("❌ Only group admins can open group.");

    await sock.groupSettingUpdate(from, "not_announcement");
    await reply("🔓 *GROUP OPENED*\n\nEveryone can now send messages.\n⚡ PRIME MD");
  }
};
