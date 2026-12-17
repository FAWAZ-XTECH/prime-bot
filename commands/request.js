module.exports = {
  name: "request",
  aliases: ["requests", "joinrequests", "pending"],
  category: "group",
  desc: "List pending join requests",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, from, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");
    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const me = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      isAdmin = (me?.admin === "admin" || me?.admin === "superadmin") && (user?.admin === "admin" || user?.admin === "superadmin");
    } catch {}
    if (!isAdmin) return reply("❌ Only group admins.");

    try {
      const reqs = await sock.groupRequestParticipantsList(from);
      if (!reqs.length) return reply("✅ No pending join requests.");
      let text = `📥 *PENDING REQUESTS (${reqs.length})*\n\n`;
      reqs.forEach((r, i) => { text += `${i + 1}. @${r.jid.split("@")[0]}\n`; });
      text += `\nUse:\n.accept @user - Accept one\n.accept all - Accept all\n.reject @user - Reject one\n\n⚡ PRIME MD`;
      await sock.sendMessage(from, { text, mentions: reqs.map(r => r.jid) });
    } catch { await reply("❌ Failed. Bot must be admin. Group must have 'Approve new members' ON."); }
  }
};
