const fs = require("fs-extra");

function getFile(number, groupId) {
  const safe = groupId.replace(/[^0-9]/g, "");
  return `./database/muted_${number}_${safe}.json`;
}

module.exports = {
  name: "unmute",
  aliases: ["unsilence"],
  category: "group",
  desc: "Unmute user - They can chat again",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, isOwner, number, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");

    // ===== ADMIN CHECK =====
    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const me = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      isAdmin = (me?.admin === "admin" || me?.admin === "superadmin") && (user?.admin === "admin" || user?.admin === "superadmin");
    } catch {}
    if (!isAdmin) return reply("❌ Only group admins can unmute.");

    let target = null;
    const quoted = m.message?.extendedTextMessage?.contextInfo?.participant;
    const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (quoted) target = quoted;
    else if (mentioned) target = mentioned;
    else if (args[0]) {
      const num = String(args[0]).replace(/[^0-9]/g, "");
      if (num) target = num;
    }
    if (!target) return reply("Usage:\n.unmute @user\nReply to user + .unmute\n.unmute 92300xxxxxxx");

    const targetNum = String(target).split("@")[0].split(":")[0].replace(/[^0-9]/g, "");
    const f = getFile(number, from);
    let db = { muted: [] };
    if (fs.existsSync(f)) db = JSON.parse(fs.readFileSync(f, "utf8"));
    if (!db.muted.includes(targetNum)) return reply(`⚠️ @${targetNum} is not muted.`, { mentions: [targetNum + "@s.whatsapp.net"] });

    db.muted = db.muted.filter(n => n !== targetNum);
    fs.writeFileSync(f, JSON.stringify(db));

    await reply(`🔊 Unmuted @${targetNum}\nThey can chat again.\n⚡ PRIME MD`, { mentions: [targetNum + "@s.whatsapp.net"] });
  }
};
