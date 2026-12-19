const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "database");
function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function clean(v) { return String(v || "").split(":")[0].split("@")[0]; }

function loadJson(file, fallback) {
  try { if (!fs.existsSync(file)) return fallback; return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
}
function saveJson(file, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(file, JSON.stringify(data, null, 2)); }

// Get target from mention / reply / number
function getTarget(m, rest) {
  const ctx = m?.message?.extendedTextMessage?.contextInfo;
  if (ctx?.mentionedJid?.[0]) return digits(ctx.mentionedJid[0]);
  if (ctx?.participant) return digits(ctx.participant);
  // rest[0] or rest[1] depending on caller
  for (const a of rest) {
    const d = digits(a);
    if (d && d.length >= 7) return d;
  }
  return null;
}

module.exports = {
  name: "control",
  aliases: ["ctrl", "c"],
  category: "owner",
  desc: "1 cmd = 3 features: mode, sudo, ban",
  ownerOnly: true,

  async execute({ sock, m, from, args, number, sender, isMainOwner, isSessionOwner, config, reply }) {
    const sub = (args[0] || "").toLowerCase();
    const rest = args.slice(1);
    const botId = digits(number || config?.botId || config?.sessionNumber || sock?.user?.id);

    // ===== FEATURE 1: MODE =====
    if (sub === "mode") {
      const modeRaw = (rest[0] || "").toLowerCase();
      if (!["public", "private", "self"].includes(modeRaw)) {
        return reply("Usage:\n.control mode public\n.control mode private");
      }
      const mode = modeRaw === "private" ? "self" : modeRaw; // ✅ unify with botsettings: self
      saveJson(path.join(DIR, `mode_${botId}.json`), { mode });
      // Also sync to settings_ file so botsettings menu shows it
      const settingsFile = path.join(DIR, `settings_${botId}.json`);
      const settings = loadJson(settingsFile, {});
      settings.mode = mode;
      saveJson(settingsFile, settings);
      if (config) config.mode = mode;
      if (sock) sock.__liveSettings = { ...(sock.__liveSettings || {}), mode };
      return reply(`✅ Mode set to *${mode}* for THIS session only.\n${mode === "public" ? "Everyone can use bot ✅" : "Only owner/sudo can use bot 🔒"}`);
    }

    // ===== FEATURE 2: SUDO =====
    if (sub === "sudo") {
      const action = (rest[0] || "").toLowerCase();
      if (!["add", "del", "remove", "list"].includes(action)) {
        return reply("Usage:\n.control sudo add 92300xxxx\n.control sudo add @user\n.control sudo del 92300xxxx\n.control sudo list");
      }
      const file = path.join(DIR, `sudo_${botId}.json`);
      let db = loadJson(file, { sudo: [] });
      if (!Array.isArray(db.sudo)) db.sudo = [];

      if (action === "list") {
        return reply(`👑 SUDO for this session:\n${db.sudo.length ? db.sudo.map(n => "• " + n).join("\n") : "None"}`);
      }
      // ✅ FIX: mention / reply / number all work
      const target = getTarget(m, rest.slice(1));
      if (!target) return reply("Give number / tag / reply. Example: .control sudo add 92300xxxx");
      if (target === digits(sender)) return reply("❌ You are already owner, no need sudo.");
      if (action === "add") {
        if (db.sudo.includes(target)) return reply(`⚠️ Already sudo: ${target}`);
        db.sudo.push(target);
        saveJson(file, db);
        if (config) { if (!Array.isArray(config.sudo)) config.sudo = []; if (!config.sudo.includes(target)) config.sudo.push(target); }
        return reply(`✅ Sudo added: ${target}`);
      }
      // del / remove
      if (!db.sudo.includes(target)) return reply(`⚠️ Not sudo: ${target}`);
      db.sudo = db.sudo.filter(n => n !== target);
      saveJson(file, db);
      if (config && Array.isArray(config.sudo)) config.sudo = config.sudo.filter(n => n !== target);
      return reply(`✅ Sudo removed: ${target}`);
    }

    // ===== FEATURE 3: BAN =====
    if (sub === "ban") {
      if (!isMainOwner) return reply("🔐 Main Owner only.");
      const action = ["unban", "del", "remove", "list"].includes((rest[0] || "").toLowerCase()) ? rest[0].toLowerCase() : "add";
      const targetArgs = action === "add" ? rest : rest.slice(1);

      const file = path.join(DIR, `banned.json`);
      let db = loadJson(file, { banned: [] });
      if (!Array.isArray(db.banned)) db.banned = [];

      if (action === "list") {
        return reply(`🚫 BANNED (all sessions):\n${db.banned.length ? db.banned.map(n => "• " + n).join("\n") : "None"}`);
      }

      const target = getTarget(m, targetArgs);
      if (!target) return reply("Usage:\n.control ban 92300xxxx\n.control ban @user\n.control unban 92300xxxx\n.control ban list");

      if (action === "add") {
        if (db.banned.includes(target)) return reply(`⚠️ Already banned: ${target}`);
        db.banned.push(target);
        saveJson(file, db);
        // ✅ FIX: no crash if bannedNumbers undefined
        if (config) { if (!Array.isArray(config.bannedNumbers)) config.bannedNumbers = []; if (!config.bannedNumbers.includes(target)) config.bannedNumbers.push(target); }
        return reply(`🚫 Banned from ALL sessions: ${target}`);
      }
      // unban
      if (!db.banned.includes(target)) return reply(`⚠️ Not banned: ${target}`);
      db.banned = db.banned.filter(n => n !== target);
      saveJson(file, db);
      if (config && Array.isArray(config.bannedNumbers)) config.bannedNumbers = config.bannedNumbers.filter(n => n !== target);
      return reply(`✅ Unbanned: ${target}`);
    }

    // ===== HELP =====
    return reply(
      `⚡ *PRIME MD - CONTROL*\n\n` +
      `1️⃣ .control mode public / private\n` +
      `2️⃣ .control sudo add / del / list\n` +
      `3️⃣ .control ban 92300xxxx (Main Owner only)\n` +
      `4️⃣ .control unban 92300xxxx\n` +
      `5️⃣ .control ban list\n\n` +
      `Tip: You can tag or reply instead of typing number.\nExample: .control sudo add @user`
    );
  }
};
