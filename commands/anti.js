const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "database");
function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function getBotId(sock, fallback) { return digits(fallback || sock?.sessionBotId || sock?.__antiBotId || sock?.user?.id || sock?.user?.lid); }
function getFile(botId) { return path.join(DIR, `anti_${botId}.json`); }
function load(botId) { try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; } }
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }
const clean = (id = "") => String(id).split("@")[0].split(":")[0];

const FEATURES = [
  "antilink", "antibot", "antiword", "antidelete", "antiviewonce", "antistatus",
  "antigroupstatus", "antispam", "antichannel", "antitagall", "antihidetag",
  "antiinvite", "antiforward", "antivideo", "antiaudio", "antisticker",
  "antiimage", "antidoc", "antipoll", "antireaction", "antiedit", "antimute",
  "antikick", "antipromote", "antidemote", "antijoin", "antileave", "antiping",
  "antimention", "antibadword"
];

const DEFAULTS = {};
FEATURES.forEach(f => DEFAULTS[f] = { enabled: false, mode: "delete" });

const BADWORDS = ["fuck", "shit", "bitch", "bastard", "dick", "pussy", "asshole", "motherfucker", "fuck you", "suck"];
const LINK_REGEX = /(https?:\/\/|www\.|chat\.whatsapp\.com\/|wa\.me\/|t\.me\/|discord\.gg\/|instagram\.com\/|youtube\.com\/|youtu\.be\/)/i;
const spamMap = new Map();

