module.exports = {
  name: "reject",
  aliases: ["decline", "rejectreq"],
  category: "group",
  desc: "Reject join request",
  ownerOnly: false, mainOwnerOnly: false,
  async execute({ sock, m, from, args, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");
    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const me = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      isAdmin = (me?.admin === "admin" || me?.admin === "superadmin") && (user?.admin === "admin" || user?.admin === "superadmin");
    } catch {}
    if (!isAdmin) return reply("❌ Only group admins.");
    if (args[0]?.toLowerCase() === "all") {
      const reqs = await sock.groupRequestParticipantsList(from);
      if (!reqs.length) return reply("✅ No pending requests.");
      await sock.groupRequestParticipantsUpdate(from, reqs.map(r => r.jid), "reject");
      return reply(`❌ Rejected *${reqs.length}* requests.`);
    }
    let target = m.message?.extendedTextMessage?.contextInfo?.participant || m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (!target && args[0]) target = String(args[0]).replace(/[^0-9]/g, "") + "@s.whatsapp.net";
    if (!target) return reply("Usage: .reject @user / .reject all");
    await sock.groupRequestParticipantsUpdate(from, [target], "reject");
    await reply(`❌ Rejected @${target.split("@")[0]}`, { mentions: [target] });
  }
};
