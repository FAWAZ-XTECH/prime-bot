const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "database");

function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function getBotId(sock, fallback) {
  return digits(fallback || sock?.sessionBotId || sock?.__welcomeBotId || sock?.user?.id || sock?.user?.lid);
}
function getFile(botId) { return path.join(DIR, `welcome_${botId}.json`); }
function load(botId) {
  try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; }
}
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }

const DEFAULT_WELCOME = `╭─❏ 「 WELCOME 🎉 」
│
│ 👋 Hey @user !
│ Welcome to *@group* ❤️
│
│ ━━━━━━━━━━━━━━━
│ 👥 You are member #@members
│ 📜 Please read group rules
│ 🤝 Respect everyone
│ 🚫 No spam / No links
│ 😊 Enjoy your stay!
│ ━━━━━━━━━━━━━━━
│
│ Type *.menu* to see commands
│ Type *.help* for help
│
╰───────────────
> © Powered By PRIME MD ⚡`;

const DEFAULT_GOODBYE = `╭─❏ 「 GOODBYE 😢 」
│
│ 👋 @user left *@group*
│
│ 👥 We now have @members members
│ 💔 We'll miss you!
│ 🔙 You are always welcome back
│
╰───────────────
> © Powered By PRIME MD ⚡`;

function formatMsg(template, userJid, groupName, memberCount) {
  const num = userJid.split("@")[0].split(":")[0];
  return template
    .replace(/@user/g, `@${num}`)
    .replace(/@group/g, groupName)
    .replace(/@members/g, String(memberCount))
    .replace(/@name/g, `@${num}`);
}

function attachEngine(sock, config) {
  if (config) {
    sock.__welcomeConfig = config;
    const b = digits(config.botId || config.sessionNumber);
    if (b) sock.__welcomeBotId = b;
  }
  if (!sock || sock.__welcomeAttached) return;
  sock.__welcomeAttached = true;

  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    try {
      const botId = getBotId(sock);
      if (!botId) return;
      const db = load(botId);
      const setting = db[id];
      if (!setting) return;

      let meta;
      try { meta = await sock.groupMetadata(id); } catch { meta = null; }
      const groupName = meta?.subject || "Group";
      const memberCount = meta?.participants?.length || 0;

      // ===== WELCOME - AUTO SEND WHEN NEW MEMBER JOINS =====
      if (action === "add" && setting.welcomeEnabled) {
        for (const user of participants) {
          if (user === sock.user.id) continue;
          const msg = formatMsg(setting.welcomeMsg || DEFAULT_WELCOME, user, groupName, memberCount);
          try {
            const pp = await sock.profilePictureUrl(user, "image");
            await sock.sendMessage(id, { image: { url: pp }, caption: msg, mentions: [user] });
          } catch {
            await sock.sendMessage(id, { text: msg, mentions: [user] });
          }
        }
      }

      // ===== GOODBYE - AUTO SEND WHEN MEMBER LEAVES =====
      if ((action === "remove" || action === "leave") && setting.goodbyeEnabled) {
        for (const user of participants) {
          if (user === sock.user.id) continue;
          const msg = formatMsg(setting.goodbyeMsg || DEFAULT_GOODBYE, user, groupName, memberCount);
          await sock.sendMessage(id, { text: msg, mentions: [user] });
        }
      }
    } catch (e) { console.log("[WELCOME ERROR]", e.message); }
  });
  console.log(`✅ WELCOME ENGINE ATTACHED for ${getBotId(sock)}`);
}

module.exports = {
  name: "welcome",
  aliases: ["wel", "goodbye", "bye", "welcomeset"],
  desc: "Welcome + Goodbye - Auto send when member joins/leaves",
  category: "Group",
  ownerOnly: false,
  attachEngine,
  onMessage: async (a, b) => { try { const sock = a?.sock || a; const cfg = a?.config || b?.config; if (sock) attachEngine(sock, cfg); } catch {} },

  execute: async (a, b, c) => {
    let sock, m, args, from, sender, isOwner, config, reply, number;
    if (a && a.sock) { ({ sock, m, args = [], from, sender, isOwner, config, reply, number } = a); }
    else { sock = a; m = b; const ctx = c || {}; args = ctx.args || []; from = ctx.from || m?.chat || m?.from; sender = ctx.sender || m?.sender; isOwner = ctx.isOwner || m?.isOwner; config = ctx.config; reply = ctx.reply || m?.reply; number = ctx.number; }
    if (!reply) reply = async (txt) => await sock.sendMessage(from, { text: txt }, { quoted: m });
    if (!config) config = { mainOwner: [] };
    attachEngine(sock, config);
    const chat = from;
    if (!chat || !chat.endsWith("@g.us")) return reply("❌ This command works inside groups only.");

    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(chat);
      const user = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      if (user?.admin === "admin" || user?.admin === "superadmin") isAdmin = true;
    } catch {}
    if (!isAdmin) return reply("⛔ Only group admins can configure welcome.");

    const botId = getBotId(sock, number || config?.botId || config?.sessionNumber);
    const db = load(botId);
    if (!db[chat]) db[chat] = { welcomeEnabled: false, welcomeMsg: DEFAULT_WELCOME, goodbyeEnabled: false, goodbyeMsg: DEFAULT_GOODBYE };

    const sub = (args[0] || "status").toLowerCase();
    const target = (args[1] || "welcome").toLowerCase();
    const body = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").toLowerCase();
    const isGoodbyeCmd = body.includes("goodbye") || body.includes("bye");

    if (sub === "on" || sub === "off" || sub === "enable" || sub === "disable") {
      const enable = sub === "on" || sub === "enable";
      const isGoodbye = target === "goodbye" || target === "bye" || (isGoodbyeCmd && target === "welcome" && args.length === 1);
      if (isGoodbye) {
        db[chat].goodbyeEnabled = enable; save(botId, db);
        return reply(enable ? "✅ *GOODBYE ON*\nBot will say bye when someone leaves." : "❌ *GOODBYE OFF*");
      } else {
        db[chat].welcomeEnabled = enable; save(botId, db);
        return reply(enable ? "✅ *WELCOME ON*\nBot will auto-send welcome when new member joins." : "❌ *WELCOME OFF*");
      }
    }

    if (sub === "set") {
      let msgText = "";
      let isGoodbye = false;
      if (target === "goodbye" || target === "bye") {
        isGoodbye = true;
        msgText = args.slice(2).join(" ");
      } else {
        msgText = args.slice(1).join(" ");
        if (isGoodbyeCmd) isGoodbye = true;
      }
      if (!msgText) return reply("❌ Usage:\n.welcome set Hello @user welcome to @group\n.welcome goodbye set Bye @user\n\nPlaceholders:\n@user = tag user\n@group = group name\n@members = member count");
      if (isGoodbye) {
        db[chat].goodbyeMsg = msgText; save(botId, db);
        return reply(`✅ Goodbye message set:\n\n${msgText}`);
      } else {
        db[chat].welcomeMsg = msgText; save(botId, db);
        return reply(`✅ Welcome message set:\n\n${msgText}`);
      }
    }

    const s = db[chat];
    return reply(`👋 *WELCOME SETTINGS*\n\nWelcome: ${s.welcomeEnabled ? "✅ ON" : "❌ OFF"}\nMsg: ${s.welcomeMsg}\n\nGoodbye: ${s.goodbyeEnabled ? "✅ ON" : "❌ OFF"}\nMsg: ${s.goodbyeMsg}\n\nUsage:\n.welcome on / off\n.goodbye on / off\n.welcome set <msg>\n.welcome goodbye set <msg>`);
  }
};