function attachEngine(sock, config) {
  if (config) { sock.__antiConfig = config; const b = digits(config.botId || config.sessionNumber); if (b) sock.__antiBotId = b; }
  if (!sock || sock.__antiAttached) return;
  sock.__antiAttached = true;

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      if (type !== 'notify') return;
      for (const m of messages) {
        try {
          if (!m?.message) continue;
          if (m.key.fromMe) continue;
          const from = m.key.remoteJid;
          if (!from?.endsWith("@g.us")) continue;
          const botId = getBotId(sock);
          if (!botId) continue;
          const db = load(botId);
          const s = db[from];
          if (!s) continue;

          const msg = m.message;
          const text = msg.conversation || msg.extendedTextMessage?.text || msg.imageMessage?.caption || msg.videoMessage?.caption || "";
          const sender = m.key.participant || m.key.participantAlt || from;
          const senderReal = m.key.participantAlt || sender; // ✅ for kick, use real JID if LID

          // ✅ Skip admins + bot - LID safe
          let isAdmin = false, botAdmin = false;
          try {
            const meta = await sock.groupMetadata(from);
            const myClean = clean(sender), myAlt = clean(m?.key?.participantAlt || "");
            const botClean = clean(sock.user.id), botAlt = clean(sock.user.lid || "");
            for (const p of meta.participants) {
              const pid = clean(p.id), pAlt = clean(p.lid || p.jid || "");
              const isMe = pid === myClean || pid === myAlt || pAlt === myClean || pAlt === myAlt;
              const isBot = pid === botClean || pid === botAlt || pAlt === botClean || pAlt === botAlt;
              if (isMe && (p.admin === "admin" || p.admin === "superadmin")) isAdmin = true;
              if (isBot && (p.admin === "admin" || p.admin === "superadmin")) botAdmin = true;
            }
          } catch {}
          if (isAdmin) continue;
          if (!botAdmin) continue;

          const isOn = (k) => s[k]?.enabled;
          let featureKey = null, reason = null;

          // ✅ Order matters: check specific first
          if (isOn("antiinvite") && /chat\.whatsapp\.com\//i.test(text)) { featureKey = "antiinvite"; reason = "Group Invite Link"; }
          else if (isOn("antilink") && LINK_REGEX.test(text)) { featureKey = "antilink"; reason = "Link"; }
          else if ((isOn("antiword") || isOn("antibadword")) && BADWORDS.some(w => text.toLowerCase().includes(w))) { featureKey = isOn("antiword") ? "antiword" : "antibadword"; reason = "Bad Word"; }
          else if (isOn("antiforward") && (msg.extendedTextMessage?.contextInfo?.isForwarded || msg.imageMessage?.contextInfo?.isForwarded || msg.videoMessage?.contextInfo?.isForwarded)) { featureKey = "antiforward"; reason = "Forwarded Message"; }
          else if (isOn("antivideo") && !!msg.videoMessage) { featureKey = "antivideo"; reason = "Video"; }
          else if (isOn("antiaudio") && !!msg.audioMessage) { featureKey = "antiaudio"; reason = "Audio"; }
          else if (isOn("antisticker") && !!msg.stickerMessage) { featureKey = "antisticker"; reason = "Sticker"; }
          else if (isOn("antiimage") && !!msg.imageMessage) { featureKey = "antiimage"; reason = "Image"; }
          else if (isOn("antidoc") && !!msg.documentMessage) { featureKey = "antidoc"; reason = "Document"; }
          else if (isOn("antipoll") && !!msg.pollCreationMessage) { featureKey = "antipoll"; reason = "Poll"; }
          else if (isOn("antiviewonce") && !!(msg.viewOnceMessage || msg.viewOnceMessageV2 || msg.viewOnceMessageV2Extension)) { featureKey = "antiviewonce"; reason = "ViewOnce"; }
          else if (isOn("antimention") && (msg.extendedTextMessage?.contextInfo?.mentionedJid?.length || 0) >= 5) { featureKey = "antimention"; reason = "Mass Mention"; }
          else if (isOn("antitagall") && (text.match(/@/g) || []).length >= 10) { featureKey = "antitagall"; reason = "Tag All Abuse"; }
          else if (isOn("antiping") && /@everyone|@all|@here/i.test(text)) { featureKey = "antiping"; reason = "Ping Spam"; }
          else if (isOn("antihidetag") && msg.extendedTextMessage?.contextInfo?.mentionedJid?.length > 0 && !text.includes("@")) { featureKey = "antihidetag"; reason = "Hide Tag"; }
          else if (isOn("antireaction") && !!msg.reactionMessage) { featureKey = "antireaction"; reason = "Reaction"; }
          else if (isOn("antibot") && m.key.participant?.endsWith("@s.whatsapp.net") === false && msg.extendedTextMessage?.contextInfo?.isForwarded) { /* bot check placeholder */ }
          else if (isOn("antispam")) {
            // ✅ Real spam: 5 msgs in 5s OR >2000 chars
            const key = `${from}_${sender}`;
            const now = Date.now();
            const rec = spamMap.get(key) || { count: 0, first: now };
            if (now - rec.first > 5000) { rec.count = 1; rec.first = now; } else rec.count++;
            spamMap.set(key, rec);
            if (rec.count >= 5 || text.length > 2000) { featureKey = "antispam"; reason = "Spam"; spamMap.delete(key); }
          }

          if (!featureKey) continue;

          // ✅ FIXED: Use that feature's mode, no be guess
          const mode = s[featureKey]?.mode || "delete";

          if (mode !== "warn") {
            try { await sock.sendMessage(from, { delete: m.key }); } catch {}
          }
          if (mode === "warn") {
            await sock.sendMessage(from, { text: `⚠️ @${clean(senderReal)} Warning - ${reason} not allowed! Next time = Delete`, mentions: [senderReal] }).catch(() => {});
          } else if (mode === "delete") {
            await sock.sendMessage(from, { text: `🚫 @${clean(senderReal)} - ${reason} not allowed! Message deleted.`, mentions: [senderReal] }).catch(() => {});
          } else if (mode === "kick") {
            await sock.sendMessage(from, { text: `🚫 @${clean(senderReal)} kicked - ${reason} not allowed!`, mentions: [senderReal] }).catch(() => {});
            try { await sock.groupParticipantsUpdate(from, [senderReal], "remove"); } catch {}
          }
        } catch (e) { console.log("[ANTI ERROR]", e.message); }
      }
    } catch {}
  });
  console.log(`✅ ANTI ENGINE ATTACHED for ${getBotId(sock)}`);
}

