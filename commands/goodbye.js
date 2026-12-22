
// Commands/goodbye.js
// PRIME MD - Auto Goodbye System
// Developer: PARAMETER

const axios = require("axios");
const fs = require("fs");
const path = require("path");

const DB = path.join(process.cwd(), "database", "goodbye.json");
const GOODBYE_IMAGE = "https://files.catbox.moe/qmokfx.jpeg";

const attachedSockets = new WeakSet();

function digits(v) {
  return String(v || "").split(":")[0].replace(/\D/g, "");
}

function loadDB() {
  try {
    if (fs.existsSync(DB)) {
      return JSON.parse(fs.readFileSync(DB, "utf8"));
    }
  } catch (e) {
    console.log("[GOODBYE DB ERROR]", e.message);
  }
  return {};
}

function saveDB(data) {
  fs.mkdirSync(path.dirname(DB), { recursive: true });
  fs.writeFileSync(DB, JSON.stringify(data, null, 2));
}

function isOn(chat) {
  return loadDB()[chat] === true;
}

function getParticipantJid(participant) {
  if (typeof participant === "string") return participant;

  return (
    participant?.id ||
    participant?.jid ||
    participant?.phoneNumber ||
    participant?.lid ||
    null
  );
}

async function sendGoodbye(sock, chat, jid) {
  try {
    if (!jid) return;

    const user = digits(jid);
    if (!user) return;

    const userJid = jid.includes("@")
      ? jid
      : `${user}@s.whatsapp.net`;

    let groupName = "Group";
    let members = "?";

    try {
      const metadata = await sock.groupMetadata(chat);
      groupName = metadata.subject || "Group";
      members = metadata.participants?.length ?? "?";
    } catch {}

    const caption =
`╭━━━〔 ∞ PRIME MD 〕━━━╮
┃
┃   🌙 *MEMBER LEFT*
┃
┃   👤 @${user}
┃   👋 Goodbye, take care!
┃
┣━━━━━━━━━━━━━━━━━━
┃
┃   ◈ GROUP INFORMATION
┃
┃   🏠 *${groupName}*
┃   👥 *Members:* ${members}
┃
┣━━━━━━━━━━━━━━━━━━
┃
┃   💫 We hope to see you again.
┃   🚪 The door is always open!
┃
╰━━━〔 SEE YOU AGAIN 〕━━━╯

       ∞ *POWERED BY PARAMETER*`;

    try {
      const response = await axios.get(GOODBYE_IMAGE, {
        responseType: "arraybuffer",
        timeout: 20000,
        headers: { "User-Agent": "Mozilla/5.0" }
      });

      await sock.sendMessage(chat, {
        image: Buffer.from(response.data),
        caption,
        mentions: [userJid],
        mimetype: "image/jpeg"
      });
    } catch (imageError) {
      console.log("[GOODBYE IMAGE ERROR]", imageError.message);

      await sock.sendMessage(chat, {
        text: caption,
        mentions: [userJid]
      });
    }

    console.log(`[GOODBYE SENT] @${user} in ${groupName}`);
  } catch (e) {
    console.log("[GOODBYE ERROR]", e.message);
  }
}

async function onGroupUpdate(sock, update) {
  try {
    if (!update?.id || !Array.isArray(update.participants)) return;

    const action = String(update.action || "").toLowerCase();

    if (!["remove", "leave"].includes(action)) return;

    const chat = update.id;

    if (!chat.endsWith("@g.us")) return;

    if (!isOn(chat)) {
      console.log(`[GOODBYE SKIP] ${chat} - OFF`);
      return;
    }

    for (const participant of update.participants) {
      const jid = getParticipantJid(participant);
      if (!jid) continue;

      const userDigits = digits(jid);
      const botDigits = digits(sock.user?.id);
      const botLidDigits = digits(sock.user?.lid);

      if (
        userDigits &&
        (userDigits === botDigits || userDigits === botLidDigits)
      ) continue;

      await new Promise(resolve => setTimeout(resolve, 800));
      await sendGoodbye(sock, chat, jid);
    }
  } catch (e) {
    console.log("[GOODBYE EVENT ERROR]", e.message);
  }
}

// Attach once for every WhatsApp socket/session
function attach(sock) {
  if (!sock?.ev) return;

  if (attachedSockets.has(sock)) return;

  attachedSockets.add(sock);

  sock.ev.on("group-participants.update", update => {
    onGroupUpdate(sock, update);
  });

  console.log("[GOODBYE] Listener attached ✅");
}

module.exports = {
  name: "goodbye",
  aliases: ["bye", "left"],
  desc: "Send goodbye when a member leaves",
  category: "Group",
  ownerOnly: false,

  attachEngine: attach,
  attach,
  onGroupUpdate,

  execute: async (a, b, c) => {
    let sock, m, args, from, sender, reply, isOwner;

    if (a && a.sock) {
      ({ sock, m, args = [], from, sender, reply, isOwner } = a);
    } else {
      sock = a;
      m = b;
      const ctx = c || {};

      args = ctx.args || [];
      from = ctx.from || m?.chat || m?.from;
      sender = ctx.sender || m?.sender;
      reply = ctx.reply || m?.reply;
      isOwner = ctx.isOwner;
    }

    if (!reply) {
      reply = async text =>
        sock.sendMessage(from, { text }, { quoted: m });
    }

    const chat = from;

    if (!chat?.endsWith("@g.us")) {
      return reply("❌ Groups only. Use .goodbye on inside a group.");
    }

    let isAdmin = false;

    try {
      const metadata = await sock.groupMetadata(chat);
      const senderId = digits(sender || m?.sender);

      for (const participant of metadata.participants || []) {
        if (
          participant.admin === "admin" ||
          participant.admin === "superadmin"
        ) {
          const ids = [
            participant.id,
            participant.lid,
            participant.phoneNumber
          ].map(digits);

          if (ids.includes(senderId)) {
            isAdmin = true;
            break;
          }
        }
      }
    } catch {}

    const isBotOwner =
      Boolean(isOwner || m?.isOwner || m?.key?.fromMe);

    if (!isAdmin && !isBotOwner) {
      return reply("⛔ Only group admins can control goodbye.");
    }

    const sub = String(args[0] || "status").toLowerCase();
    const db = loadDB();

    if (sub === "on") {
      db[chat] = true;
      saveDB(db);
      attach(sock);

      return reply(
        "✅ *GOODBYE ENABLED*\n\nWhen a member leaves, PRIME MD will send a goodbye message."
      );
    }

    if (sub === "off") {
      db[chat] = false;
      saveDB(db);

      return reply("❌ *GOODBYE DISABLED*");
    }

    if (sub === "test") {
      if (!isOn(chat)) {
        return reply("❌ Goodbye is OFF. Use .goodbye on first.");
      }

      await sendGoodbye(sock, chat, sender);

      return reply("✅ Goodbye test sent!");
    }

    return reply(
`╭━━━〔 ∞ GOODBYE SETTINGS 〕━━━╮

◈ Status: ${isOn(chat) ? "ON ✅" : "OFF ❌"}

.goodbye on
Enable goodbye messages.

.goodbye off
Disable goodbye messages.

.goodbye test
Send a test message.

╰━━━〔 POWERED BY PARAMETER 〕━━━╯`
    );
  }
};
