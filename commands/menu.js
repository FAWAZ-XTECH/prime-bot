
const axios = require("axios");

const MENU_IMAGE = "https://files.catbox.moe/qmokfx.jpeg";
const BOT_NAME = "PRIME MD";
const FOOTER = "POWERED BY 𝐏Λ𝐑Λ𝐌Ξ𝐓Ξ𝐑";

// NEWSLETTER
function getNewsletterContext() {
  return {
    isForwarded: true,
    forwardingScore: 1,
    forwardedNewsletterMessageInfo: {
      newsletterJid: "120363431113720328@newsletter",
      newsletterName: "PRIME MD",
      serverMessageId: -1,
      contentType: "UPDATE"
    }
  };
}

// DATE & DAY
function getMenuDate() {
  return new Date().toLocaleDateString("en-GB", {
    timeZone: "Asia/Karachi"
  });
}

function getMenuDay() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    timeZone: "Asia/Karachi"
  });
}

// IMAGE
async function downloadMenuImage() {
  const response = await axios.get(MENU_IMAGE, {
    responseType: "arraybuffer",
    timeout: 12000,
    maxContentLength: 15 * 1024 * 1024,
    headers: {
      "User-Agent": "Mozilla/5.0"
    }
  });

  const buffer = Buffer.from(response.data);

  if (!buffer.length) throw new Error("Empty image");

  let mimetype = "";

  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    mimetype = "image/jpeg";
  } else if (buffer[0] === 0x89 && buffer[1] === 0x50) {
    mimetype = "image/png";
  } else if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    mimetype = "image/webp";
  } else {
    throw new Error("Unsupported image");
  }

  return { buffer, mimetype };
}

// MENU DESIGN
function header(title, name = "User") {
  return `╭━━━〔 ∞ PRIME MD ∞ 〕━━━╮
┃
┃  🤖 *${BOT_NAME}*
┃  👋 Welcome, @${name}
┃  📅 ${getMenuDate()}
┃  🗓️ DAY: ${getMenuDay()}
┃  ⚡ PREMIUM MULTI-DEVICE BOT
┃
╰━━━━━━━━━━━━━━━━━━━━╯

╭━━〔 ${title} 〕━━╮`;
}

function footer() {
  return `╰━━━━━━━━━━━━━━━━━━━━╯

╭━━〔 ⚡ PRIME SYSTEM 〕━━╮
┃
┃  🤖 *PRIME MD*
┃  👑 *${FOOTER}*
┃  ∞ BEYOND LIMITS
┃
╰━━━━━━━━━━━━━━━━━━━━╯`;
}

function section(title, commands) {
  return `
╭─〔 ${title} 〕
${commands}
╰━━━━━━━━━━━━━━━━━━━━`;
}

// COMMAND LISTS
const GROUP = `┃ ▸ .leave [confirm]
┃ ▸ .lock
┃ ▸ .unlock
┃ ▸ .open
┃ ▸ .close
┃ ▸ .promote @user
┃ ▸ .tagall [text]
┃ ▸ .revoke [confirm]
┃ ▸ .setname <name>
┃ ▸ .setdesc <text>
┃ ▸ .setgcpfp
┃ ▸ .statusmode warn
┃ ▸ .statusmode kick
┃ ▸ .statusmode delete
┃ ▸ .statusmode off
┃ ▸ .welcome
┃ ▸ .goodbye`;

const MUTE = `┃ ▸ .mute @user [10m]
┃ ▸ .unmute @user
┃ ▸ .mutelist
┃ ▸ .mute warn @user
┃ ▸ .mute unwarn @user
┃ ▸ .mute warnlist
┃ ▸ .mute kick on
┃ ▸ .mute kick off
┃ ▸ .mute delete on
┃ ▸ .mute delete off`;

const MEDIA = `┃ ▸ .media yt <link>
┃ ▸ .media ytmp3 <link>
┃ ▸ .media tiktok <link>
┃ ▸ .media ig <link>
┃ ▸ .media fb <link>
┃ ▸ .media twitter <link>
┃ ▸ .media song <name>
┃ ▸ .media image <name>
┃ ▸ .media wallpaper <name>
┃ ▸ .media sticker
┃ ▸ .media toimg
┃ ▸ .media tovideo
┃ ▸ .media toaudio
┃ ▸ .media tovoice
┃ ▸ .media meme <text>
┃ ▸ .media gif <name>
┃ ▸ .media mp3 <link>
┃ ▸ .media mp4 <link>
┃ ▸ .media qr <text>
┃ ▸ .media screenshot <link>`;

