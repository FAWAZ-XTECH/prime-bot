
const axios = require("axios");

const MENU_IMAGE = "https://files.catbox.moe/qmokfx.jpeg";
const BOT_NAME = "PRIME MD";
const FOOTER = "POWERED BY 𝐏Λ𝐑Λ𝐌Ξ𝐓Ξ𝐑";

const NEWSLETTER_JID = "120363431113720328@newsletter";
const NEWSLETTER_NAME = "PRIME MD";

// ═══════════════════════════════════════
// NEWSLETTER CONTEXT
// ═══════════════════════════════════════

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

// ═══════════════════════════════════════
// DATE & DAY
// ═══════════════════════════════════════

function getMenuDate() {
  return new Date().toLocaleDateString("en-GB", {
    timeZone: "Asia/Karachi"
  });
}

function getMenuDay() {
  return new Date().toLocaleDateString("en-US", {
    timeZone: "Asia/Karachi",
    weekday: "long"
  });
}

// ═══════════════════════════════════════
// IMAGE DOWNLOADER
// ═══════════════════════════════════════

async function downloadMenuImage() {
  const response = await axios.get(MENU_IMAGE, {
    responseType: "arraybuffer",
    timeout: 12000,
    maxContentLength: 15 * 1024 * 1024,
    headers: {
      "User-Agent": "Mozilla/5.0",
      Accept: "image/jpeg,image/png,image/webp,*/*"
    }
  });

  const buffer = Buffer.from(response.data);

  if (!buffer.length) {
    throw new Error("Empty image response");
  }

  let mimetype = "";

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    mimetype = "image/jpeg";
  } else if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    mimetype = "image/png";
  } else if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    mimetype = "image/webp";
  } else {
    const type = String(
      response.headers["content-type"] || ""
    ).split(";")[0].toLowerCase();

    if (type.startsWith("image/")) {
      mimetype = type;
    } else {
      throw new Error("Invalid image: " + type);
    }
  }

  return { buffer, mimetype };
}

// ═══════════════════════════════════════
// MENU SENDER - TEXT FIRST, IMAGE OPTIONAL
// ═══════════════════════════════════════

async function sendMenu(sock, from, m, reply, text) {
  const quoted = m?.key ? { quoted: m } : {};
  const contextInfo = getNewsletterContext();

  // Send complete text first: image failure cannot block menu.
  try {
    await sock.sendMessage(
      from,
      {
        text,
        contextInfo
      },
      quoted
    );
  } catch (error) {
    console.error("[PRIME MENU TEXT]", error.message);

    if (typeof reply === "function") {
      try {
        await reply(text);
      } catch (replyError) {
        console.error("[PRIME MENU REPLY]", replyError.message);
      }
    } else {
      return;
    }
  }

  // Image is optional and sent separately.
  try {
    const imageData = await downloadMenuImage();

    await sock.sendMessage(
      from,
      {
        image: imageData.buffer,
        mimetype: imageData.mimetype,
        caption: `⚡ ${BOT_NAME}\n📅 ${getMenuDate()}\n🗓️ ${getMenuDay()}\n\n${FOOTER}`,
        contextInfo
      },
      quoted
    );
  } catch (error) {
    console.error("[PRIME MENU IMAGE]", error.message);
  }
}

// ═══════════════════════════════════════
// REACTION
// ═══════════════════════════════════════

function reactToMenu(sock, from, m) {
  if (!m?.key?.id) return;

  Promise.resolve(
    sock.sendMessage(from, {
      react: {
        text: "⚡",
        key: m.key
      }
    })
  ).catch(error => {
    console.error("[PRIME MENU REACTION]", error.message);
  });
}

// ═══════════════════════════════════════
// MENU DESIGN
// ═══════════════════════════════════════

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

// ═══════════════════════════════════════
// COMMAND LISTS
// ═══════════════════════════════════════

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

// ═══════════════════════════════════════
// MENU COMMAND
// ═══════════════════════════════════════

