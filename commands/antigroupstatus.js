const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "database");

function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function clean(v) { return String(v || "").split(":")[0].split("@")[0]; }
function toJid(v) {
  const c = clean(v);
  if (!c) return null;
  if (String(v).includes("@lid")) return c + "@lid";
  return c + "@s.whatsapp.net";
}
function getFile(botId) { return path.join(DIR, `antigroupstatus_${digits(botId)}.json`); }
function load(botId) {
  try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; }
}
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }

function fmt(msg) {
  return `╭─❏ 「 ANTIGROUPSTATUS」\n│ ${msg}\n╰───────────────\n> © Powered By Faceless is tech prime MD`;
}

const validModes = ["off", "warn", "kick", "delete"];

function resolveBotId(sock, extra = {}) {
  return digits(sock?.sessionBotId) || digits(extra.botId) || digits(extra.number) || digits(extra.config?.botId) || digits(sock?.user?.id) || digits(sock?.user?.lid);
}

async function getParticipants(sock, group) {
  try {
    const meta = await sock.groupMetadata(group);
    return meta.participants || [];
  } catch { return []; }
}

async function isGroupAdmin(sock, group, senderJid, participants) {
  const list = participants || await getParticipants(sock, group);
  const num = clean(senderJid);
  const p = list.find(x => clean(x.id) === num || clean(x.lid) === num || clean(x.phoneNumber) === num);
  return !!(p && (p.admin === "admin" || p.admin === "superadmin"));
}

// ===== REAL GROUP STATUS DETECTION =====
function isGroupStatus(m) {
  try {
    const msg = m.message || {};
    if (!msg) return false;

    // 1. Direct status mention message - THE main one
    if (msg.statusMentionMessage) return true;
    if (msg.ephemeralMessage?.message?.statusMentionMessage) return true;
    if (msg.viewOnceMessage?.message?.statusMentionMessage) return true;
    if (msg.viewOnceMessageV2?.message?.statusMentionMessage) return true;

    // 2. contextInfo.statusMention in ANY type
    const types = ["conversation", "extendedTextMessage", "imageMessage", "videoMessage", "audioMessage", "documentMessage", "stickerMessage", "contactMessage"];
    for (const t of types) {
      const ctx = msg[t]?.contextInfo || msg.ephemeralMessage?.message?.[t]?.contextInfo;
      if (ctx?.statusMention) return true;
      // Group status shares often have this
      if (ctx?.quotedMessage?.statusMentionMessage) return true;
    }

    // 3. Status forwarded to group - forwarded + status@broadcast in quoted
    const ctx = msg.extendedTextMessage?.contextInfo || msg.imageMessage?.contextInfo || msg.videoMessage?.contextInfo || {};
    if (ctx?.quotedMessage?.statusMentionMessage) return true;

    // 4. Old status@broadcast (only if inside group, shouldn't happen but keep)
    if (m.key?.remoteJid === "status@broadcast") return true;

    return false;
  } catch { return false; }
}