const STICKER = `┃ ▸ .sticker
┃ ▸ .sticker meme
┃ ▸ .sticker cat
┃ ▸ .sticker dog
┃ ▸ .sticker anime
┃ ▸ .sticker waifu
┃ ▸ .sticker happy
┃ ▸ .sticker sad
┃ ▸ .sticker love
┃ ▸ .sticker angry
┃ ▸ .sticker hug
┃ ▸ .sticker pat
┃ ▸ .sticker dance
┃ ▸ .sticker hello
┃ ▸ .sticker bye
┃ ▸ .sticker goodmorning
┃ ▸ .sticker goodnight
┃ ▸ .sticker birthday
┃ ▸ .sticker funny
┃ ▸ .sticker cool
┃ ▸ .sticker fire
┃ ▸ .sticker crown
┃ ▸ .sticker food
┃ ▸ .sticker random`;

const VIDEO = `┃ ▸ .video funny
┃ ▸ .video cat
┃ ▸ .video dog
┃ ▸ .video anime
┃ ▸ .video nature
┃ ▸ .video space
┃ ▸ .video ocean
┃ ▸ .video city
┃ ▸ .video football
┃ ▸ .video dance
┃ ▸ .video music
┃ ▸ .video motivation
┃ ▸ .video love
┃ ▸ .video sad
┃ ▸ .video happy
┃ ▸ .video car
┃ ▸ .video bike
┃ ▸ .video food
┃ ▸ .video gaming
┃ ▸ .video tech
┃ ▸ .video science
┃ ▸ .video animal
┃ ▸ .video baby
┃ ▸ .video wedding
┃ ▸ .video travel
┃ ▸ .video workout
┃ ▸ .video cooking
┃ ▸ .video magic
┃ ▸ .video search <name>
┃ ▸ .video random`;

const REACTION = `┃ ▸ .reaction hug
┃ ▸ .reaction pat
┃ ▸ .reaction poke
┃ ▸ .reaction highfive
┃ ▸ .reaction wave
┃ ▸ .reaction dance
┃ ▸ .reaction laugh
┃ ▸ .reaction cry
┃ ▸ .reaction angry
┃ ▸ .reaction smile
┃ ▸ .reaction wink
┃ ▸ .reaction clap
┃ ▸ .reaction cheer
┃ ▸ .reaction love
┃ ▸ .reaction hello
┃ ▸ .reaction bye
┃ ▸ .reaction goodmorning
┃ ▸ .reaction goodnight
┃ ▸ .reaction birthday
┃ ▸ .reaction sorry
┃ ▸ .reaction thankyou
┃ ▸ .reaction slap
┃ ▸ .reaction bonk`;

const TOOLS = `┃ ▸ .tools qr <text>
┃ ▸ .tools shorten <link>
┃ ▸ .tools translate <text>
┃ ▸ .tools calc 2+2
┃ ▸ .tools weather Lagos
┃ ▸ .tools screenshot <link>
┃ ▸ .tools whois <domain>
┃ ▸ .tools ip <ip>
┃ ▸ .tools password
┃ ▸ .tools uuid
┃ ▸ .tools base64
┃ ▸ .tools unbase64
┃ ▸ .tools binary
┃ ▸ .tools reverse
┃ ▸ .tools upper
┃ ▸ .tools lower
┃ ▸ .tools count
┃ ▸ .tools time
┃ ▸ .tools date
┃ ▸ .tools currency
┃ ▸ .tools dictionary
┃ ▸ .tools bible
┃ ▸ .tools joke
┃ ▸ .tools quote
┃ ▸ .tools meme
┃ ▸ .tools news
┃ ▸ .tools sticker
┃ ▸ .tools toimg
┃ ▸ .tools download
┃ ▸ .tools poll`;

const OWNER = `┃ ▸ .owner help
┃ ▸ .owner restart
┃ ▸ .owner shutdown
┃ ▸ .owner ping
┃ ▸ .owner uptime
┃ ▸ .owner mode public
┃ ▸ .owner mode private
┃ ▸ .owner broadcast
┃ ▸ .owner bgroup
┃ ▸ .owner bstatus
┃ ▸ .owner setpp
┃ ▸ .owner setbio
┃ ▸ .owner setname
┃ ▸ .owner setprefix
┃ ▸ .owner block
┃ ▸ .owner unblock
┃ ▸ .owner ban
┃ ▸ .owner unban
┃ ▸ .owner banlist
┃ ▸ .owner join <link>
┃ ▸ .owner leave
┃ ▸ .owner allgroups
┃ ▸ .owner invite
┃ ▸ .owner del
┃ ▸ .owner eval
┃ ▸ .owner exec
┃ ▸ .owner getsession
┃ ▸ .owner pair
┃ ▸ .owner autoread
┃ ▸ .owner autostatus on
┃ ▸ .owner autostatus off
┃ ▸ .owner stats
┃ ▸ .owner sendto
┃ ▸ .owner getpp
┃ ▸ .owner check
┃ ▸ .owner backup
┃ ▸ .owner setowner
┃ ▸ .owner listowner
┃ ▸ .owner clearcache
┃ ▸ .owner status`;

