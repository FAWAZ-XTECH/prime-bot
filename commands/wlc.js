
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
    console.log("[WLC DB]", e.message);
  }
  return {};
}

function saveDB(db) {
  fs.mkdirSync(path.dirname(DB), { recursive: true });
  fs.writeFileSync(DB, JSON.stringify(db, null, 2));
}

function isOn(chat) {
  return loadDB()[chat] === true;
}

function normalizeJid(value) {
  return String(value || "").split(":")[0].toLowerCase();
}

function digits(value) {
  return normalizeJid(value).split("@")[0].replace(/\D/g, "");
}

function getParticipant(participants, jid) {
  const target = digits(jid);

  return participants.find(p => {
    const ids = [
      p.id,
      p.lid,
      p.phoneNumber,
      p.jid,
      p.pn
    ].filter(Boolean);

    return ids.some(id =>
      normalizeJid(id) === normalizeJid(jid) ||
      (target && digits(id) === target)
    );
  });
}

async function sendWelcome(sock, chat, jid) {
  try {
    const metadata = await sock.groupMetadata(chat);
    const participant = getParticipant(
      metadata.participants || [],
      jid
    );

    const userJid = participant?.id || jid;
    const user = digits(userJid);

    if (!user) {
      console.log("[WLC] Could not identify joining member.");
      return false;
    }

    const groupName = metadata.subject || "Group";
    const members = metadata.participants.length;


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
┃   🤖 *Powered by PRIME MD*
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
    

    // Download and send actual JPEG image
    try {
      const response = await axios.get(WELCOME_IMAGE, {
        responseType: "arraybuffer",
        timeout: 30000,
        maxContentLength: 20 * 1024 * 1024,
        headers: {
          "User-Agent": "Mozilla/5.0"
        }
      });

      const imageBuffer = Buffer.from(response.data);

      if (!imageBuffer.length) {
        throw new Error("Empty image");
      }

      await sock.sendMessage(chat, {
        image: imageBuffer,
        caption,
        mentions: [userJid],
        mimetype: "image/jpeg"
      });

    } catch (imageError) {
      console.log("[WLC IMAGE ERROR]", imageError.message);

      // Text fallback
      await sock.sendMessage(chat, {
        text: caption,
        mentions: [userJid]
      });
    }

    console.log(`[WLC SENT] @${user} in ${groupName}`);
    return true;

  } catch (error) {
    console.log("[WLC SEND ERROR]", error.message);
    return false;
  }
}

// Automatic participant update handler
async function onGroupUpdate(sock, update) {
  try {
    if (!update || !update.id ||
        !Array.isArray(update.participants)) {
      return;
    }

    const chat = update.id;
    const action = String(update.action || "").toLowerCase();

    if (!chat.endsWith("@g.us")) return;

    // Only new members
    if (action !== "add" && action !== "join") return;

    if (!isOn(chat)) {
      console.log(`[WLC SKIP] Welcome OFF: ${chat}`);
      return;
    }

    for (const jid of update.participants) {
      if (!jid) continue;

      // Ignore bot joining itself
      const botIds = [
        sock.user?.id,
        sock.user?.lid
      ].filter(Boolean);

      const isBot = botIds.some(id =>
        normalizeJid(id) === normalizeJid(jid)
      );

      if (isBot) continue;

      await new Promise(resolve => setTimeout(resolve, 1000));

      // Recheck setting before sending
      if (!isOn(chat)) break;

      await sendWelcome(sock, chat, jid);
    }

  } catch (error) {
    console.log("[WLC EVENT ERROR]", error.message);
  }
}

// Attach listener once per socket
function attach(sock) {
  if (!sock?.ev || attachedSockets.has(sock)) return;

  attachedSockets.add(sock);

  sock.ev.on("group-participants.update", update => {
    onGroupUpdate(sock, update).catch(error => {
      console.log("[WLC LISTENER ERROR]", error.message);
    });
  });

  console.log("[WELCOME] Automatic listener attached ✅");
}

module.exports = {
  name: "welcome",
  aliases: ["wlc", "wel"],
  desc: "Automatic group welcome messages",
  category: "Group",
  ownerOnly: false,

  attach,
  attachEngine: attach,

  execute: async ({
    sock,
    m,
    args = [],
    from,
    sender,
    reply,
    isOwner
  }) => {
    if (!sock || !from) return;

    if (typeof reply !== "function") {
      reply = text =>
        sock.sendMessage(
          from,
          { text },
          { quoted: m }
        );
    }

    if (!from.endsWith("@g.us")) {
      return reply("❌ This command only works in groups.");
    }

    let metadata;

    try {
      metadata = await sock.groupMetadata(from);
    } catch (error) {
      return reply("❌ Cannot retrieve group information.");
    }

    const senderIds = [
      sender,
      m?.sender,
      m?.key?.participant,
      m?.key?.participantAlt
    ].filter(Boolean);

    const admin = metadata.participants.some(p => {
      if (p.admin !== "admin" && p.admin !== "superadmin") {
        return false;
      }

      return senderIds.some(id => {
        const participantIds = [
          p.id,
          p.lid,
          p.phoneNumber
        ].filter(Boolean);

        return participantIds.some(pid =>
          normalizeJid(id) === normalizeJid(pid) ||
          (digits(id) && digits(id) === digits(pid))
        );
      });
    });

    const botOwner = Boolean(
      isOwner || m?.isOwner || m?.key?.fromMe
    );

    if (!admin && !botOwner) {
      return reply(
        "⛔ Only group admins can change welcome settings."
      );
    }

    const sub = String(args[0] || "status").toLowerCase();
    const db = loadDB();

    if (sub === "on") {
      db[from] = true;
      saveDB(db);

      // Also attach listener immediately
      attach(sock);

      return reply(
        "✅ *WELCOME ACTIVATED*\n\n" +
        "🎉 Automatic welcome is ON.\n" +
        "🖼️ New members will receive a welcome image and message.\n\n" +
        "⚡ Listener attached successfully."
      );
    }

    if (sub === "off") {
      db[from] = false;
      saveDB(db);

      return reply(
        "❌ *WELCOME DEACTIVATED*\n\n" +
        "Automatic welcome messages are now OFF."
      );
    }

    if (sub === "test") {
      if (!isOn(from)) {
        return reply(
          "❌ Welcome is OFF.\nUse .welcome on first."
        );
      }

      const testJid = sender || m?.sender ||
        m?.key?.participant;

      if (!testJid) {
        return reply("❌ Could not identify your number.");
      }

      const sent = await sendWelcome(sock, from, testJid);

      return reply(
        sent
          ? "✅ Welcome test sent successfully."
          : "❌ Welcome test failed. Check terminal logs."
      );
    }

    return reply(
      `🎉 *WELCOME SETTINGS*\n\n` +
      `Status: ${isOn(from) ? "ON ✅" : "OFF ❌"}\n\n` +
      `.welcome on\n` +
      `.welcome off\n` +
      `.welcome test`
    );
  }
};
