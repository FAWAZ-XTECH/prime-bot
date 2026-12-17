const fs = require("fs-extra");
function getFile(number, groupId) {
  return `./database/activity_${number}_${groupId.replace(/[^0-9]/g, "")}.json`;
}
function load(number, groupId) {
  try { return JSON.parse(fs.readFileSync(getFile(number, groupId), "utf8")); } catch { return {}; }
}

module.exports = {
  name: "ghosttag",
  aliases: ["ghosts", "ghostmembers"],
  category: "group",
  desc: "Tag members who never sent a message",
  ownerOnly: false, mainOwnerOnly: false,

  async execute({ sock, from, sender, isOwner, number, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");
    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      isAdmin = (user?.admin === "admin" || user?.admin === "superadmin");
    } catch {}
    if (!isAdmin) return reply("❌ Only group admins.");

    const db = load(number, from);
    const meta = await sock.groupMetadata(from);
    const members = meta.participants.map(p => p.id);

    // Ghost = never in activity DB
    const ghosts = members.filter(jid => {
      const num = jid.split("@")[0].split(":")[0];
      return !db[jid] && !db[num] && !db[num + "@s.whatsapp.net"];
    });
    if (!ghosts.length) return reply("✅ No ghosts! Everyone has chatted.");

    let text = `👻 *GHOST MEMBERS - Never Chatted*\n\n`;
    ghosts.forEach((id, i) => { text += `${i + 1}. @${id.split("@")[0]}\n`; });
    text += `\nTotal: *${ghosts.length}* ghosts\nSay Hi or get kicked 😂\n⚡ PRIME MD`;
    await sock.sendMessage(from, { text, mentions: ghosts });
  }
};
