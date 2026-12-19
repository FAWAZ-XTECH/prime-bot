const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "database");
function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function getBotId(sock, fallback) { return digits(fallback || sock?.sessionBotId || sock?.__autoBotId || sock?.user?.id || sock?.user?.lid); }
function getFile(botId) { return path.join(DIR, `auto_${botId}.json`); }
function load(botId) { try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; } }
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }
function loadJson(name, botId) { try { const f = path.join(DIR, `${name}_${botId}.json`); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; } }
function saveJson(name, botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(path.join(DIR, `${name}_${botId}.json`), JSON.stringify(data, null, 2)); }

const DEFAULTS = {
  autoread: false, autoviewstatus: false, autolikestatus: false, autoreact: false,
  autotyping: false, autorecording: false, autoonline: false, autooffline: false,
  autowelcome: false, autogoodbye: false, autokickghost: false, antistatus: false,
  antidelete: false, antiviewonce: false, antilink: false, antibot: false,
  antiword: false, antigroupstatus: false, antispam: false, antichannel: false,
  autoleave: false, autojoin: false, autobio: false, autoprefix: false,
  autodelivery: false, autoupload: false, autoclear: false, autosave: false,
  autopresence: false, autodownload: false
};

// ✅ Map auto flags -> real engine files, so .auto actually turns them ON
const SYNC_MAP = {
  antistatus: { file: "antistatus", key: "global", set: (v) => ({ enabled: v, autoView: true, saveStatus: true }) },
  antidelete: { file: "antidelete", key: "chat", set: (v) => ({ enabled: v }) },
  antiviewonce: { file: "antiviewonce", key: "chat", set: (v) => ({ enabled: v }) },
  antilink: { file: "antilink", key: "chat", set: (v) => ({ enabled: v, mode: "delete", allowlist: [] }) },
  antigroupstatus: { file: "antigroupstatus", key: "chat", set: (v) => ({ enabled: v, mode: v ? "delete" : "off" }) },
};

function getSettings(botId, chat) {
  const db = load(botId);
  // ✅ Merge: global defaults -> global -> chat (chat wins, missing keys fall back)
  return { ...DEFAULTS, ...(db["global"] || {}), ...(db[chat] || {}) };
}

function attachEngine(sock, config) {
  if (config) { sock.__autoConfig = config; const b = digits(config.botId || config.sessionNumber); if (b) sock.__autoBotId = b; }
  if (!sock || sock.__autoAttached) return;
  sock.__autoAttached = true;

  let lastReact = 0;

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      if (type !== 'notify' && type !== 'append') return;
      for (const m of messages) {
        try {
          if (m.key.fromMe) continue;
          const botId = getBotId(sock);
          if (!botId) continue;
          const from = m.key.remoteJid;
          if (!from) continue;
          const isStatus = from === "status@broadcast";
          const chat = isStatus ? "global" : from;
          const g = getSettings(botId, chat);

          // 1. AUTOREAD
          if (g.autoread && !isStatus) { try { await sock.readMessages([m.key]); } catch {} }
          // 2. AUTOVIEW STATUS
          if (g.autoviewstatus && isStatus) { try { await sock.readMessages([m.key]); } catch {} }
          // 3. AUTOLIKE STATUS
          if (g.autolikestatus && isStatus) {
            try { await sock.sendMessage(from, { react: { text: "❤️", key: m.key } }); } catch {}
          }
          // 4. AUTOREACT - with 2s cooldown so WhatsApp doesn't ban for spam
          if (g.autoreact && !isStatus && Date.now() - lastReact > 2000) {
            lastReact = Date.now();
            try { await sock.sendMessage(from, { react: { text: "🔥", key: m.key } }); } catch {}
          }
          // 5/6. AUTOTYPING / AUTORECORDING - real presence
          if ((g.autotyping || g.autorecording) && !isStatus) {
            try { await sock.sendPresenceUpdate(g.autorecording ? "recording" : "composing", from); } catch {}
          }
          // 7/8. AUTOONLINE / OFFLINE
          if (g.autoonline && !isStatus) {
            try { await sock.sendPresenceUpdate("available", from); } catch {}
          } else if (g.autooffline && !isStatus) {
            try { await sock.sendPresenceUpdate("unavailable", from); } catch {}
          }
        } catch {}
      }
    } catch {}
  });
  console.log(`✅ AUTO ENGINE ATTACHED for ${getBotId(sock)}`);
}