const PRIVACY = `┃ ▸ .private
┃ ▸ .public
┃ ▸ .modest
┃ ▸ .mode public
┃ ▸ .mode private
┃ ▸ .mode modest
┃ ▸ .setpp
┃ ▸ .addsudo @user
┃ ▸ .desudo @user
┃ ▸ .listsudo
┃ ▸ .ownerprivacy show
┃ ▸ .ownerprivacy setup private
┃ ▸ .ownerprivacy setup public
┃ ▸ .ownerprivacy setup max
┃ ▸ .ownerprivacy allow 234...`;

// BUILD MENU
function buildMenu(sub, name) {
  if (sub === "group") {
    return header("👥 GROUP COMMANDS", name) +
      `\n\n${GROUP}\n\n` + footer();
  }

  if (sub === "mute") {
    return header("🔇 MUTE COMMANDS", name) +
      `\n\n${MUTE}\n\n` + footer();
  }

  if (sub === "media") {
    return header("🎬 MEDIA COMMANDS", name) +
      `\n\n${section("🎵 MEDIA", MEDIA)}
${section("😎 STICKER", STICKER)}
${section("🎬 VIDEO", VIDEO)}
${section("😀 REACTION", REACTION)}\n\n` + footer();
  }

  if (sub === "tools") {
    return header("🛠️ TOOLS COMMANDS", name) +
      `\n\n${TOOLS}\n\n` + footer();
  }

  if (sub === "owner") {
    return header("👑 OWNER COMMANDS", name) +
      `\n\n${section("⚙️ OWNER CONTROL", OWNER)}
${section("🔐 PRIVACY & ACCESS", PRIVACY)}\n\n` + footer();
  }

  return header("MAIN COMMAND CENTER", name) +
    `

${section("📋 NAVIGATION", `┃ ▸ .menu
┃ ▸ .menu group
┃ ▸ .menu mute
┃ ▸ .menu media
┃ ▸ .menu tools
┃ ▸ .menu owner`)}

${section("👥 GROUP", GROUP)}
${section("🔇 MUTE", MUTE)}
${section("🎬 MEDIA", MEDIA)}
${section("😎 STICKER", STICKER)}
${section("🎬 VIDEO", VIDEO)}
${section("😀 REACTION", REACTION)}
${section("🛠️ TOOLS", TOOLS)}
${section("👑 OWNER & PRIVACY", `${OWNER}
${PRIVACY}`)}

╭━━〔 ⚡ BOT INFORMATION 〕━━╮
┃
┃  🤖 BOT: PRIME MD
┃  📊 COMMAND COLLECTION
┃  ⚠️ Use .menu <category>
┃
╰━━━━━━━━━━━━━━━━━━━━╯

` + footer();
}

// ═══════════════════════════════════════
// MAIN COMMAND - OBJECT LOADER
// ═══════════════════════════════════════

module.exports = {
  name: "menu",
  aliases: ["help", "commands", "all", "list"],
  desc: "Show PRIME MD commands",
  category: "Main",
  ownerOnly: false,

  execute: async ({ m, from, sender, reply, args, sock, conn }) => {
    try {
      if (!m || !from || typeof reply !== "function") {
        console.error("[PRIME MENU] Missing m/from/reply");
        return;
      }

      const name = String(sender || "")
        .split("@")[0]
        .split(":")[0] || "User";

      const sub = String(
        Array.isArray(args) ? args[0] || "" : ""
      ).toLowerCase();

      const menuText = buildMenu(sub, name);

      // MAIN RESPONSE: reply() FIRST
      await reply(menuText);

      // Reaction is optional; it cannot block the reply.
      const client = sock || conn;

      if (client && typeof client.sendMessage === "function" && m.key?.id) {
        client.sendMessage(from, {
          react: {
            text: "⚡",
            key: m.key
          }
        }).catch(error => {
          console.error("[PRIME MENU REACTION]", error.message);
        });

        // Optional image, sent separately.
        downloadMenuImage()
          .then(imageData => client.sendMessage(from, {
            image: imageData.buffer,
            mimetype: imageData.mimetype,
            caption: `⚡ ${BOT_NAME}\n📅 ${getMenuDate()}\n🗓️ ${getMenuDay()}\n\n${FOOTER}`,
            contextInfo: getNewsletterContext()
          }, { quoted: m }))
          .catch(error => {
            console.error("[PRIME MENU IMAGE]", error.message);
          });
      }

    } catch (error) {
      console.error("[PRIME MENU ERROR]", error);

      if (typeof reply === "function") {
        try {
          await reply("❌ PRIME MD menu error: " + error.message);
        } catch (e) {
          console.error("[PRIME MENU REPLY ERROR]", e);
        }
      }
    }
  }
};
