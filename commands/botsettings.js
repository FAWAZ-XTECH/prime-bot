const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "database");
function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function getBotId(sock, fallback) { return digits(fallback || sock?.sessionBotId || sock?.__botSettingsId || sock?.user?.id || sock?.user?.lid); }
function getFile(botId) { return path.join(DIR, `settings_${botId}.json`); }
function load(botId) { try { const f = getFile(botId); if (!fs.existsSync(f)) return null; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } }
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }
function loadJson(name, botId) { try { const f = path.join(DIR, `${name}_${botId}.json`); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; } }
function saveJson(name, botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(path.join(DIR, `${name}_${botId}.json`), JSON.stringify(data, null, 2)); }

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

const ENGINE_SYNC = {
  antilink: { file: "antilink", apply: (prev, v) => ({ ...prev, enabled: v, mode: prev.mode || "delete", allowlist: prev.allowlist || [] }) },
  antidelete: { file: "antidelete", apply: (prev, v) => ({ ...prev, enabled: v }) },
  antiviewonce: { file: "antiviewonce", apply: (prev, v) => ({ ...prev, enabled: v }) },
  antistatus: { file: "antistatus", apply: (prev, v) => ({ ...prev, enabled: v, autoView: true, saveStatus: true }) },
  antibot: { file: "antibot", apply: (prev, v) => ({ ...prev, enabled: v, mode: prev.mode || "delete" }) },
};

// ✅ LIVE - always read fresh from disk, no cache, no restart needed
function getLiveSettings(sock, fallback) {
  const botId = getBotId(sock, fallback);
  const db = { ...DEFAULTS, ...(load(botId) || {}) };
  if (sock) sock.__liveSettings = db;
  return db;
}
function getPrefix(sock, fallback) { return getLiveSettings(sock, fallback).prefix || "."; }
function getMode(sock, fallback) { return getLiveSettings(sock, fallback).mode || "public"; }
function isSelfMode(sock, fallback) { return getMode(sock, fallback) === "self"; }

function getText(m) {
  const msg = m.message || {};
  const inner = msg.ephemeralMessage?.message || msg.viewOnceMessage?.message || msg.viewOnceMessageV2?.message || msg;
  return inner.conversation || inner.extendedTextMessage?.text || inner.imageMessage?.caption || inner.videoMessage?.caption || "";
}

// ✅ Attach live settings to sock - no index.js needed
function attachEngine(sock, config) {
  if (config) { sock.__botSettingsConfig = config; const b = digits(config.botId || config.sessionNumber); if (b) sock.__botSettingsId = b; }
  if (!sock || sock.__botSettingsAttached) {
    // Still refresh live settings even if already attached
    if (sock) getLiveSettings(sock);
    return;
  }
  sock.__botSettingsAttached = true;
  getLiveSettings(sock);
  console.log(`✅ BOTSETTINGS LIVE ATTACHED for ${getBotId(sock)}`);
}

