module.exports = {
  name: "accept",
  aliases: ["approve", "acceptreq"],
  category: "group",
  desc: "Accept join request - .accept @user / .accept all",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");
    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const me = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      isAdmin = (me?.admin === "admin" || me?.admin === "superadmin") && (user?.admin === "admin" || user?.admin === "superadmin");
      if (me?.admin !== "admin" && me?.admin !== "superadmin") return reply("❌ Bot must be admin.");
    } catch { return reply("❌ Failed."); }
    if (!isAdmin) return reply("❌ Only group admins.");

    // ===== ACCEPT ALL =====
    if (args[0]?.toLowerCase() === "all") {
      try {
        const reqs = await sock.groupRequestParticipantsList(from);
        if (!reqs.length) return reply("✅ No pending requests.");
        const jids = reqs.map(r => r.jid);
        await sock.groupRequestParticipantsUpdate(from, jids, "approve");
        return reply(`✅ Accepted *${jids.length}* join requests.\n⚡ PRIME MD`);
      } catch { return reply("❌ Failed to accept all."); }
    }

    // ===== ACCEPT ONE =====
    let target = null;
    const quoted = m.message?.extendedTextMessage?.contextInfo?.participant;
    const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (quoted) target = quoted;
    else if (mentioned) target = mentioned;
    else if (args[0]) {
      const num = String(args[0]).replace(/[^0-9]/g, "");
      if (num) target = num + "@s.whatsapp.net";
    }
    if (!target) return reply("Usage:\n.accept @user\n.accept all\n.request - to see pending");

    try {
      await sock.groupRequestParticipantsUpdate(from, [target], "approve");
      await reply(`✅ Accepted @${target.split("@")[0]}\n⚡ PRIME MD`, { mentions: [target] });
    } catch { await reply("❌ Failed. User may not have a pending request."); }
  }
};
