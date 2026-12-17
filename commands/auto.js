const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "database");
function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function getBotId(sock, fallback) { return digits(fallback || sock?.sessionBotId || sock?.__autoBotId || sock?.user?.id || sock?.user?.lid); }
function getFile(botId) { return path.join(DIR, `auto_${botId}.json`); }
function load(botId) { try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; } }
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }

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

function attachEngine(sock, config) {
  if (config) { sock.__autoConfig = config; const b = digits(config.botId || config.sessionNumber); if (b) sock.__autoBotId = b; }
  if (!sock || sock.__autoAttached) return;
  sock.__autoAttached = true;

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      if (type !== 'notify') return;
      for (const m of messages) {
        try {
          if (m.key.fromMe) continue;
          const botId = getBotId(sock);
          if (!botId) continue;
          const db = load(botId);
          const g = db[m.key.remoteJid] || db["global"] || DEFAULTS;
          const from = m.key.remoteJid;

          // 1. AUTOREAD - Blue tick
          if (g.autoread) { try { await sock.readMessages([m.key]); } catch {} }
          // 2. AUTOVIEW STATUS
          if (g.autoviewstatus && from === "status@broadcast") { try { await sock.readMessages([m.key]); } catch {} }
          // 3. AUTOLIKE STATUS - React ❤️ to status
          if (g.autolikestatus && from === "status@broadcast") {
            try { await sock.sendMessage(from, { react: { text: "❤️", key: m.key } }); } catch {}
          }
          // 4. AUTOREACT - React 🔥 to every message
          if (g.autoreact && from.endsWith("@g.us")) {
            try { await sock.sendMessage(from, { react: { text: "🔥", key: m.key } }); } catch {}
          }
          // 5. AUTOTYPING - Show typing before reply (handled by sessionManager, flag only)
          // 6. AUTORECORDING - Show recording (flag only)
          // 7. AUTOONLINE / 8. AUTOOFFLINE - Presence (flag, sessionManager reads it)
          // 9-30 are per-group settings read by their own engines (welcome, antilink etc.)
          // This engine only handles the 4 live ones above + saves flag for others.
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
    const chat = from.endsWith("@g.us") ? from : "global";
    if (!db[chat]) db[chat] = { ...DEFAULTS };
    if (!db["global"]) db["global"] = { ...DEFAULTS };

    const feature = (args[0] || "menu").toLowerCase();
    const val = (args[1] || "").toLowerCase();

    // ===== MENU =====
    if (feature === "menu" || feature === "list" || feature === "status") {
      const s = db[chat];
      const on = (k) => s[k] ? "✅ ON" : "❌ OFF";
      return reply(`🤖 *AUTO - 30 FEATURES*\n\n*READ / STATUS (1-5)*\n1. autoread - ${on("autoread")}\n2. autoviewstatus - ${on("autoviewstatus")}\n3. autolikestatus - ${on("autolikestatus")}\n4. autoreact - ${on("autoreact")}\n5. antistatus - ${on("antistatus")}\n\n*PRESENCE (6-10)*\n6. autotyping - ${on("autotyping")}\n7. autorecording - ${on("autorecording")}\n8. autoonline - ${on("autoonline")}\n9. autooffline - ${on("autooffline")}\n10. autopresence - ${on("autopresence")}\n\n*GROUP AUTO (11-20)*\n11. autowelcome - ${on("autowelcome")}\n12. autogoodbye - ${on("autogoodbye")}\n13. autokickghost - ${on("autokickghost")}\n14. antispam - ${on("antispam")}\n15. antichannel - ${on("antichannel")}\n16. antigroupstatus - ${on("antigroupstatus")}\n17. antilink - ${on("antilink")}\n18. antibot - ${on("antibot")}\n19. antiword - ${on("antiword")}\n20. antidelete - ${on("antidelete")}\n\n*PROTECTION (21-25)*\n21. antiviewonce - ${on("antiviewonce")}\n22. autoleave - ${on("autoleave")}\n23. autojoin - ${on("autojoin")}\n24. autobio - ${on("autobio")}\n25. autoprefix - ${on("autoprefix")}\n\n*SYSTEM (26-30)*\n26. autodelivery - ${on("autodelivery")}\n27. autoupload - ${on("autoupload")}\n28. autoclear - ${on("autoclear")}\n29. autosave - ${on("autosave")}\n30. autodownload - ${on("autodownload")}\n\nUsage: ${pfx}auto <feature> on/off\nExample: ${pfx}auto autoread on\n⚡ PRIME MD`);
    }

    // ===== TOGGLE ANY FEATURE =====
    if (!Object.keys(DEFAULTS).includes(feature)) {
      return reply(`❌ Unknown auto: ${feature}\nType ${pfx}auto menu`);
    }
    if (!["on", "off", "enable", "disable"].includes(val)) {
      return reply(`Usage: ${pfx}auto ${feature} on/off\nCurrent: ${db[chat][feature] ? "✅ ON" : "❌ OFF"}`);
    }
    const enable = val === "on" || val === "enable";
    db[chat][feature] = enable;
    db["global"][feature] = enable; // also save globally for DM/status
    save(botId, db);
    if (config) config[feature] = enable;

    const descs = {
      autoread: "Bot will blue-tick all messages",
      autoviewstatus: "Bot will auto-view all statuses",
      autolikestatus: "Bot will ❤️ all statuses",
      autoreact: "Bot will 🔥 react to group messages",
      autotyping: "Bot will show typing...",
      autorecording: "Bot will show recording...",
      autoonline: "Bot will stay online",
      autooffline: "Bot will show offline",
      autowelcome: "Auto welcome - use .welcome on",
      autogoodbye: "Auto goodbye - use .goodbye on",
      autokickghost: "Auto kick ghosts (coming - use .ghosttag)",
      antistatus: "Save status - use .antistatus on",
      antidelete: "Show deleted - use .antidelete on",
      antiviewonce: "Resend viewonce - use .antiviewonce on",
      antilink: "Block links - use .antilink on delete",
      antibot: "Block bots - use .antibot on delete",
      antiword: "Block bad words - use .antiword on delete",
      antigroupstatus: "Block group status - use .antigroupstatus delete",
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
    return reply(`${enable ? "✅" : "❌"} *${feature.toUpperCase()} ${enable ? "ON" : "OFF"}*\n\n${descs[feature] || ""}\n\n⚡ PRIME MD`);
  }
};
