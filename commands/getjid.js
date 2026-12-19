// Commands/getjid.js - Turn Group Link to JID
module.exports = {
  name: "getjid",
  aliases: ["gcjid", "linktojid", "getgroupjid"],
  desc: "Turn WhatsApp group link to JID",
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

    const link = args.join(" ").trim();

    if (!link) {
      return reply(
        "❌ Usage:\n" +
        ".getjid https://chat.whatsapp.com/xxx\n\n" +
        "Example:\n" +
        ".getjid https://chat.whatsapp.com/J6frND7Fmd06qC91Ojpdox"
      );
    }

    // ✅ Extract invite code from link
    // Works for: https://chat.whatsapp.com/xxx
    // Works for: chat.whatsapp.com/xxx?s=cl
    // Works for: just the code alone
    let code = link;
    if (link.includes("chat.whatsapp.com/")) {
      code = link.split("chat.whatsapp.com/")[1].split("?")[0].split("/")[0].trim();
    }
    code = code.trim();

    if (!code || code.length < 10) {
      return reply("❌ Invalid link. Send full link like:\nhttps://chat.whatsapp.com/xxx");
    }

    await reply("⏳ Fetching group JID...");

    try {
      const info = await sock.groupGetInviteInfo(code);

      return reply(
        `✅ *Group Found*\n\n` +
        `📌 Name: ${info.subject || "-"}\n` +
        `🆔 Group JID: ${info.id}\n` +
        `👥 Members: ${info.size || "-"}\n` +
        `👤 Owner: ${info.owner || "Hidden"}\n` +
        `📝 Desc: ${(info.desc || "-").slice(0, 200)}\n\n` +
        `Copy this JID use am for your config:\n` +
        `${info.id}`
      );
    } catch (e) {
      console.log("[GETJID ERROR]", e.message);
      return reply(
        "❌ Link don expire or group don revoke am.\n" +
        "Or bot never connect well.\n" +
        "Try again with fresh link."
      );
    }
  }
};
