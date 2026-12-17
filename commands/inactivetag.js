const fs = require("fs-extra");
function getFile(number, groupId) {
  return `./database/activity_${number}_${groupId.replace(/[^0-9]/g, "")}.json`;
}
function load(number, groupId) {
  try { return JSON.parse(fs.readFileSync(getFile(number, groupId), "utf8")); } catch { return {}; }
}

module.exports = {
  name: "inactivetag",
  aliases: ["inactivemembers", "offlinetag"],
  category: "group",
  desc: "Tag members inactive for X days - .inactivetag 7",
  ownerOnly: false, mainOwnerOnly: false,

  async execute({ sock, from, args, sender, isOwner, number, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");
    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      isAdmin = (user?.admin === "admin" || user?.admin === "superadmin");
    } catch {}
    if (!isAdmin) return reply("❌ Only group admins.");

    const days = parseInt(args[0]) || 7;
    const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
    const db = load(number, from);
    const meta = await sock.groupMetadata(from);
    const members = meta.participants.map(p => p.id);

    // Inactive = in group but last seen < cutoff OR never seen
    const inactive = members.filter(jid => {
      const num = jid.split("@")[0].split(":")[0];
      const last = db[jid] || db[num] || db[num + "@s.whatsapp.net"] || 0;
      return last < cutoff;
    });
    if (!inactive.length) return reply(`✅ Everyone was active in last ${days} days!`);

    let text = `😴 *INACTIVE MEMBERS - ${days}+ Days*\n\n`;
    inactive.forEach((id, i) => { text += `${i + 1}. @${id.split("@")[0]}\n`; });
    text += `\nTotal: *${inactive.length}* inactive\n⚡ PRIME MD`;
    await sock.sendMessage(from, { text, mentions: inactive });
  }
};
