const os = require("os");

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
  name: "runtime",
  aliases: ["uptime", "up", "run"],
  category: "general",
  desc: "1 cmd = 3 features: Uptime + System + Session Runtime",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ number, isMainOwner, isSessionOwner, config, reply }) {

    const uptime = formatUptime(Date.now() - startTime);
    const sysUptime = formatUptime(os.uptime() * 1000);
    const ramUsed = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(0);
    const ramTotal = (os.totalmem() / 1024 / 1024 / 1024).toFixed(1);
    const ramFree = (os.freemem() / 1024 / 1024 / 1024).toFixed(1);
    const cpu = os.cpus()[0]?.model || "Unknown";
    const load = os.loadavg()[0].toFixed(2);

    let role = "User";
    if (isMainOwner) role = "👑 MAIN OWNER";
    else if (isSessionOwner) role = "👑 SESSION OWNER";

    await reply(
      `⏱️ *PRIME MD - RUNTIME*\n\n` +
      `1️⃣ *BOT UPTIME*\n` +
      `• Bot Online: *${uptime}*\n` +
      `• Started: *${new Date(startTime).toLocaleString()}*\n\n` +
      `2️⃣ *SYSTEM*\n` +
      `• Server Uptime: *${sysUptime}*\n` +
      `• RAM Used: *${ramUsed} MB / ${ramTotal} GB*\n` +
      `• RAM Free: *${ramFree} GB*\n` +
      `• CPU: *${cpu}*\n` +
      `• Load: *${load}*\n` +
      `• Platform: *${os.platform()} ${os.arch()}*\n` +
      `• Node: *${process.version}*\n\n` +
      `3️⃣ *SESSION*\n` +
      `• Bot Number: *${number}*\n` +
      `• Your Role: *${role}*\n` +
      `• Mode: *${config.mode}*`
    );
  }
};
