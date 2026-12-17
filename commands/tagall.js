module.exports = {
  name: "tagall",
  aliases: ["tag", "all", "hidetag"],
  category: "group",
  desc: "1 cmd = 3 features: Tag All + Tag Admins + Hide Tag",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, isOwner, reply }) {

    // ===== ONLY IN GROUP =====
    if (!from.endsWith("@g.us")) {
      return reply("❌ This command only works in groups.");
    }

    // ===== CHECK ADMIN =====
    // Session Owner / Main Owner bypass admin check
    let isAdmin = isOwner;
    if (!isAdmin) {
      try {
        const meta = await sock.groupMetadata(from);
        const me = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
        const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
        isAdmin = (me?.admin === "admin" || me?.admin === "superadmin") && (user?.admin === "admin" || user?.admin === "superadmin");
      } catch {}
    }
    if (!isAdmin) return reply("❌ Only group admins can use tagall.");

    const meta = await sock.groupMetadata(from);
    const members = meta.participants.map(p => p.id);
    const admins = meta.participants.filter(p => p.admin === "admin" || p.admin === "superadmin").map(p => p.id);

    const sub = (args[0] || "").toLowerCase();
    const customText = args.join(" ");

    // ===== FEATURE 2: TAG ADMINS =====
    // .tagall admins Hello
    if (sub === "admins") {
      const msg = args.slice(1).join(" ") || "📢 Admins - Attention Please!";
      let text = `📢 *TAG ADMINS*\n\n${msg}\n\n`;
      admins.forEach((id, i) => { text += `${i + 1}. @${id.split("@")[0]}\n`; });
      return sock.sendMessage(from, { text, mentions: admins }, { quoted: m });
    }

    // ===== FEATURE 3: HIDE TAG =====
    // .tagall hide Hello everyone
    if (sub === "hide") {
      const msg = args.slice(1).join(" ") || "📢 Attention Everyone!";
      return sock.sendMessage(from, { text: `📢 *${msg}*`, mentions: members }, { quoted: m });
    }

    // ===== FEATURE 1: TAG ALL =====
    // .tagall Hello everyone
    let text = `📢 *TAG ALL - ${meta.subject}*\n\n${customText || "Attention Everyone!"}\n\n`;
    members.forEach((id, i) => { text += `${i + 1}. @${id.split("@")[0]}\n`; });
    text += `\n👥 Total: *${members.length}* members\n⚡ PRIME MD`;

    await sock.sendMessage(from, { text, mentions: members }, { quoted: m });
  }
};
