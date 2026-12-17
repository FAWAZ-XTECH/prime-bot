let startTime = Date.now();

function formatUptime(ms) {
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h ${m}m ${sec}s`;
  if (h > 0) return `${h}h ${m}m ${sec}s`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

module.exports = {
  name: "uptime",
  aliases: ["up", "online-time"],
  category: "general",
  desc: "1 cmd = 3 features: Bot Uptime + Started At + Session Info",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ number, isMainOwner, isSessionOwner, config, reply }) {

    const uptime = formatUptime(Date.now() - startTime);
    const startedAt = new Date(startTime).toLocaleString("en-PK", { timeZone: "Asia/Karachi" });

    let role = "User";
    if (isMainOwner) role = "👑 MAIN OWNER";
    else if (isSessionOwner) role = "👑 SESSION OWNER";

    await reply(
      `⏱️ *PRIME MD - UPTIME*\n\n` +
      `1️⃣ *BOT UPTIME*\n` +
      `• Online For: *${uptime}*\n` +
      `• Status: *🟢 ONLINE*\n\n` +
      `2️⃣ *STARTED AT*\n` +
      `• Started: *${startedAt}*\n` +
      `• Timezone: *Asia/Karachi*\n\n` +
      `3️⃣ *SESSION*\n` +
      `• Bot Number: *${number}*\n` +
      `• Your Role: *${role}*\n` +
      `• Mode: *${config.mode}*\n` +
      `• Prefix: *${config.prefix}*`
    );
  }
};