module.exports = {
  name: "menu",
  aliases: ["help", "commands", "all", "list"],
  desc: "Show PRIME MD commands",
  category: "Main",
  ownerOnly: false,

  execute: async (a, b, c) => {
    let sock;
    let m;
    let from;
    let sender;
    let reply;
    let args = [];

    try {
      // OBJECT-BASED LOADER
      if (a && typeof a === "object" && a.sock) {
        sock = a.sock;
        m = a.m;
        from = a.from;
        sender = a.sender;
        reply = a.reply;
        args = Array.isArray(a.args) ? a.args : [];
      } else {
        // LEGACY LOADER
        sock = a;
        m = b;

        const ctx = c || {};

        from = ctx.from;
        sender = ctx.sender;
        reply = ctx.reply;
        args = Array.isArray(ctx.args) ? ctx.args : [];
      }

      from =
        from ||
        m?.key?.remoteJid ||
        m?.chat ||
        m?.from;

      sender =
        sender ||
        m?.key?.participant ||
        m?.participant ||
        m?.sender ||
        m?.key?.remoteJid;

      if (!sock || !from || typeof sock.sendMessage !== "function") {
        console.error("[PRIME MENU] Invalid socket/chat context");
        return;
      }

      if (typeof reply !== "function") {
        reply = async text => {
          return sock.sendMessage(
            from,
            { text },
            m?.key ? { quoted: m } : {}
          );
        };
      }

      const sub = String(args[0] || "").toLowerCase();

      const name = String(sender || "")
        .split("@")[0]
        .split(":")[0] || "User";

      // React without blocking the menu.
      reactToMenu(sock, from, m);

      let menuText;

      if (sub === "group") {
        menuText =
          header("👥 GROUP COMMANDS", name) +
          `\n\n${GROUP}\n\n` +
          footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      if (sub === "mute") {
        menuText =
          header("🔇 MUTE COMMANDS", name) +
          `\n\n${MUTE}\n\n` +
          footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      if (sub === "media") {
        menuText =
          header("🎬 MEDIA COMMANDS", name) +
          `

${section("🎵 MEDIA", MEDIA)}

${section("😎 STICKER", STICKER)}

${section("🎬 VIDEO", VIDEO)}

${section("😀 REACTION", REACTION)}

` + footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      if (sub === "tools") {
        menuText =
          header("🛠️ TOOLS COMMANDS", name) +
          `\n\n${TOOLS}\n\n` +
          footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      if (sub === "owner") {
        menuText =
          header("👑 OWNER COMMANDS", name) +
          `

${section("⚙️ OWNER CONTROL", OWNER)}

${section("🔐 PRIVACY & ACCESS", PRIVACY)}

` + footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      // MAIN MENU
      menuText =
        header("MAIN COMMAND CENTER", name) +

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

      return await sendMenu(sock, from, m, reply, menuText);

    } catch (error) {
      console.error("[PRIME MENU EXECUTE ERROR]", error);

      if (sock && from) {
        try {
          await sock.sendMessage(
            from,
            {
              text: "⚠️ PRIME MD menu error: " +
                (error.message || "Unknown error")
            },
            m?.key ? { quoted: m } : {}
          );
        } catch (sendError) {
          console.error(
            "[PRIME MENU EMERGENCY ERROR]",
            sendError.message
          );
        }
      }
    }
  }
};
     }

      from =
        from ||
        m?.key?.remoteJid ||
        m?.chat ||
        m?.from;

      sender =
        sender ||
        m?.key?.participant ||
        m?.participant ||
        m?.sender ||
        m?.key?.remoteJid;

      if (!sock || !from || typeof sock.sendMessage !== "function") {
        console.error("[PRIME MENU] Invalid socket/chat context");
        return;
      }

      if (typeof reply !== "function") {
        reply = async text => {
          return sock.sendMessage(
            from,
            { text },
            m ? { quoted: m } : {}
          );
        };
      }

      const sub = String(args[0] || "").toLowerCase();

      const name = String(sender || "")
        .split("@")[0]
        .split(":")[0] || "User";

      reactToMenu(sock, from, m);

      let menuText;

      if (sub === "group") {
        menuText =
          header("👥 GROUP COMMANDS", name) +
          `\n\n${GROUP}\n\n` +
          footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      if (sub === "mute") {
        menuText =
          header("🔇 MUTE COMMANDS", name) +
          `\n\n${MUTE}\n\n` +
          footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      if (sub === "media") {
        menuText =
          header("🎬 MEDIA COMMANDS", name) +
          `

${section("🎵 MEDIA", MEDIA)}

${section("😎 STICKER", STICKER)}

${section("🎬 VIDEO", VIDEO)}

${section("😀 REACTION", REACTION)}

` + footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      if (sub === "tools") {
        menuText =
          header("🛠️ TOOLS COMMANDS", name) +
          `\n\n${TOOLS}\n\n` +
          footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      if (sub === "owner") {
        menuText =
          header("👑 OWNER COMMANDS", name) +
          `

${section("⚙️ OWNER CONTROL", OWNER)}

${section("🔐 PRIVACY & ACCESS", PRIVACY)}

` + footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      // MAIN MENU
      menuText =
        header("MAIN COMMAND CENTER", name) +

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

      return await sendMenu(sock, from, m, reply, menuText);

    } catch (error) {
      console.error("[PRIME MENU EXECUTE ERROR]", error);

      if (sock && from) {
        try {
          await sock.sendMessage(
            from,
            {
              text: "⚠️ PRIME MD menu error."
            },
            m ? { quoted: m } : {}
          );
        } catch (sendError) {
          console.error(
            "[PRIME MENU EMERGENCY ERROR]",
            sendError.message
          );
        }
      }
    }
  }
};
═══

      if (sub === "tools") {
        menuText = header("🛠️ TOOLS COMMANDS", name) + `

┃ ▸ .tools qr <text>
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
┃ ▸ .tools poll

` + footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      // ═══════════════════════════════════
      // OWNER MENU
      // ═══════════════════════════════════

      if (sub === "owner") {
        menuText = header("👑 OWNER COMMANDS", name) + `

${section("⚙️ OWNER CONTROL", `┃ ▸ .owner help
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
┃ ▸ .owner status`)}

${section("🔐 PRIVACY & ACCESS", `┃ ▸ .private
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
┃ ▸ .ownerprivacy allow 234...`)}

` + footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      // ═══════════════════════════════════
      // MAIN MENU
      // ═══════════════════════════════════

      menuText = header("MAIN COMMAND CENTER", name) + `

${section("📋 NAVIGATION", `┃ ▸ .menu
┃ ▸ .menu group
┃ ▸ .menu mute
┃ ▸ .menu media
┃ ▸ .menu tools
┃ ▸ .menu owner`)}

${section("👥 GROUP", `┃ ▸ .leave [confirm]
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
┃ ▸ .goodbye`)}

${section("🔇 MUTE", `┃ ▸ .mute @user [10m]
┃ ▸ .unmute @user
┃ ▸ .mutelist
┃ ▸ .mute warn @user
┃ ▸ .mute unwarn @user
┃ ▸ .mute warnlist
┃ ▸ .mute kick on
┃ ▸ .mute kick off
┃ ▸ .mute delete on
┃ ▸ .mute delete off`)}

${section("🎬 MEDIA", `┃ ▸ .media yt <link>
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
┃ ▸ .media screenshot <link>`)}

${section("😎 STICKER", `┃ ▸ .sticker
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
┃ ▸ .sticker random`)}

${section("🎬 VIDEO", `┃ ▸ .video funny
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
┃ ▸ .video random`)}

${section("😀 REACTION", `┃ ▸ .reaction hug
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
┃ ▸ .reaction bonk`)}

${section("🛠️ TOOLS", `┃ ▸ .tools qr <text>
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
┃ ▸ .tools poll`)}

${section("👑 OWNER & PRIVACY", `┃ ▸ .owner help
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
┃ ▸ .owner status
┃ ▸ .private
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
┃ ▸ .ownerprivacy allow 234...`)}

╭━━〔 ⚡ BOT INFORMATION 〕━━╮
┃
┃  🤖 BOT: PRIME MD
┃  📊 COMMAND COLLECTION
┃  ⚠️ Use .menu <category>
┃
╰━━━━━━━━━━━━━━━━━━━━╯

` + footer();

      return await sendMenu(sock, from, m, reply, menuText);

    } catch (error) {
      console.error("[PRIME MENU EXECUTE ERROR]", error);

      try {
        if (sock && from) {
          await sock.sendMessage(
            from,
            {
              text: "⚠️ PRIME MD menu error."
            },
            m ? { quoted: m } : {}
          );
        }
      } catch (sendError) {
        console.error(
          "[PRIME MENU EMERGENCY ERROR]",
          sendError
        );
      }
    }
  }
};
.media sticker / toimg
┃ ▸ .media tovideo / toaudio / tovoice
┃ ▸ .media meme <text>
┃ ▸ .media gif <name>
┃ ▸ .media mp3 / mp4 <link>
┃ ▸ .media qr <text>
┃ ▸ .media screenshot <link>`)}

${section("😎 STICKER • 30", `┃ ▸ .sticker - Reply image
┃ ▸ .sticker meme / cat / dog / anime / waifu
┃ ▸ .sticker happy / sad / love / angry
┃ ▸ .sticker hug / pat / dance / hello / bye
┃ ▸ .sticker goodmorning / goodnight / birthday
┃ ▸ .sticker funny / cool / fire / crown / food / random`)}

${section("🎬 VIDEO • 30", `┃ ▸ .video funny / cat / dog / anime / nature
┃ ▸ .video space / ocean / city / football / dance
┃ ▸ .video music / motivation / love / sad / happy
┃ ▸ .video car / bike / food / gaming / tech
┃ ▸ .video science / animal / baby / wedding
┃ ▸ .video travel / workout / cooking / magic
┃ ▸ .video search <name>
┃ ▸ .video random`)}

${section("😀 REACTION • 30", `┃ ▸ .reaction hug / pat / poke / highfive
┃ ▸ .reaction wave / dance / laugh / cry / angry
┃ ▸ .reaction smile / wink / clap / cheer / love
┃ ▸ .reaction hello / bye / goodmorning / goodnight
┃ ▸ .reaction birthday / sorry / thankyou / slap / bonk`)}

${section("🛠️ TOOLS • 30", `┃ ▸ .tools qr <text>
┃ ▸ .tools shorten <link>
┃ ▸ .tools translate <text>
┃ ▸ .tools calc 2+2
┃ ▸ .tools weather Lagos
┃ ▸ .tools screenshot <link>
┃ ▸ .tools whois <domain> / ip <ip>
┃ ▸ .tools password / uuid
┃ ▸ .tools base64 / unbase64 / binary
┃ ▸ .tools reverse / upper / lower / count
┃ ▸ .tools time / date / currency
┃ ▸ .tools dictionary / bible
┃ ▸ .tools joke / quote / meme / news
┃ ▸ .tools sticker / toimg / download / poll`)}

${section("👑 OWNER • 40+ & PRIVACY", `┃ ▸ .owner help
┃ ▸ .private / .public / .modest / .mode
┃ ▸ .setpp
┃ ▸ .addsudo / .desudo / .listsudo
┃ ▸ .ownerprivacy show / setup`)}

╭━━〔 ⚡ BOT INFORMATION 〕━━╮
┃
┃  🤖 BOT: PRIME MD
┃  📊 TOTAL: 200+ COMMANDS
┃  ⚠️ Use .menu <category>
┃
╰━━━━━━━━━━━━━━━━━━━━╯

` + footer();

      return await sendMenu(sock, from, m, reply, menuText);

    } catch (error) {
      console.error("[PRIME MENU EXECUTE ERROR]", error);

      // Emergency response if menu execution fails
      try {
        const chat = from || m?.chat || m?.from;

        if (sock && chat) {
          await sock.sendMessage(
            chat,
            { text: "⚠️ PRIME MD menu error. Please try again." },
            m ? { quoted: m } : {}
          );
        }
      } catch (sendError) {
        console.error("[PRIME MENU EMERGENCY ERROR]", sendError);
      }
    }
  }
};