module.exports = {
  name: "antigroupstatus",
  aliases: ["antigcstatus", "ags", "nogroupstatus", "blockgcstatus"],
  category: "group",
  description: "Protect groups against unwanted Group Status updates.",

  onMessage: async ({ sock, m, from, sender, senderJid, number, botId, config }) => {
    try {
      if (!from?.endsWith("@g.us")) return;
      if (m.key.fromMe) return;

      const myBotId = resolveBotId(sock, { botId, number, config });
      if (!myBotId) return;
      const db = load(myBotId);
      const setting = db[from];
      if (!setting?.enabled || setting.mode === "off") return;

      const mode = setting.mode || "delete";
      if (!isGroupStatus(m)) return;

      const senderRaw = senderJid || sender || m.key.participant;
      const senderJidFixed = toJid(senderRaw);
      const senderNum = clean(senderRaw);

      const participants = await getParticipants(sock, from);

      // Don't punish admins / owner
      if (await isGroupAdmin(sock, from, senderRaw, participants)) return;

      // Bot MUST be admin to delete/kick
      const botNum = clean(sock.user?.id);
      const botLid = clean(sock.user?.lid);
      const me = participants.find(p => clean(p.id) === botNum || clean(p.lid) === botLid || clean(p.id) === botLid);
      const botIsAdmin = me?.admin === "admin" || me?.admin === "superadmin";
      if (!botIsAdmin) return; // can't delete without admin, silently skip

      const del = async () => { try { await sock.sendMessage(from, { delete: m.key }); } catch {} };

      if (mode === "delete") { await del(); return; }

      if (mode === "warn") {
        await del();
        db[from].warns = db[from].warns || {};
        db[from].warns[senderNum] = (db[from].warns[senderNum] || 0) + 1;
        save(myBotId, db);
        if (db[from].warns[senderNum] >= 3) {
          try { await sock.groupParticipantsUpdate(from, [senderJidFixed], "remove"); } catch {}
          await sock.sendMessage(from, { text: fmt(`@${senderNum} kicked after 3 Group Status warnings 🚫`), mentions: [senderJidFixed] });
          delete db[from].warns[senderNum]; save(myBotId, db);
        } else {
          await sock.sendMessage(from, { text: fmt(`⚠️ @${senderNum} - Group Status NOT allowed!\n│ Warning ${db[from].warns[senderNum]}/3\n│ Next: Kick`), mentions: [senderJidFixed] });
        }
        return;
      }

      if (mode === "kick") {
        await del();
        try { await sock.groupParticipantsUpdate(from, [senderJidFixed], "remove"); } catch {}
        await sock.sendMessage(from, { text: fmt(`🚫 @${senderNum} kicked for posting Group Status`), mentions: [senderJidFixed] });
        return;
      }
    } catch (e) { console.error("[AGS onMessage]", e.message); }
  },

  execute: async ({ sock, m, from, sender, senderJid, args, number, botId, isOwner, isSessionOwner, config, reply, prefix }) => {
    try {
      const chat = from || m?.key?.remoteJid;
      const pfx = prefix || ".";
      if (!chat?.endsWith("@g.us")) return reply(fmt("This command is for groups only."));
      const myBotId = resolveBotId(sock, { botId, number, config });
      if (!myBotId) return reply(fmt("Bot identity unavailable."));
      const owner = !!(isOwner || isSessionOwner);
      if (!owner && !(await isGroupAdmin(sock, chat, senderJid || sender))) {
        return reply(fmt("Only group admins or the bot owner can use this command."));
      }
      const db = load(myBotId);
      const current = db[chat]?.mode || "off";
      const val = String(args?.[0] || "").toLowerCase();
      const normalised =
        ["on", "enable", "enabled", "activate", "true", "1", "yes"].includes(val) ? "delete"
        : ["disable", "disabled", "deactivate", "false", "0", "no", "stop"].includes(val) ? "off"
        : val;
      if (!normalised) {
        const modeLabel = { warn: "WARN ⚠️", kick: "KICK 🚫", delete: "DELETE 🗑️", off: "OFF ❌" }[current] || "OFF ❌";
        return reply(fmt(`Status: *${modeLabel}*\n\n│ Usage:\n│ *${pfx}antigroupstatus on*\n│ *${pfx}antigroupstatus delete*\n│ *${pfx}antigroupstatus warn*\n│ *${pfx}antigroupstatus kick*\n│ *${pfx}antigroupstatus off*`));
      }
      if (normalised === "status") return reply(fmt(`Current mode: *${current.toUpperCase()}*`));
      if (!validModes.includes(normalised)) return reply(fmt(`Invalid option: *${val}*\n│ Use: on, delete, warn, kick, or off.`));
      if (current === normalised) return reply(fmt(`AntiGroupStatus is already *${normalised.toUpperCase()}*.`));
      db[chat] = { ...(db[chat] || {}), mode: normalised, enabled: normalised !== "off" };
      save(myBotId, db);
      const descriptions = {
        off: "AntiGroupStatus DISABLED ❌\n│ Group protection is off.",
        delete: "AntiGroupStatus DELETE 🗑️\n│ Delete-only mode selected.",
        warn: "AntiGroupStatus WARN ⚠️\n│ Warning mode selected.",
        kick: "AntiGroupStatus KICK 🚫\n│ Kick mode selected."
      };
      return reply(fmt(descriptions[normalised]));
    } catch (error) {
      console.error("[AGS COMMAND]", error);
      return reply(fmt("Command failed. Check the bot logs."));
    }
  }
};
