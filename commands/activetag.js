const fs = require("fs-extra");
function getFile(number, groupId) {
  return `./database/activity_${number}_${groupId.replace(/[^0-9]/g, "")}.json`;
}
function load(number, groupId) {
  try { return JSON.parse(fs.readFileSync(getFile(number, groupId), "utf8")); } catch { return {}; }
}

module.exports = {
  name: "activetag",
  aliases: ["activemembers", "onlinetag"],
  category: "group",
  desc: "Tag members active in last X days - .activetag 7",
  ownerOnly: false, mainOwnerOnly: false,

  // ===== TRACK EVERY MESSAGE =====
  async onMessage({ m, from, sender, number }) {
    try {
      if (!from.endsWith("@g.us") || m.key.fromMe) return;
      await fs.ensureDir("./database");
      const f = getFile(number, from);
      const db = load(number, from);
      db[sender] = Date.now();
      fs.writeFileSync(f, JSON.stringify(db));
    } catch {}
  },

  async execute({ sock, from, args, sender, isOwner, reply }) {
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
    const db = load(arguments[0].number, from);
    const active = Object.keys(db).filter(jid => db[jid] >= cutoff);
    if (!active.length) return reply(`❌ No active members in last ${days} days.\nBot starts tracking from now - use again later.`);

    let text = `✅ *ACTIVE MEMBERS - Last ${days} Days*\n\n`;
    active.forEach((id, i) => { text += `${i + 1}. @${id.split("@")[0]}\n`; });
    text += `\nTotal: *${active.length}* active\n⚡ PRIME MD`;
    await sock.sendMessage(from, { text, mentions: active.map(j => j.includes("@") ? j : j + "@s.whatsapp.net") });
  }
};