module.exports = {
  name: "auto",
  aliases: ["autocmd", "autosetting"],
  category: "owner",
  desc: "30 Auto features in 1 - .auto <feature> on/off",
  ownerOnly: true,
  attachEngine,
  onMessage: async (a, b) => { try { const sock = a?.sock || a; const cfg = a?.config || b?.config; if (sock) attachEngine(sock, cfg); } catch {} },

  async execute({ sock, m, from, args, isOwner, reply, number, config, prefix }) {
    if (!isOwner) return reply("⛔ Owner Only.");
    const pfx = prefix || ".";
    const botId = getBotId(sock, number || config?.botId);
    const db = load(botId);
    const isGroup = from.endsWith("@g.us");
    const chat = isGroup ? from : "global";
    if (!db[chat]) db[chat] = { ...DEFAULTS };
    if (!db["global"]) db["global"] = { ...DEFAULTS };

    const feature = (args[0] || "menu").toLowerCase();
    const val = (args[1] || "").toLowerCase();

    if (feature === "menu" || feature === "list" || feature === "status") {
      const s = getSettings(botId, chat);
      const on = (k) => s[k] ? "✅ ON" : "❌ OFF";
      return reply(`🤖 *AUTO - 30 FEATURES*\n\n*READ / STATUS (1-5)*\n1. autoread - ${on("autoread")}\n2. autoviewstatus - ${on("autoviewstatus")}\n3. autolikestatus - ${on("autolikestatus")}\n4. autoreact - ${on("autoreact")}\n5. antistatus - ${on("antistatus")}\n\n*PRESENCE (6-10)*\n6. autotyping - ${on("autotyping")}\n7. autorecording - ${on("autorecording")}\n8. autoonline - ${on("autoonline")}\n9. autooffline - ${on("autooffline")}\n10. autopresence - ${on("autopresence")}\n\n*GROUP AUTO (11-20)*\n11. autowelcome - ${on("autowelcome")}\n12. autogoodbye - ${on("autogoodbye")}\n13. autokickghost - ${on("autokickghost")}\n14. antispam - ${on("antispam")}\n15. antichannel - ${on("antichannel")}\n16. antigroupstatus - ${on("antigroupstatus")}\n17. antilink - ${on("antilink")}\n18. antibot - ${on("antibot")}\n19. antiword - ${on("antiword")}\n20. antidelete - ${on("antidelete")}\n\n*PROTECTION (21-25)*\n21. antiviewonce - ${on("antiviewonce")}\n22. autoleave - ${on("autoleave")}\n23. autojoin - ${on("autojoin")}\n24. autobio - ${on("autobio")}\n25. autoprefix - ${on("autoprefix")}\n\n*SYSTEM (26-30)*\n26. autodelivery - ${on("autodelivery")}\n27. autoupload - ${on("autoupload")}\n28. autoclear - ${on("autoclear")}\n29. autosave - ${on("autosave")}\n30. autodownload - ${on("autodownload")}\n\nUsage: ${pfx}auto <feature> on/off\nScope: ${isGroup ? "This Group" : "Global"}\n⚡ PRIME MD`);
    }

    if (!Object.keys(DEFAULTS).includes(feature)) {
      return reply(`❌ Unknown auto: ${feature}\nType ${pfx}auto menu`);
    }
    if (!["on", "off", "enable", "disable"].includes(val)) {
      return reply(`Usage: ${pfx}auto ${feature} on/off\nCurrent: ${getSettings(botId, chat)[feature] ? "✅ ON" : "❌ OFF"}`);
    }
    const enable = val === "on" || val === "enable";

    // ✅ FIX: Only save to current scope - NOT both. Group toggle != global toggle
    db[chat][feature] = enable;
    save(botId, db);
    if (config) config[feature] = enable;

    // ✅ SYNC to real engine so .auto antilink on actually works
    const sync = SYNC_MAP[feature];
    if (sync) {
      const target = sync.file;
      const data = loadJson(target, botId);
      const key = sync.key === "global" ? "global" : chat;
      // Preserve existing allowlist/mode if turning off/on
      const prev = data[key] || {};
      data[key] = { ...prev, ...sync.set(enable) };
      // For antilink, keep allowlist
      if (feature === "antilink" && prev.allowlist) data[key].allowlist = prev.allowlist;
      if (feature === "antilink" && prev.mode && enable) data[key].mode = prev.mode;
      saveJson(target, botId, data);
    }

    const descs = {
      autoread: "Bot will blue-tick all messages",
      autoviewstatus: "Bot will auto-view all statuses",
      autolikestatus: "Bot will ❤️ all statuses",
      autoreact: "Bot will 🔥 react to group messages (2s cooldown)",
      autotyping: "Bot will show typing...",
      autorecording: "Bot will show recording...",
      autoonline: "Bot will stay online",
      autooffline: "Bot will show offline",
      autowelcome: "Auto welcome - also use .welcome on",
      autogoodbye: "Auto goodbye - also use .goodbye on",
      autokickghost: "Auto kick ghosts",
      antistatus: "Save status - synced to .antistatus",
      antidelete: "Show deleted - synced to .antidelete",
      antiviewonce: "Resend viewonce - synced to .antiviewonce",
      antilink: "Block links - synced to .antilink",
      antibot: "Block bots - use .antibot on",
      antiword: "Block bad words - use .antiword on",
      antigroupstatus: "Block group status - synced to .antigroupstatus",
      antispam: "Anti spam protection ON",
      antichannel: "Anti channel messages ON",
      autoleave: "Bot auto-leaves when kicked from admin",
      autojoin: "Bot auto-joins via link",
      autobio: "Auto bio update",
      autoprefix: "Auto prefix detection",
      autodelivery: "Auto delivery receipts",
      autoupload: "Auto upload media",
      autoclear: "Auto clear tmp files",
      autosave: "Auto save contacts",
      autodownload: "Auto download media",
      autopresence: "Auto presence update"
    };
    return reply(`${enable ? "✅" : "❌"} *${feature.toUpperCase()} ${enable ? "ON" : "OFF"}*\nScope: ${isGroup ? "This Group" : "Global"}\n\n${descs[feature] || ""}\n\n⚡ PRIME MD`);
  }
};