async function handleExecute({ sock, m, from, args, isOwner, reply, number, config, prefix }) {
  if (!isOwner) return reply("⛔ Owner Only.");
  const botId = getBotId(sock, number || config?.botId);
  let db = getLiveSettings(sock, number || config?.botId);

  const setting = (args[0] || "menu").toLowerCase();
  const value = args.slice(1).join(" ").trim();

  if (setting === "menu" || setting === "list" || setting === "status") {
    return reply(`⚙️ *BOT SETTINGS - 20*\n\n*BOT INFO (1-5)*\n1. prefix - \`${db.prefix}\`\n2. mode - \`${db.mode}\` (public/self)\n3. botname - \`${db.botname}\`\n4. ownername - \`${db.ownername}\`\n5. timezone - \`${db.timezone}\`\n\n*AUTO (6-12)*\n6. autoread - ${db.autoread ? "✅ ON" : "❌ OFF"}\n7. autoviewstatus - ${db.autoviewstatus ? "✅ ON" : "❌ OFF"}\n8. autolikestatus - ${db.autolikestatus ? "✅ ON" : "❌ OFF"}\n9. autoreact - ${db.autoreact ? "✅ ON" : "❌ OFF"}\n10. autotyping - ${db.autotyping ? "✅ ON" : "❌ OFF"}\n11. autorecording - ${db.autorecording ? "✅ ON" : "❌ OFF"}\n12. autoonline - ${db.autoonline ? "✅ ON" : "❌ OFF"}\n\n*GROUP (13-14)*\n13. autowelcome - ${db.autowelcome ? "✅ ON" : "❌ OFF"}\n14. autogoodbye - ${db.autogoodbye ? "✅ ON" : "❌ OFF"}\n\n*PROTECTION (15-19)*\n15. antilink - ${db.antilink ? "✅ ON" : "❌ OFF"}\n16. antibot - ${db.antibot ? "✅ ON" : "❌ OFF"}\n17. antidelete - ${db.antidelete ? "✅ ON" : "❌ OFF"}\n18. antiviewonce - ${db.antiviewonce ? "✅ ON" : "❌ OFF"}\n19. antistatus - ${db.antistatus ? "✅ ON" : "❌ OFF"}\n\n*MENU (20)*\n20. menuimage - ${db.menuimage ? "✅ SET" : "❌ NOT SET"}\n\nUsage:\n${db.prefix}botsettings prefix !\n${db.prefix}botsettings mode self\n${db.prefix}botsettings botname PRIME MD\n${db.prefix}botsettings autoread on\n${db.prefix}botsettings menuimage https://link.jpg\n${db.prefix}botsettings reset\n⚡ PRIME MD`);
  }

  if (setting === "reset") {
    db = { ...DEFAULTS }; save(botId, db);
    if (config) Object.assign(config, db);
    if (sock) sock.__liveSettings = db;
    return reply("✅ *SETTINGS RESET*\nAll settings back to default.\nPrefix: .\nMode: public\nBotname: PRIME MD\n\n✅ Applied instantly - no restart needed for this plugin.");
  }

  if (!Object.keys(DEFAULTS).includes(setting)) {
    return reply(`❌ Unknown setting: ${setting}\nType ${db.prefix}botsettings menu`);
  }

  if (["prefix", "botname", "ownername", "timezone", "menuimage"].includes(setting)) {
    if (!value) return reply(`Usage: ${db.prefix}botsettings ${setting} <value>\nCurrent: ${db[setting]}`);
    if (setting === "prefix" && value.length > 2) return reply("❌ Prefix must be 1-2 chars. Example: . ! /");
    if (setting === "prefix" && /\s/.test(value)) return reply("❌ Prefix cannot contain space.");
    if (setting === "menuimage" && !value.startsWith("http")) return reply("❌ Menuimage must be a link. Example: .botsettings menuimage https://link.jpg");
    db[setting] = value; save(botId, db);
    if (config) config[setting] = value;
    if (sock) sock.__liveSettings = db;
    return reply(`✅ *${setting.toUpperCase()} UPDATED*\nNew value: \`${value}\`\n${setting === "prefix" ? `\n✅ Live now! Use \`${value}botsettings\` from now. Example: \`${value}botsettings menu\`` : ""}\n\n⚡ PRIME MD`);
  }

  if (setting === "mode") {
    const v = value.toLowerCase();
    if (!["public", "self", "private"].includes(v)) return reply("Usage: .botsettings mode public / self\nCurrent: " + db.mode);
    db.mode = v === "private" ? "self" : v; save(botId, db);
    if (config) config.mode = db.mode;
    if (sock) sock.__liveSettings = db;
    return reply(`✅ *MODE: ${db.mode.toUpperCase()}*\n\n${db.mode === "public" ? "Everyone can use bot ✅" : "Only owner can use bot 🔒"}\n\n✅ Applied instantly in this plugin.`);
  }

  if (!["on", "off", "enable", "disable", "true", "false"].includes(value.toLowerCase())) {
    return reply(`Usage: ${db.prefix}botsettings ${setting} on/off\nCurrent: ${db[setting] ? "✅ ON" : "❌ OFF"}`);
  }
  const enable = ["on", "enable", "true"].includes(value.toLowerCase());
  db[setting] = enable; save(botId, db);
  if (config) config[setting] = enable;
  if (sock) sock.__liveSettings = db;

  try {
    const autoDb = loadJson("auto", botId);
    if (!autoDb["global"]) autoDb["global"] = {};
    autoDb["global"][setting] = enable;
    saveJson("auto", botId, autoDb);
    const sync = ENGINE_SYNC[setting];
    if (sync) {
      const engDb = loadJson(sync.file, botId);
      engDb["global"] = sync.apply(engDb["global"] || {}, enable);
      saveJson(sync.file, botId, engDb);
    }
  } catch (e) { console.log("[BOTSETTINGS SYNC ERROR]", e.message); }

  return reply(`${enable ? "✅" : "❌"} *${setting.toUpperCase()} ${enable ? "ON" : "OFF"}*\n\nSaved + Synced ✅`);
}

module.exports = {
  name: "botsettings",
  aliases: ["settings", "set", "config", "botsetting"],
  category: "owner",
  desc: "20 Bot Settings in 1 - .botsettings <setting> <value>",
  ownerOnly: true,
  attachEngine,
  getLiveSettings,
  getPrefix,
  getMode,
  isSelfMode,

  // ✅ SELF-HANDLING: Works with ANY prefix, no index.js change needed
  // Your index.js just needs to call onMessage for all plugins (it already does for auto/antilink)
  onMessage: async (a, b) => {
    try {
      const sock = a?.sock || a;
      const m = a?.m || b;
      const config = a?.config || b?.config;
      if (!sock || !m?.message) return;
      attachEngine(sock, config);
      if (m.key.fromMe && !a?.isOwner) { /* owner botsettings can be fromMe too - allow */ }

      const text = getText(m).trim();
      if (!text) return;
      // Accept ., !, /, #, or no prefix - so you never get locked out after prefix change
      const lower = text.toLowerCase();
      const prefixes = [".", "!", "/", "#", "$", "%", "+"];
      let body = null;
      if (prefixes.some(p => lower.startsWith(p + "botsettings") || lower.startsWith(p + "settings") || lower.startsWith(p + "set") || lower.startsWith(p + "config"))) {
        body = text.slice(1).trim();
      } else if (lower.startsWith("botsettings") || lower.startsWith("settings ")) {
        body = text.trim();
      } else return;

      const parts = body.split(/\s+/);
      const cmd = parts[0].toLowerCase();
      if (!["botsettings", "settings", "set", "config", "botsetting"].includes(cmd)) return;
      // Avoid double-run: if index.js already routed this as a command, skip (it sets __handled)
      if (m.__botsettingsHandled) return;
      m.__botsettingsHandled = true;

      const from = a?.from || m.key.remoteJid;
      const sender = a?.sender || m.key.participant || from;
      const isOwner = a?.isOwner ?? (m.key.fromMe ? true : false);
      // For safety, only owner can use via onMessage fallback (index.js already checks ownerOnly)
      if (!isOwner && !m.key.fromMe) return;

      const args = parts.slice(1);
      const reply = async (txt) => await sock.sendMessage(from, { text: txt }, { quoted: m });
      await handleExecute({ sock, m, from, args, isOwner: true, reply, number: a?.number, config, prefix: getPrefix(sock) });
    } catch (e) { console.log("[BOTSETTINGS onMessage]", e.message); }
  },

  execute: async (a, b, c) => {
    let sock, m, args, from, sender, isOwner, config, reply, number, prefix;
    if (a && a.sock) { ({ sock, m, args = [], from, sender, isOwner, config, reply, number, prefix } = a); }
    else { sock = a; m = b; const ctx = c || {}; args = ctx.args || []; from = ctx.from || m?.chat || m?.from; sender = ctx.sender || m?.sender; isOwner = ctx.isOwner || m?.isOwner; config = ctx.config; reply = ctx.reply || m?.reply; number = ctx.number; prefix = ctx.prefix; }
    if (!reply) reply = async (txt) => await sock.sendMessage(from, { text: txt }, { quoted: m });
    if (!config) config = {};
    attachEngine(sock, config);
    if (m) m.__botsettingsHandled = true; // prevent onMessage double-run
    await handleExecute({ sock, m, from, args, isOwner, reply, number, config, prefix });
  }
};
