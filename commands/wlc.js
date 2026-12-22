
const axios = require("axios");
const fs = require("fs");
const path = require("path");

const DB = path.join(process.cwd(), "database", "welcome.json");
const WELCOME_IMAGE = "https://files.catbox.moe/qmokfx.jpeg";

const attachedSockets = new WeakSet();

function loadDB() {
  try {
    if (fs.existsSync(DB)) {
      return JSON.parse(fs.readFileSync(DB, "utf8"));
    }
  } catch (e) {
    console.log("[WELCOME DB]", e.message);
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

function digits(value) {
  return String(value || "").split(":")[0].split("@")[0].replace(/\D/g, "");
}

function getJid(item) {
  if (typeof item === "string") return item;
  return item?.id || item?.jid || item?.phoneNumber || item?.lid || null;
}

async function sendWelcome(sock, chat, jid) {
  try {
    if (!jid) return false;

    const user = digits(jid);
    if (!user) return false;

    let metadata;
    try {
      metadata = await sock.groupMetadata(chat);
    } catch (e) {
      console.log("[WELCOME METADATA]", e.message);
      return false;
    }

    const groupName = metadata.subject || "Group";
    const members = metadata.participants?.length || "?";

    const caption =
`╭━━━〔 ∞ PRIME MD 〕━━━╮
┃
┃   ✨ *NEW MEMBER DETECTED*
┃
┃   👤 @${user}
┃   🎉 Welcome aboard!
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
┃   📌 GET STARTED
┃
┃   ▸ Introduce yourself
┃   ▸ Read the group rules
┃   ▸ Respect everyone
┃
┃   🚀 Enjoy your stay!
┃
╰━━━〔 WELCOME TO THE FAMILY 〕━━━╯

       ∞ *POWERED BY PARAMETER*`;

    try {
      const response = await axios.get(WELCOME_IMAGE, {
        responseType: "arraybuffer",
        timeout: 20000
      });

      await sock.sendMessage(chat, {
        image: Buffer.from(response.data),
        caption,
        mentions: [jid],
        mimetype: "image/jpeg"
      });
    } catch (e) {
      console.log("[WELCOME IMAGE ERROR]", e.message);

      await sock.sendMessage(chat, {
        text: caption,
        mentions: [jid]
      });
    }

    console.log(`[WELCOME SENT] ${jid} | ${groupName}`);
    return true;
  } catch (e) {
    console.log("[WELCOME SEND ERROR]", e.stack || e.message);
    return false;
  }
}

async function onGroupUpdate(sock, update) {
  try {
    console.log("[WELCOME EVENT]", JSON.stringify(update));

    if (!update?.id || !Array.isArray(update.participants)) return;

    const chat = update.id;
    const action = String(update.action || "").toLowerCase();

    if (!chat.endsWith("@g.us")) return;
    if (action !== "add" && action !== "join") return;

    if (!isOn(chat)) {
      console.log("[WELCOME SKIP] Group setting OFF:", chat);
      return;
    }

    for (const item of update.participants) {
      const jid = getJid(item);
      if (!jid) continue;

      const userId = digits(jid);
      const botIds = [
        digits(sock.user?.id),
        digits(sock.user?.lid)
      ].filter(Boolean);

      if (botIds.includes(userId)) continue;

      await new Promise(resolve => setTimeout(resolve, 1000));

      if (!isOn(chat)) break;

      await sendWelcome(sock, chat, jid);
    }
  } catch (e) {
    console.log("[WELCOME EVENT ERROR]", e.stack || e.message);
  }
}

function attach(sock) {
  if (!sock?.ev || attachedSockets.has(sock)) return;

  attachedSockets.add(sock);

  sock.ev.on("group-participants.update", update => {
    onGroupUpdate(sock, update).catch(e =>
      console.log("[WELCOME LISTENER ERROR]", e.message)
    );
  });

  console.log("[WELCOME] Listener attached successfully ✅");
}

module.exports = {
  name: "welcome",
  aliases: ["wlc", "wel"],
  desc: "Automatic group welcome messages",
  category: "Group",
  ownerOnly: false,

  attach,
  attachEngine: attach,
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

    if (!sock || !from) return;

    if (typeof reply !== "function") {
      reply = text =>
        sock.sendMessage(from, { text }, { quoted: m });
    }

    if (!from.endsWith("@g.us")) {
      return reply("❌ Welcome command only works in groups.");
    }

    let metadata;

    try {
      metadata = await sock.groupMetadata(from);
    } catch (e) {
      return reply("❌ Cannot retrieve group information.");
    }

    const senderId = digits(
      sender || m?.sender || m?.key?.participant
    );

    const isAdmin = (metadata.participants || []).some(p => {
      if (p.admin !== "admin" && p.admin !== "superadmin") {
        return false;
      }

      return [
        p.id,
        p.lid,
        p.phoneNumber
      ].some(id => digits(id) === senderId);
    });

    const botOwner = Boolean(
      isOwner || m?.isOwner || m?.key?.fromMe
    );

    if (!isAdmin && !botOwner) {
      return reply("⛔ Only group admins can control welcome.");
    }

    const sub = String(args[0] || "status").toLowerCase();

    if (sub === "on") {
      const db = loadDB();
      db[from] = true;
      saveDB(db);

      attach(sock);

      return reply(
        "✅ *WELCOME ENABLED*\n\n" +
        "🎉 Automatic welcome is ON.\n" +
        "New members will receive a welcome message."
      );
    }

    if (sub === "off") {
      const db = loadDB();
      db[from] = false;
      saveDB(db);

      return reply("❌ *WELCOME DISABLED*");
    }

    if (sub === "test") {
      if (!isOn(from)) {
        return reply("❌ Welcome is OFF. Use .welcome on first.");
      }

      const testJid = sender || m?.sender || m?.key?.participant;

      if (!testJid) {
        return reply("❌ Could not identify your number.");
      }

      const sent = await sendWelcome(sock, from, testJid);

      return reply(
        sent ? "✅ Welcome test sent!" : "❌ Test failed. Check terminal."
      );
    }

    return reply(
      `∞ *WELCOME SETTINGS*\n\n` +
      `Status: ${isOn(from) ? "ON ✅" : "OFF ❌"}\n\n` +
      `.welcome on\n` +
      `.welcome off\n` +
      `.welcome test`
    );
  }
};
