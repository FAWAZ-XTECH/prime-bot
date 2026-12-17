const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "database");
function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function getBotId(sock, fallback) { return digits(fallback || sock?.sessionBotId || sock?.__botSettingsId || sock?.user?.id || sock?.user?.lid); }
function getFile(botId) { return path.join(DIR, `settings_${botId}.json`); }
function load(botId) { try { const f = getFile(botId); if (!fs.existsSync(f)) return null; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } }
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }

const DEFAULTS = {
  prefix: ".",
  mode: "public",
  botname: "PRIME MD",
  ownername: "PRIME",
  autoread: false,
  autoviewstatus: false,
  autolikestatus: false,
  autoreact: false,
  autotyping: false,
  autorecording: false,
  autoonline: false,
  autowelcome: false,
  autogoodbye: false,
  antilink: false,
  antibot: false,
  antidelete: false,
  antiviewonce: false,
  antistatus: false,
  timezone: "Africa/Lagos",
  menuimage: ""
};

module.exports = {
  name: "botsettings",
  aliases: ["settings", "set", "config", "botsetting"],
  category: "owner",
  desc: "20 Bot Settings in 1 - .botsettings <setting> <value>",
  ownerOnly: true,

  async execute({ sock, m, from, args, isOwner, reply, number, config, prefix }) {
    if (!isOwner) return reply("⛔ Owner Only.");
    const botId = getBotId(sock, number || config?.botId);
    let db = load(botId) || { ...DEFAULTS };

    const setting = (args[0] || "menu").toLowerCase();
    const value = args.slice(1).join(" ");

    // ===== MENU =====
    if (setting === "menu" || setting === "list" || setting === "status") {
      return reply(`⚙️ *BOT SETTINGS - 20*\n\n*BOT INFO (1-5)*\n1. prefix - \`${db.prefix}\`\n2. mode - \`${db.mode}\` (public/self)\n3. botname - \`${db.botname}\`\n4. ownername - \`${db.ownername}\`\n5. timezone - \`${db.timezone}\`\n\n*AUTO (6-12)*\n6. autoread - ${db.autoread ? "✅ ON" : "❌ OFF"}\n7. autoviewstatus - ${db.autoviewstatus ? "✅ ON" : "❌ OFF"}\n8. autolikestatus - ${db.autolikestatus ? "✅ ON" : "❌ OFF"}\n9. autoreact - ${db.autoreact ? "✅ ON" : "❌ OFF"}\n10. autotyping - ${db.autotyping ? "✅ ON" : "❌ OFF"}\n11. autorecording - ${db.autorecording ? "✅ ON" : "❌ OFF"}\n12. autoonline - ${db.autoonline ? "✅ ON" : "❌ OFF"}\n\n*GROUP (13-14)*\n13. autowelcome - ${db.autowelcome ? "✅ ON" : "❌ OFF"}\n14. autogoodbye - ${db.autogoodbye ? "✅ ON" : "❌ OFF"}\n\n*PROTECTION (15-19)*\n15. antilink - ${db.antilink ? "✅ ON" : "❌ OFF"}\n16. antibot - ${db.antibot ? "✅ ON" : "❌ OFF"}\n17. antidelete - ${db.antidelete ? "✅ ON" : "❌ OFF"}\n18. antiviewonce - ${db.antiviewonce ? "✅ ON" : "❌ OFF"}\n19. antistatus - ${db.antistatus ? "✅ ON" : "❌ OFF"}\n\n*MENU (20)*\n20. menuimage - ${db.menuimage ? "✅ SET" : "❌ NOT SET"}\n\nUsage:\n.botsettings prefix !\n.botsettings mode self\n.botsettings botname PRIME MD\n.botsettings autoread on\n.botsettings menuimage https://link.jpg\n.botsettings reset\n⚡ PRIME MD`);
    }

    // ===== RESET =====
    if (setting === "reset") {
      db = { ...DEFAULTS }; save(botId, db);
      if (config) Object.assign(config, db);
      return reply("✅ *SETTINGS RESET*\nAll settings back to default.\nPrefix: .\nMode: public\nBotname: PRIME MD");
    }

    // ===== VALIDATE =====
    if (!Object.keys(DEFAULTS).includes(setting)) {
      return reply(`❌ Unknown setting: ${setting}\nType .botsettings menu`);
    }

    // ===== TEXT SETTINGS (1-5 + 20) =====
    if (["prefix", "botname", "ownername", "timezone", "menuimage"].includes(setting)) {
      if (!value) return reply(`Usage: .botsettings ${setting} <value>\nCurrent: ${db[setting]}`);
      if (setting === "prefix" && value.length > 2) return reply("❌ Prefix must be 1-2 chars. Example: . ! /");
      if (setting === "menuimage" && !value.startsWith("http")) return reply("❌ Menuimage must be a link. Example: .botsettings menuimage https://link.jpg");
      db[setting] = value; save(botId, db);
      if (config) config[setting] = value;
      return reply(`✅ *${setting.toUpperCase()} UPDATED*\nNew value: \`${value}\`\n\n⚡ PRIME MD`);
    }

    // ===== MODE =====
    if (setting === "mode") {
      const v = value.toLowerCase();
      if (!["public", "self", "private"].includes(v)) return reply("Usage: .botsettings mode public / self\nCurrent: " + db.mode);
      db.mode = v === "private" ? "self" : v; save(botId, db);
      if (config) config.mode = db.mode;
      return reply(`✅ *MODE: ${db.mode.toUpperCase()}*\n\n${db.mode === "public" ? "Everyone can use bot ✅" : "Only owner can use bot 🔒"}`);
    }

    // ===== ON/OFF SETTINGS (6-19) =====
    if (!["on", "off", "enable", "disable", "true", "false"].includes(value.toLowerCase())) {
      return reply(`Usage: .botsettings ${setting} on/off\nCurrent: ${db[setting] ? "✅ ON" : "❌ OFF"}`);
    }
    const enable = ["on", "enable", "true"].includes(value.toLowerCase());
    db[setting] = enable; save(botId, db);
    if (config) config[setting] = enable;

    // Sync with auto/anti files too
    try {
      const autoFile = path.join(DIR, `auto_${botId}.json`);
      const antiFile = path.join(DIR, `anti_${botId}.json`);
      if (fs.existsSync(autoFile)) {
        const autoDb = JSON.parse(fs.readFileSync(autoFile, "utf8"));
        if (autoDb.global) autoDb.global[setting] = enable;
        if (autoDb["global"]) autoDb["global"][setting] = enable;
        fs.writeFileSync(autoFile, JSON.stringify(autoDb, null, 2));
      }
      if (["antilink", "antibot", "antidelete", "antiviewonce", "antistatus"].includes(setting) && fs.existsSync(antiFile)) {
        const antiDb = JSON.parse(fs.readFileSync(antiFile, "utf8"));
        for (const k of Object.keys(antiDb)) {
          if (antiDb[k] && antiDb[k][setting]) antiDb[k][setting].enabled = enable;
        }
        fs.writeFileSync(antiFile, JSON.stringify(antiDb, null, 2));
      }
    } catch {}

    return reply(`${enable ? "✅" : "❌"} *${setting.toUpperCase()} ${enable ? "ON" : "OFF"}*\n\nSaved to database/settings_${botId}.json`);
  }
};
