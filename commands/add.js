module.exports = {
  name: "add",
  aliases: ["invite"],
  category: "group",
  desc: "Add member to group",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");

    const clean = (id = "") => String(id).split("@")[0].split(":")[0];

    // ===== ADMIN CHECK - LID + JID safe =====
    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const botClean = clean(sock.user.id);
      const botAlt = clean(sock.user.lid || "");
      const myClean = clean(sender);
      const myAlt = clean(m?.key?.participantAlt || "");

      const findP = (cleanId, altId) => meta.participants.find(p => {
        const pid = clean(p.id);
        const pAlt = clean(p.lid || p.jid || "");
        return pid === cleanId || pid === altId || pAlt === cleanId || pAlt === altId;
      });

      const me = findP(botClean, botAlt);
      if (me?.admin !== "admin" && me?.admin !== "superadmin") {
        return reply("❌ Bot must be admin to add.");
      }
      const user = findP(myClean, myAlt);
      isAdmin = isAdmin || (user?.admin === "admin" || user?.admin === "superadmin");
    } catch { return reply("❌ Failed to get group info."); }
    if (!isAdmin) return reply("❌ Only group admins can add.");

    // ===== GET TARGET =====
    // .add 234810xxxxxxx
    // .add 234810xxxxxxx 234810xxxxxxx
    // .add 234810xxxxxxx,234810xxxxxxx
    if (!args.length) return reply("Usage:\n.add 234810xxxxxxx\n.add 234810xxxxxxx 234810xxxxxxx");

    const numbers = args.join(" ").split(/[\s,]+/).map(a => String(a).replace(/[^0-9]/g, "")).filter(n => n.length >= 10);
    if (!numbers.length) return reply("❌ Give valid number.");

    // ✅ Normalize: 0810... -> 234810..., +234... -> 234...
    const targets = numbers.map(n => {
      let num = n;
      if (num.startsWith("0")) num = "234" + num.slice(1);
      return num + "@s.whatsapp.net";
    });

    try {
      const res = await sock.groupParticipantsUpdate(from, targets, "add");

      let added = [];
      let needInvite = [];
      for (const t of targets) {
        // Baileys fit return jid, participant, or content
        const r = (res || []).find(x => clean(x.jid || x.participant || x.content) === clean(t));
        const status = String(r?.status || r?.content?.status || "");
        if (status === "200" || !r) added.push(t); // no error = assume added
        else if (status === "403" || status === "409" || status === "408") needInvite.push(t);
        else needInvite.push(t);
      }

      let msg = "";
      if (added.length) msg += `✅ Added:\n${added.map(t => "• @${clean(t)}`).join("\n")}\n\n`;
      if (needInvite.length) {
        try {
          const code = await sock.groupInviteCode(from);
          msg += `⚠️ Privacy blocked - Send invite link:\nhttps://chat.whatsapp.com/${code}\nTo: ${needInvite.map(t => "@" + clean(t)).join(" ")}`;
        } catch {
          msg += `⚠️ Could not add (privacy): ${needInvite.map(t => "@" + clean(t)).join(" ")}`;
        }
      }
      // ✅ Mentions must go via sendMessage, no be reply 2nd arg
      await sock.sendMessage(from, { text: msg || "Done", mentions: targets }, { quoted: m });
    } catch (e) {
      console.log("[ADD ERROR]", e.message);
      await reply("❌ Failed to add. User privacy may block, or bot not admin.");
    }
  }
};
