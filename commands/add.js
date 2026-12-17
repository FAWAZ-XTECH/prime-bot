module.exports = {
  name: "add",
  aliases: ["invite"],
  category: "group",
  desc: "Add member to group",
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
      if (me?.admin !== "admin" && me?.admin !== "superadmin") return reply("❌ Bot must be admin to add.");
    } catch { return reply("❌ Failed to get group info."); }
    if (!isAdmin) return reply("❌ Only group admins can add.");

    // ===== GET TARGET =====
    // .add 92300xxxxxxx
    // .add 92300xxxxxxx, 92300xxxxxxx (multiple)
    if (!args[0]) return reply("Usage:\n.add 92300xxxxxxx\n.add 92300xxxxxxx 92300xxxxxxx");

    const targets = args.map(a => String(a).replace(/[^0-9]/g, "")).filter(Boolean).map(n => n + "@s.whatsapp.net");
    if (!targets.length) return reply("❌ Give valid number.");

    try {
      const res = await sock.groupParticipantsUpdate(from, targets, "add");
      // Check if WhatsApp blocked add - needs invite link
      let added = [];
      let needInvite = [];
      for (const t of targets) {
        const r = res.find(x => x.jid === t || x.participant === t);
        // Baileys returns status
        if (r && (r.status === "200" || r.status === 200)) added.push(t);
        else needInvite.push(t);
      }
      let msg = "";
      if (added.length) msg += `✅ Added:\n${added.map(t => "• @" + t.split("@")[0]).join("\n")}\n\n`;
      if (needInvite.length) {
        // Try invite code if add blocked by privacy
        try {
          const code = await sock.groupInviteCode(from);
          msg += `⚠️ Privacy blocked - Send invite link:\nhttps://chat.whatsapp.com/${code}\nTo: ${needInvite.map(t => "@" + t.split("@")[0]).join(" ")}`;
        } catch {
          msg += `⚠️ Could not add (privacy): ${needInvite.map(t => "@" + t.split("@")[0]).join(" ")}`;
        }
      }
      await reply(msg || "Done", { mentions: targets });
    } catch (e) {
      await reply("❌ Failed to add. User privacy may block, or bot not admin.");
    }
  }
};
