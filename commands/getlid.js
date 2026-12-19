// Commands/getlid.js - Turn Person / Number to LID
module.exports = {
  name: "getlid",
  aliases: ["getuserlid", "lid", "whoislid"],
  desc: "Get LID of a person",
  category: "Tools",
  ownerOnly: false,
  execute: async (a, b, c) => {
    let sock, m, args, from, reply;
    if (a && a.sock) {
      ({ sock, m, args = [], from, reply } = a);
    } else {
      sock = a; m = b; const ctx = c || {};
      args = ctx.args || []; from = ctx.from || m?.chat || m?.from;
      reply = ctx.reply || m?.reply;
    }
    if (!reply) reply = async (txt) => await sock.sendMessage(from, { text: txt }, { quoted: m });

    const ctxInfo = m.message?.extendedTextMessage?.contextInfo || {};
    const quoted = ctxInfo.quotedMessage;
    const mentioned = ctxInfo.mentionedJid || [];

    // ✅ 1. If user REPLY to person message - get that person LID/JID
    if (quoted) {
      const qSender = ctxInfo.participant || ctxInfo.participantAlt || "Unknown";
      const qSenderAlt = ctxInfo.participantAlt || "None";
      const qNumber = (qSenderAlt !== "None" ? qSenderAlt : qSender).split("@")[0].split(":")[0];

      return reply(
        `✅ *Person Found (Reply)*\n\n` +
        `👤 LID / JID: ${qSender}\n` +
        `🔁 Alt JID: ${qSenderAlt}\n` +
        `📞 Number: ${qNumber}\n\n` +
        `Copy this use am:\n${qSender}`
      );
    }

    // ✅ 2. If user MENTION person - @user
    if (mentioned.length > 0) {
      const target = mentioned[0];
      let out = `✅ *Person Found (Mention)*\n\n`;
      for (const jid of mentioned) {
        out += `👤 ${jid}\n📞 ${jid.split("@")[0]}\n\n`;
      }
      out += `Copy am use for config.`;
      return reply(out);
    }

    // ✅ 3. If user type number - 234810... / +234...
    const input = args.join(" ").trim().replace(/[^0-9]/g, "");
    if (input) {
      let num = input;
      // If na LID (long number, no be phone), just format am
      if (num.length > 15) {
        return reply(
          `✅ *LID Check*\n\n` +
          `🆔 LID: ${num}@lid\n` +
          `📞 Raw: ${num}\n\n` +
          `Copy am:\n${num}@lid`
        );
      }
      // Normal phone -> JID
      return reply(
        `✅ *Number to JID*\n\n` +
        `📞 Number: ${num}\n` +
        `🆔 JID: ${num}@s.whatsapp.net\n` +
        `🆔 LID: (Only WhatsApp fit give am, reply to im message use .getlid)\n\n` +
        `Copy JID:\n${num}@s.whatsapp.net`
      );
    }

    // ✅ 4. If na you send am - show your own
    const myJid = m.key.participant || m.key.remoteJid;
    const myAlt = m.key.participantAlt || "None";
    return reply(
      `❌ Usage:\n` +
      `.getlid - Reply to person message\n` +
      `.getlid @user - Mention person\n` +
      `.getlid 2348101234567 - Number to JID\n\n` +
      `*Your Own:*\n` +
      `🆔 You: ${myJid}\n` +
      `🔁 Alt: ${myAlt}`
    );
  }
};
