
const axios = require("axios");

const MENU_IMAGE = "https://files.catbox.moe/qmokfx.jpeg";
const BOT_NAME = "PRIME MD";
const FOOTER = "POWERED BY 𝐏Λ𝐑Λ𝐌Ξ𝐓Ξ𝐑";

// ═══════════════════════════════════════
// PRIME MD NEWSLETTER
// ═══════════════════════════════════════

const NEWSLETTER_JID = "120363431113720328@newsletter";
const NEWSLETTER_NAME = "PRIME MD";

const NEWSLETTER_CONTEXT = {
  isForwarded: true,
  forwardingScore: 1,
  forwardedNewsletterMessageInfo: {
    newsletterJid: "120363431113720328@newsletter",
    newsletterName: "PRIME MD",
    serverMessageId: -1,
    contentType: "UPDATE"
  }
};

// ═══════════════════════════════════════
// MENU SENDER WITH SAFE FALLBACKS
// ═══════════════════════════════════════

async function sendMenu(sock, from, m, reply, text) {
  let imageBuffer = null;

  // Download menu image
  try {
    const response = await axios.get(MENU_IMAGE, {
      responseType: "arraybuffer",
      timeout: 15000,
      maxContentLength: 20 * 1024 * 1024,
      headers: {
        "User-Agent": "Mozilla/5.0"
      }
    });

    imageBuffer = Buffer.from(response.data);

    if (!imageBuffer.length) {
      throw new Error("Empty image response");
    }
  } catch (error) {
    console.error("[PRIME MENU DOWNLOAD ERROR]", error.message);
  }

  // First attempt: image with newsletter forwarding
  if (imageBuffer) {
    try {
      return await sock.sendMessage(
        from,
        {
          image: imageBuffer,
          caption: text,
          mimetype: "image/jpeg",
          contextInfo: NEWSLETTER_CONTEXT
        },
        { quoted: m }
      );
    } catch (error) {
      console.error("[PRIME MENU FORWARDED IMAGE ERROR]", error.message);
    }

    // Second attempt: image without newsletter metadata
    try {
      return await sock.sendMessage(
        from,
        {
          image: imageBuffer,
          caption: text,
          mimetype: "image/jpeg"
        },
        { quoted: m }
      );
    } catch (error) {
      console.error("[PRIME MENU IMAGE ERROR]", error.message);
    }
  }

  // Third attempt: text with newsletter forwarding
  try {
    return await sock.sendMessage(
      from,
      {
        text,
        contextInfo: NEWSLETTER_CONTEXT
      },
      { quoted: m }
    );
  } catch (error) {
    console.error("[PRIME MENU FORWARDED TEXT ERROR]", error.message);
  }

  // Final attempt: normal text
  try {
    return await sock.sendMessage(
      from,
      { text },
      { quoted: m }
    );
  } catch (error) {
    console.error("[PRIME MENU TEXT ERROR]", error.message);

    if (typeof reply === "function") {
      try {
        return await reply(text);
      } catch (replyError) {
        console.error("[PRIME MENU REPLY ERROR]", replyError.message);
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
┃  ⚡ PREMIUM MULTI-DEVICE BOT
┃  👋 Welcome, @${name}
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
    try {
      let sock, m, args, from, sender, reply, config;

      // Object-based and legacy command loader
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
        reply = async (txt) =>
          sock.sendMessage(
            from,
            { text: txt },
            { quoted: m }
          );
      }

      const sub = String(args[0] || "").toLowerCase();

      const name = String(sender || "")
        .split("@")[0]
        .split(":")[0] || "User";

      let menuText = "";

      // ═══════════════════════════════════
      // GROUP MENU
      // ═══════════════════════════════════

      if (sub === "group") {
        menuText = header("👥 GROUP COMMANDS", name) + `

┃ ▸ .leave [confirm]
┃ ▸ .lock / .unlock
┃ ▸ .open / .close
┃ ▸ .promote @user
┃ ▸ .tagall [text]
┃ ▸ .revoke [confirm]
┃ ▸ .setname <name>
┃ ▸ .setdesc <text>
┃ ▸ .setgcpfp
┃ ▸ .statusmode warn/kick/delete/off
┃ ▸ .welcome
┃ ▸ .goodbye

` + footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      // ═══════════════════════════════════
      // MUTE MENU
      // ═══════════════════════════════════

      if (sub === "mute") {
        menuText = header("🔇 MUTE COMMANDS • 8", name) + `

┃ ▸ .mute @user [10m]
┃ ▸ .unmute @user
┃ ▸ .mutelist
┃ ▸ .mute warn @user
┃ ▸ .mute unwarn @user
┃ ▸ .mute warnlist
┃ ▸ .mute kick on/off
┃ ▸ .mute delete on/off

` + footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      // ═══════════════════════════════════
      // MEDIA MENU
      // ═══════════════════════════════════

      if (sub === "media") {
        menuText = header("🎬 MEDIA COMMANDS", name) + `

${section("🎵 MEDIA • 20", `┃ ▸ .media yt / ytmp3 <link>
┃ ▸ .media tiktok <link>
┃ ▸ .media ig / fb / twitter <link>
┃ ▸ .media song <name>
┃ ▸ .media image / wallpaper <name>
┃ ▸ .media sticker / toimg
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

` + footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      // ═══════════════════════════════════
      // TOOLS MENU
      // ═══════════════════════════════════

      if (sub === "tools") {
        menuText = header("🛠️ TOOLS COMMANDS • 30", name) + `

┃ ▸ .tools qr <text>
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
┃ ▸ .tools sticker / toimg / download / poll

` + footer();

        return await sendMenu(sock, from, m, reply, menuText);
      }

      // ═══════════════════════════════════
      // OWNER MENU
      // ═══════════════════════════════════

      if (sub === "owner") {
        menuText = header("👑 OWNER COMMANDS", name) + `

${section("⚙️ OWNER CONTROL", `┃ ▸ .owner help
┃ ▸ .owner restart / shutdown / ping / uptime
┃ ▸ .owner mode public/private
┃ ▸ .owner broadcast / bgroup / bstatus
┃ ▸ .owner setpp / setbio / setname / setprefix
┃ ▸ .owner block / unblock / ban / unban / banlist
┃ ▸ .owner join <link> / leave / allgroups / invite
┃ ▸ .owner del / eval / exec / getsession / pair
┃ ▸ .owner autoread / autostatus on/off
┃ ▸ .owner stats / sendto / getpp / check / backup
┃ ▸ .owner setowner / listowner / clearcache / status`)}

${section("🔐 PRIVACY & ACCESS", `┃ ▸ .private
┃ ▸ .public
┃ ▸ .modest
┃ ▸ .mode public/private/modest
┃ ▸ .setpp
┃ ▸ .addsudo @user
┃ ▸ .desudo @user
┃ ▸ .listsudo
┃ ▸ .ownerprivacy show
┃ ▸ .ownerprivacy setup private/public/max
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

${section("👥 GROUP • 14", `┃ ▸ .leave [confirm]
┃ ▸ .lock / .unlock
┃ ▸ .open / .close
┃ ▸ .promote @user
┃ ▸ .tagall [text]
┃ ▸ .revoke [confirm]
┃ ▸ .setname <name>
┃ ▸ .setdesc <text>
┃ ▸ .setgcpfp
┃ ▸ .statusmode warn/kick/delete/off
┃ ▸ .welcome
┃ ▸ .goodbye`)}

${section("🔇 MUTE • 8", `┃ ▸ .mute @user [10m]
┃ ▸ .unmute @user
┃ ▸ .mutelist
┃ ▸ .mute warn @user
┃ ▸ .mute unwarn @user
┃ ▸ .mute warnlist
┃ ▸ .mute kick on/off
┃ ▸ .mute delete on/off`)}

${section("🎬 MEDIA • 20", `┃ ▸ .media yt / ytmp3 <link>
┃ ▸ .media tiktok <link>
┃ ▸ .media ig / fb / twitter <link>
┃ ▸ .media song <name>
┃ ▸ .media image / wallpaper <name>
┃ ▸ .media sticker / toimg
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