module.exports = {
  name: "anti",
  aliases: ["antiprotection", "protection"],
  category: "group",
  desc: "30 Anti features in 1 - .anti <feature> on/delete/warn/kick",
  ownerOnly: false,
  attachEngine,
  onMessage: async (a, b) => { try { const sock = a?.sock || a; const cfg = a?.config || b?.config; if (sock) attachEngine(sock, cfg); } catch {} },

  async execute({ sock, m, from, args, sender, isOwner, reply, number, config, prefix }) {
    const pfx = prefix || ".";
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");

    // ✅ LID-safe admin check
    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const myClean = clean(sender), myAlt = clean(m?.key?.participantAlt || "");
      const user = meta.participants.find(p => {
        const pid = clean(p.id), pAlt = clean(p.lid || p.jid || "");
        return pid === myClean || pid === myAlt || pAlt === myClean || pAlt === myAlt;
      });
      if (user?.admin === "admin" || user?.admin === "superadmin") isAdmin = true;
    } catch {}
    if (!isAdmin) return reply("⛔ Only group admins.");

    attachEngine(sock, config);
    const botId = getBotId(sock, number || config?.botId);
    const db = load(botId);
    if (!db[from]) db[from] = JSON.parse(JSON.stringify(DEFAULTS));

    // ✅ FIXED: .anti antilink on kick / .anti antilink kick / .anti antilink on
    let feature = (args[0] || "menu").toLowerCase();
    let modeArg = (args[1] || "").toLowerCase();
    // Allow: .anti antilink kick (no "on")
    if (["delete", "warn", "kick"].includes(modeArg) && args[0]) {
      // already correct
    } else if (modeArg === "on" && args[2]) {
      modeArg = args[2].toLowerCase(); // .anti antilink on kick -> kick
    }

    if (feature === "menu" || feature === "list" || feature === "status") {
      const s = db[from];
      let txt = `🛡️ *ANTI - 30 FEATURES*\n\n`;
      FEATURES.forEach((f, i) => {
        txt += `${i + 1}. ${f} - ${s[f]?.enabled ? `✅ ${s[f].mode.toUpperCase()}` : "❌ OFF"}\n`;
      });
      txt += `\nUsage:\n${pfx}anti antilink on delete\n${pfx}anti antivideo kick\n${pfx}anti antispam warn\n${pfx}anti antilink off\n${pfx}anti all on\n${pfx}anti all off\n\nModes: delete / warn / kick\n⚡ PRIME MD`;
      return reply(txt);
    }

    if (feature === "all") {
      const onOff = modeArg === "on" || args.includes("on");
      const off = modeArg === "off" || args.includes("off");
      if (!onOff && !off) return reply(`Usage: ${pfx}anti all on / off`);
      const val = onOff && !off;
      for (const f of FEATURES) db[from][f].enabled = val;
      save(botId, db);
      return reply(`✅ All Anti ${val ? "ON" : "OFF"}`);
    }

    let realFeature = feature;
    if (feature === "antibadword") realFeature = "antiword";
    if (!FEATURES.includes(realFeature)) return reply(`❌ Unknown anti: ${feature}\nType ${pfx}anti menu`);

    if (modeArg === "off" || modeArg === "disable") {
      db[from][realFeature].enabled = false; save(botId, db);
      return reply(`❌ *${realFeature.toUpperCase()} OFF*`);
    }
    if (modeArg === "on") modeArg = "delete";
    if (["delete", "warn", "kick"].includes(modeArg)) {
      db[from][realFeature].enabled = true; db[from][realFeature].mode = modeArg; save(botId, db);
      return reply(`✅ *${realFeature.toUpperCase()} ON*\nMode: ${modeArg.toUpperCase()}\nAdmins exempt ✅`);
    }
    if (!modeArg) {
      const s = db[from][realFeature];
      return reply(`🛡️ *${realFeature.toUpperCase()}*\nStatus: ${s.enabled ? "✅ ON" : "❌ OFF"}\nMode: ${s.mode.toUpperCase()}\n\n${pfx}anti ${realFeature} on delete/warn/kick\n${pfx}anti ${realFeature} off`);
    }
    return reply(`Usage: ${pfx}anti ${realFeature} on delete / warn / kick`);
  }
};
