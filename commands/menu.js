const axios = require("axios");

const MENU_IMAGE = "https://files.catbox.moe/qmokfx.jpeg";
const BOT_NAME = "PRIME MD";
const FOOTER = "POWERED BY 𝐏Λ𝐑Λ𝐌Ξ𝐓Ξ𝐑";

// ═══════════════════════════════════════
// PRIME MD NEWSLETTER
// ═══════════════════════════════════════

const NEWSLETTER_JID = "120363431113720328@newsletterjid";
const NEWSLETTER_NAME = "PRIME MD";

function getNewsletterContext() {
  return {
    isForwarded: true,
    forwardingScore: 1,
    forwardedNewsletterMessageInfo: {
      newsletterJid: 120363431113720328@newsletterjid,
      newsletterName: PRIMEXMD,
      serverMessageId: -1,
      contentType: "UPDATE"
    }
  };
}

// ═══════════════════════════════════════
// DATE & DAY
// ═══════════════════════════════════════

function getMenuDate() {
  return new Date().toLocaleDateString("en-GB");
}

function getMenuDay() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long"
  });
}

// ═══════════════════════════════════════
// IMAGE DOWNLOADER
// ═══════════════════════════════════════

async function downloadMenuImage() {
  const response = await axios.get(MENU_IMAGE, {
    responseType: "arraybuffer",
    timeout: 30000,
    maxContentLength: 20 * 1024 * 1024,
    headers: {
      "User-Agent": "Mozilla/5.0",
      Accept: "image/*"
    }
  });

  const buffer = Buffer.from(response.data);

  if (!buffer.length) {
    throw new Error("Empty image response");
  }

  const headerType = String(
    response.headers["content-type"] || ""
  ).split(";")[0].toLowerCase();

  let mimetype = "";

  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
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
  } else if (headerType.startsWith("image/")) {
    mimetype = headerType;
  } else {
    throw new Error("Invalid image response: " + headerType);
  }

  return { buffer, mimetype };
}

// ═══════════════════════════════════════
// MENU SENDER
// ═══════════════════════════════════════

async function sendMenu(sock, from, m, reply, text) {
  let imageData = null;

  const quoted = m ? { quoted: m } : {};

  try {
    imageData = await downloadMenuImage();
  } catch (error) {
    console.error("[PRIME MENU DOWNLOAD ERROR]", error.message);
  }

  // Attempt 1: Image with forwarded newsletter
  if (imageData) {
    try {
      return await sock.sendMessage(
        from,
        {
          image: imageData.buffer,
          caption: text,
          mimetype: imageData.mimetype,
          contextInfo: getNewsletterContext()
        },
        quoted
      );
    } catch (error) {
      console.error(
        "[PRIME MENU IMAGE NEWSLETTER ERROR]",
        error.message
      );
    }

    // Attempt 2: Image without newsletter
    try {
      return await sock.sendMessage(
        from,
        {
          image: imageData.buffer,
          caption: text,
          mimetype: imageData.mimetype
        },
        quoted
      );
    } catch (error) {
      console.error("[PRIME MENU IMAGE ERROR]", error.message);
    }
  }

  // Attempt 3: Text with forwarded newsletter
  try {
    return await sock.sendMessage(
      from,
      {
        text,
        contextInfo: getNewsletterContext()
      },
      quoted
    );
  } catch (error) {
    console.error(
      "[PRIME MENU NEWSLETTER TEXT ERROR]",
      error.message
    );
  }

  // Attempt 4: Normal text
  try {
    return await sock.sendMessage(
      from,
      { text },
      quoted
    );
  } catch (error) {
    console.error("[PRIME MENU TEXT ERROR]", error.message);

    if (typeof reply === "function") {
      try {
        return await reply(text);
      } catch (replyError) {
        console.error(
          "[PRIME MENU REPLY ERROR]",
          replyError.message
        );
      }
    }
  }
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
    let reply;

    try {
      let args = [];
      let sender;
      let config;

      // Object-based loader
      if (a && a.sock) {
        ({
          sock,
          m,
          args = [],
          from,
          sender,
          reply,
          config
        } = a);
      } else {
        // Legacy loader
        sock = a;
        m = b;

        const ctx = c || {};

        args = ctx.args || [];
        from = ctx.from || m?.chat || m?.from;
        sender = ctx.sender || m?.sender;
        reply = ctx.reply || m?.reply;
        config = ctx.config;
      }

      if (!sock || !from) {
        console.error("[PRIME MENU] Missing socket or chat ID");
        return;
      }

      if (typeof reply !== "function") {
        reply = async (txt) => {
          return sock.sendMessage(
            from,
            { text: txt },
            m ? { quoted: m } : {}
          );
        };
      }

      const sub = String(args[0] || "").toLowerCase();

      const name = String(sender || "")
        .split("@")[0]
        .split(":")[0] || "User";

      // ═══════════════════════════════════
      // COMMAND REACTION
      // ═══════════════════════════════════

      if (m?.key) {
        try {
          await sock.sendMessage(from, {
            react: {
              text: "⚡",
              key: m.key
            }
          });
        } catch (error) {
          console.error(
            "[PRIME MENU REACTION ERROR]",
            error.message
          );
        }
      }

      let menuText = "";

      // ═══════════════════════════════════
      // GROUP MENU
      // ═══════════════════════════════════

      if (sub === "group") {
        menuText = header("👥 GROUP COMMANDS", name) + `

┃ ▸ .leave [confirm]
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
┃ ▸ .goodbye

` + footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      // ═══════════════════════════════════
      // MUTE MENU
      // ═══════════════════════════════════

      if (sub === "mute") {
        menuText = header("🔇 MUTE COMMANDS", name) + `

┃ ▸ .mute @user [10m]
┃ ▸ .unmute @user
┃ ▸ .mutelist
┃ ▸ .mute warn @user
┃ ▸ .mute unwarn @user
┃ ▸ .mute warnlist
┃ ▸ .mute kick on
┃ ▸ .mute kick off
┃ ▸ .mute delete on
┃ ▸ .mute delete off

` + footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      // ═══════════════════════════════════
      // MEDIA MENU
      // ═══════════════════════════════════

      if (sub === "media") {
        menuText = header("🎬 MEDIA COMMANDS", name) + `

${section("🎵 MEDIA", `┃ ▸ .media yt <link>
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

` + footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      // ═══════════════════════════════════
      // TOOLS MENU
      // ═══════════════════════════════════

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
