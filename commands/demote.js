module.exports = {
  name: "demote",
  aliases: ["unadmin", "removeadmin"],
  category: "group",
  desc: "Demote admin to member",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");

    const clean = (id = "") => String(id).split(":")[0].split("@")[0];
    const toJid = (id) => {
      const c = clean(id);
      if (String(id).includes("@lid")) return c + "@lid";
      return c + "@s.whatsapp.net";
    };

    let meta;
    try {
      meta = await sock.groupMetadata(from);
    } catch { return reply("❌ Failed to get group info."); }

    const botNum = clean(sock.user.id);
    const botLid = sock.user.lid ? clean(sock.user.lid) : null;
    const me = meta.participants.find(p => {
      const n = clean(p.id);
      return n === botNum || (botLid && n === botLid) || p.id === sock.user.id;
    });

    const userNum = clean(sender);
    const user = meta.participants.find(p => clean(p.id) === userNum || clean(p.lid) === userNum);

    const botIsAdmin = me?.admin === "admin" || me?.admin === "superadmin";
    const userIsAdmin = user?.admin === "admin" || user?.admin === "superadmin";

    if (!botIsAdmin) return reply("❌ Bot must be admin to demote.");
    if (!isOwner && !userIsAdmin) return reply("❌ Only group admins can demote.");

    // ===== GET TARGET - mention first, then reply, then number =====
    let target = null;
    const ctx = m.message?.extendedTextMessage?.contextInfo;
    const mentioned = ctx?.mentionedJid?.[0];
    const quoted = ctx?.participant;
    if (mentioned) target = mentioned;
    else if (quoted) target = quoted;
    else if (args[0]) {
      const num = String(args[0]).replace(/[^0-9]/g, "");
      if (num) target = num + "@s.whatsapp.net";
    }
    if (!target) return reply("Usage:\n.demote @user\nReply to user + .demote\n.demote 92300xxxxxxx");

    const targetNum = clean(target);
    const targetJid = toJid(target);
    const targetP = meta.participants.find(p => clean(p.id) === targetNum || clean(p.lid) === targetNum);

    if (!targetP) return reply("❌ User not in this group.");
    if (targetNum === botNum || targetNum === botLid) return reply("❌ I can't demote myself.");
    if (targetP.admin === "superadmin") return reply("❌ Can't demote group creator.");
    if (targetP.admin !== "admin" && targetP.admin !== "superadmin") return reply(`❌ @${targetNum} is not an admin.`, { mentions: [targetJid] });

    try {
      await sock.groupParticipantsUpdate(from, [targetJid], "demote");
      return reply(`⬇️ Demoted @${targetNum} to Member\n⚡ PRIME MD`, { mentions: [targetJid] });
    } catch (e) {
      console.log("demote error:", e);
      return reply("❌ Failed to demote. Bot must be admin.");
    }
  }
};
