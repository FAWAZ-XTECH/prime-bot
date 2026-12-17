const os = require("os");

let startTime = Date.now();

function formatUptime(ms) {
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${d}d ${h}h ${m}m ${sec}s`;
}

module.exports = {
  name: "ping",
  aliases: ["p", "speed", "alive"],
  category: "general",
  desc: "1 cmd = 3 features: Speed + Uptime + Session Info",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, number, isMainOwner, isSessionOwner, config, reply }) {

    // ===== FEATURE 1: SPEED / LATENCY =====
    const start = Date.now();
    const msg = await sock.sendMessage(from, { text: "🏓 Pinging..." }, { quoted: m });
    const latency = Date.now() - start;

    // ===== FEATURE 2: UPTIME + SYSTEM =====
    const uptime = formatUptime(Date.now() - startTime);
    const ram = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(0);

    // ===== FEATURE 3: SESSION INFO =====
    let role = "User";
    if (isMainOwner) role = "👑 MAIN OWNER - Full Bot";
    else if (isSessionOwner) role = "👑 SESSION OWNER - This Session";
    else role = "User";

    // Edit the pinging message with all 3 features
    await sock.sendMessage(from, {
      text:
        `⚡ *PRIME MD - PONG!*\n\n` +
        `1️⃣ *SPEED*\n` +
        `• Latency: *${latency}ms*\n` +
        `• Status: ${latency < 500 ? "🟢 Fast" : latency < 1000 ? "🟡 Medium" : "🔴 Slow"}\n\n` +
        `2️⃣ *UPTIME*\n` +
        `• Uptime: *${uptime}*\n` +
        `• RAM: *${ram} MB*\n` +
        `• Platform: *${os.platform()}*\n\n` +
        `3️⃣ *SESSION*\n` +
        `• Bot Number: *${number}*\n` +
        `• Your Role: *${role}*\n` +
        `• Mode: *${config.mode}*\n` +
        `• Prefix: *${config.prefix}*\n\n` +
        `✅ PRIME MD is ONLINE`,
      edit: msg.key
    });
  }
};
