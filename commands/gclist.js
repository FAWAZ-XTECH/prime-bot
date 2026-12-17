const fs = require("fs-extra");

function getFile(number) {
  return `./database/gclist_${number}.json`;
}

module.exports = {
  name: "gclist",
  aliases: ["commongroups", "groups", "findgroups"],
  category: "group",
  desc: "Reply to person + .gclist = List all groups they are in. Reply number = Bot sends link to them",
  ownerOnly: false, mainOwnerOnly: false,

  // ===== STEP 2: USER REPLIES WITH NUMBER =====
  async onMessage({ sock, m, from, sender, number, text }) {
    try {
      if (!from.endsWith("@g.us") && !from.endsWith("@s.whatsapp.net")) return;
      if (m.key.fromMe) return;
      if (!text || !/^\d+$/.test(text.trim())) return;

      const f = getFile(number);
      if (!fs.existsSync(f)) return;
      const pending = JSON.parse(fs.readFileSync(f, "utf8"));

      // Only the person who asked .gclist can reply with number
      // pending.requester = sender who did .gclist
      if (pending.requester !== sender) return;
      // Expire after 5 minutes
      if (Date.now() - pending.time > 5 * 60 * 1000) { fs.unlinkSync(f); return; }

      const idx = parseInt(text.trim()) - 1;
      const group = pending.groups[idx];
      if (!group) {
        await sock.sendMessage(from, { text: `❌ Invalid number. Reply 1 to ${pending.groups.length}` });
        return;
      }

      // ===== GET LINK + SEND TO THE PERSON =====
      try {
        const code = await sock.groupInviteCode(group.id);
        const link = `https://chat.whatsapp.com/${code}`;

        // Send link to the target person in DM
        await sock.sendMessage(pending.target, { text: `🔗 *GROUP LINK FOR YOU*\n\nGroup: *${group.subject}*\nLink: ${link}\n\nSent by PRIME MD ⚡` });

        await sock.sendMessage(from, { text: `✅ Sent *${group.subject}* link to @${pending.target.split("@")[0]}\n\n${link}\n⚡ PRIME MD`, mentions: [pending.target] });
      } catch {
        await sock.sendMessage(from, { text: `❌ Bot must be admin in *${group.subject}* to get link.` });
      }
      fs.unlinkSync(f);
    } catch {}
  },

  async execute({ sock, m, from, args, sender, number, reply }) {
    // ===== STEP 1: REPLY TO PERSON + .gclist =====
    let target = null;
    const quoted = m.message?.extendedTextMessage?.contextInfo?.participant;
    const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (quoted) target = quoted;
    else if (mentioned) target = mentioned;
    else if (args[0]) {
      const num = String(args[0]).replace(/[^0-9]/g, "");
      if (num) target = num + "@s.whatsapp.net";
    }
    if (!target) return reply("Usage:\nReply to person + .gclist\n.gclist @user\n.gclist 92300xxxxxxx");

    const targetNum = target.split("@")[0].split(":")[0].replace(/[^0-9]/g, "");
    const targetJid = targetNum + "@s.whatsapp.net";

    await reply("🔍 Searching all groups... Please wait...");

    try {
      const allGroups = await sock.groupFetchAllParticipating();
      const list = Object.values(allGroups);

      // Find groups where target person is inside
      const common = list.filter(g => {
        const parts = g.participants || [];
        return parts.some(p => String(p.id).includes(targetNum));
      });

      if (!common.length) {
        return reply(`❌ @${targetNum} is not in any group with the bot.`, { mentions: [targetJid] });
      }

      // Save for Step 2
      await fs.ensureDir("./database");
      fs.writeFileSync(getFile(number), JSON.stringify({
        requester: sender,
        target: targetJid,
        groups: common.map(g => ({ id: g.id, subject: g.subject })),
        time: Date.now()
      }));

      // ===== LIST 1 TO END =====
      let text = `👥 *GROUPS - @${targetNum} IS INSIDE*\n\n`;
      common.forEach((g, i) => {
        text += `*${i + 1}.* ${g.subject}\n   👥 ${g.participants.length} members\n`;
      });
      text += `\nReply with a number (1-${common.length})\nBot will send that group link to @${targetNum}\n\n⏳ Expires in 5 mins\n⚡ PRIME MD`;

      await sock.sendMessage(from, { text, mentions: [targetJid] });
    } catch (e) {
      await reply("❌ Failed to fetch groups.");
    }
  }
};
