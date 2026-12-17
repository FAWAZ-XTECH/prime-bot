const fs = require("fs-extra");

function getFile(number, groupId) {
  const safe = groupId.replace(/[^0-9]/g, "");
  return `./database/muted_${number}_${safe}.json`;
}
function loadMuted(number, groupId) {
  try {
    const f = getFile(number, groupId);
    if (!fs.existsSync(f)) return [];
    return JSON.parse(fs.readFileSync(f, "utf8")).muted || [];
  } catch { return []; }
}

module.exports = {
  name: "mute",
  aliases: ["silence"],
  category: "group",
  desc: "Mute user - Bot auto-deletes their messages",
  ownerOnly: false,
  mainOwnerOnly: false,

  // ===== AUTO-DELETE MUTED USER MESSAGES =====
  async onMessage({ sock, m, from, sender, number }) {
    try {
      if (!from.endsWith("@g.us")) return;
      const muted = loadMuted(number, from);
      if (!muted.includes(sender)) return;
      // Don't delete bot / owner
      if (m.key.fromMe) return;
      await sock.sendMessage(from, { delete: m.key });
    } catch {}
  },

  async execute({ sock, m, from, args, sender, isOwner, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");

    // ===== ADMIN CHECK =====
    let isAdmin = isOwner;
    let meta;
    try {
      meta = await sock.groupMetadata(from);
      const me = meta.participants.find(p => p.id === sock.user.id || p.id.split(":")[0] === sock.user.id.split(":")[0]);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      isAdmin = (me?.admin === "admin" || me?.admin === "superadmin") && (user?.admin === "admin" || user?.admin === "superadmin");
      if (me?.admin !== "admin" && me?.admin !== "superadmin") return reply("❌ Bot must be admin to mute (to delete messages).");
    } catch { return reply("❌ Failed to get group info."); }
    if (!isAdmin) return reply("❌ Only group admins can mute.");

    // ===== GET TARGET =====
    let target = null;
    const quoted = m.message?.extendedTextMessage?.contextInfo?.participant;
    const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (quoted) target = quoted;
    else if (mentioned) target = mentioned;
    else if (args[0]) {
      const num = String(args[0]).replace(/[^0-9]/g, "");
      if (num) target = num;
    }
    if (!target) return reply("Usage:\n.mute @user\nReply to user + .mute\n.mute 92300xxxxxxx");

    const targetNum = String(target).split("@")[0].split(":")[0].replace(/[^0-9]/g, "");

    // Cannot mute admin / owner
    const targetInfo = meta.participants.find(p => p.id.includes(targetNum));
    if (targetInfo?.admin === "admin" || targetInfo?.admin === "superadmin") {
      return reply("❌ Cannot mute an admin.");
    }

    await fs.ensureDir("./database");
    const file = getFile(args._number || "", from); // placeholder, fixed below
    // Use number from closure - we get it from execute args
    const sessionNumber = m._sessionNumber || "";
    // Fallback: load via from + use execute param number if available
    const num = arguments[0].number || sessionNumber;
    const f = getFile(num, from);
    let db = { muted: [] };
    if (fs.existsSync(f)) db = JSON.parse(fs.readFileSync(f, "utf8"));
    if (db.muted.includes(targetNum)) return reply(`⚠️ @${targetNum} is already muted.`, { mentions: [targetNum + "@s.whatsapp.net"] });
    db.muted.push(targetNum);
    fs.writeFileSync(f, JSON.stringify(db));

    await reply(`🔇 Muted @${targetNum}\nTheir messages will be auto-deleted.\nUse .unmute to unmute.\n⚡ PRIME MD`, { mentions: [targetNum + "@s.whatsapp.net"] });
  }
};
