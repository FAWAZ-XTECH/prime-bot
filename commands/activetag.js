const fs = require("fs-extra");

function cleanId(id = "") {
  return id.split("@")[0].split(":")[0];
}
function getFile(groupId) {
  return `./database/activity_${groupId.replace(/[^0-9]/g, "")}.json`;
}
function load(groupId) {
  try { return JSON.parse(fs.readFileSync(getFile(groupId), "utf8")); } catch { return {}; }
}

module.exports = {
  name: "activetag",
  aliases: ["activemembers", "onlinetag"],
  category: "group",
  desc: "Tag members active in last X days - .activetag 7",
  ownerOnly: false, mainOwnerOnly: false,

  // ===== TRACK EVERY MESSAGE =====
  async onMessage({ m, from, sender }) {
    try {
      if (!from.endsWith("@g.us") || m.key.fromMe) return;
      await fs.ensureDir("./database");
      const f = getFile(from);
      const db = load(from);
      // ✅ Save full sender as e come - fit be @lid or @s.whatsapp.net
      // Also save alt so we fit match later
      const realSender = m.key.participantAlt || m.key.participant || sender;
      const key = m.key.participant || sender;
      db[key] = Date.now();
      // Save mapping LID -> JID for mention fix
      if (realSender !== key) db[`_alt_${key}`] = realSender;
      fs.writeFileSync(f, JSON.stringify(db));
    } catch {}
  },

  async execute({ sock, from, args, sender, isOwner, reply, m }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");

    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const myClean = cleanId(sender);
      const myAlt = cleanId(m?.key?.participantAlt || "");
      const user = meta.participants.find(p => {
        const pid = cleanId(p.id);
        const pAlt = cleanId(p.lid || p.jid || "");
        return pid === myClean || pid === myAlt || pAlt === myClean || pAlt === myAlt;
      });
      isAdmin = isAdmin || (user?.admin === "admin" || user?.admin === "superadmin");
    } catch {}
    if (!isAdmin) return reply("❌ Only group admins.");

    const days = parseInt(args[0]) || 7;
    const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
    const db = load(from);
    const active = Object.keys(db).filter(jid => !jid.startsWith("_alt_") && db[jid] >= cutoff);
    if (!active.length) return reply(`❌ No active members in last ${days} days.\nBot starts tracking from now - use again later.`);

    let text = `✅ *ACTIVE MEMBERS - Last ${days} Days*\n\n`;
    // ✅ Use real JID for mention if we get am, else use stored LID
    const mentions = active.map(id => {
      const alt = db[`_alt_${id}`];
      const final = alt || id;
      // Display: if na LID, show number from alt if dey, else LID
      const display = cleanId(alt || id);
      return { jid: final, display };
    });

    mentions.forEach((u, i) => { text += `${i + 1}. @${u.display}\n`; });
    text += `\nTotal: *${mentions.length}* active\n⚡ PRIME MD`;
    await sock.sendMessage(from, { text, mentions: mentions.map(u => u.jid) });
  }
};
