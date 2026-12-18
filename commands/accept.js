module.exports = {
  name: "accept",
  aliases: ["approve", "acceptreq"],
  category: "group",
  desc: "Accept join request - .accept @user / .accept all",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, isOwner, reply }) {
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
      const user = meta.participants.find(p => clean(p.id) === userNum);

      const botIsAdmin = me?.admin === "admin" || me?.admin === "superadmin";
      const userIsAdmin = user?.admin === "admin" || user?.admin === "superadmin";

      if (!botIsAdmin) return reply("❌ Bot must be admin first. Promote bot to admin.");
      if (!isOwner && !userIsAdmin) return reply("❌ Only group admins.");

    } catch (e) {
      console.log("accept admin check error:", e);
      return reply("❌ Failed to check admin.");
    }

    // ===== ACCEPT ALL =====
    if (args[0]?.toLowerCase() === "all") {
      try {
        const reqs = await sock.groupRequestParticipantsList(from);
        if (!reqs?.length) return reply("✅ No pending requests.");
        const jids = reqs.map(r => r.jid || r).filter(Boolean);
        await sock.groupRequestParticipantsUpdate(from, jids, "approve");
        return reply(`✅ Accepted *${jids.length}* join requests.\n⚡ PRIME MD`);
      } catch (e) {
        console.log("accept all error:", e);
        return reply("❌ Failed to accept all. Make sure bot is admin and group has approval on.");
      }
    }

    // ===== ACCEPT ONE =====
    let target = null;
    const ctx = m.message?.extendedTextMessage?.contextInfo;
    const quoted = ctx?.participant;
    const mentioned = ctx?.mentionedJid?.[0];
    if (mentioned) target = mentioned;
    else if (quoted) target = quoted;
    else if (args[0]) {
      const num = String(args[0]).replace(/[^0-9]/g, "");
      if (num) target = num + "@s.whatsapp.net";
    }
    if (!target) return reply("Usage:\n.accept @user\n.accept all\n.request - to see pending");

    try {
      await sock.groupRequestParticipantsUpdate(from, [target], "approve");
      return reply(`✅ Accepted @${clean(target)}\n⚡ PRIME MD`, { mentions: [target] });
    } catch (e) {
      console.log("accept one error:", e);
      return reply("❌ Failed. User may not have a pending request.");
    }
  }
};
