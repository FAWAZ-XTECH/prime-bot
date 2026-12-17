module.exports = {
  name: "alive",
  aliases: ["a", "bot", "online"],
  category: "general",
  desc: "1 cmd = 3 features: Alive Check + Bot Info + Owner Info",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ from, number, isMainOwner, isSessionOwner, config, reply }) {

    // ===== FEATURE 1: ALIVE CHECK =====
    // ===== FEATURE 2: BOT INFO =====
    // ===== FEATURE 3: OWNER INFO =====

    let role = "User";
    if (isMainOwner) role = "👑 MAIN OWNER - Controls FULL Bot";
    else if (isSessionOwner) role = "👑 SESSION OWNER - Controls THIS Session";

    await reply(
      `⚡ *PRIME MD IS ALIVE!* ⚡\n\n` +
      `1️⃣ *ALIVE CHECK*\n` +
      `• Status: *🟢 ONLINE*\n` +
      `• Bot: *${config.botName}*\n` +
      `• Prefix: *${config.prefix}*\n\n` +
      `2️⃣ *BOT INFO*\n` +
      `• Bot Number: *${number}*\n` +
      `• Mode: *${config.mode}*\n` +
      `• Pairing: *Code Only - No QR*\n` +
      `• Multi-Session: *YES*\n\n` +
      `3️⃣ *OWNER INFO*\n` +
      `• Your Role: *${role}*\n` +
      `• Main Owner: *923092204205*\n` +
      `• Session Owner: *${number}*\n\n` +
      `Type *${config.prefix}menu* for all commands\n` +
      `Type *${config.prefix}ping* for speed`
    );
  }
};
