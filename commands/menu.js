// ═══════════════════════════════════════════════════════════
//  PRIME MD — PREMIUM MENU SYSTEM
//  Version: 2.0.0
//  Developer: PARAMETER
// ═══════════════════════════════════════════════════════════

const axios = require("axios");

const MENU_VIDEO = "https://files.catbox.moe/qmokfx.jpeg";
const BOT_NAME = "PRIME MD";
const OWNER_NAME = "PARAMETER";
const FOOTER = "POWERED BY PARAMETER";

async function sendMenu(sock, from, m, reply, text) {
  try {
    const response = await axios.get(MENU_VIDEO, {
      responseType: "arraybuffer",
      timeout: 20000,
      headers: { "User-Agent": "Mozilla/5.0" }
    });

    const buffer = Buffer.from(response.data);

    await sock.sendMessage(from, {
      video: buffer,
      caption: text,
      gifPlayback: true,
      mimetype: "video/mp4"
    }, { quoted: m });

  } catch (error) {
    console.error("[PRIME MD MENU]", error.message);
    await reply(text);
  }
}

const header = (title, emoji = "✦") => `
╭━━━━━━━━━━━━━━━━━━━━━━╮
┃  ${emoji} *${BOT_NAME}*
┃  ${title}
╰━━━━━━━━━━━━━━━━━━━━━━╯
`;

const footer = `
╭━━━━━━━━━━━━━━━━━━━━━━╮
┃  ${FOOTER}
╰━━━━━━━━━━━━━━━━━━━━━━╯`;

const line = (command, description) =>
  `┃ ├➤ ${command} ${description}`;

const end = "┃ └━━━━━━━━━━━━━━━━━━";

module.exports = {
  name: "menu",
  aliases: ["help", "commands", "all", "list"],
  desc: "Display PRIME MD command menu",
  category: "Main",
  ownerOnly: false,

  execute: async (a, b, c) => {
    let sock, m, args, from, sender, reply, config;

    // Support both object-based and positional command loaders.
    if (a && a.sock) {
      ({ sock, m, args = [], from, sender, reply, config } = a);
    } else {
      sock = a;
      m = b;
      const ctx = c || {};

      args = ctx.args || [];
      from = ctx.from || m?.chat || m?.from;
      sender = ctx.sender || m?.sender;
      reply = ctx.reply;
      config = ctx.config;
    }

    if (!sock || !from) return;

    if (!reply) {
      reply = async text =>
        sock.sendMessage(from, { text }, { quoted: m });
    }

    const sub = String(args[0] || "").toLowerCase();
    const name = String(sender || "")
      .split("@")[0]
      .split(":")[0] || "User";

    // ═══════════════════════════════════════════════════════
    // GROUP MENU
    // ═══════════════════════════════════════════════════════

    if (sub === "group") {
      return sendMenu(sock, from, m, reply, `
${header("GROUP MANAGEMENT", "👥")}
┃
┃  *GROUP COMMANDS*
${line(".leave [confirm]", "Leave group")}
${line(".lock", "Lock group")}
${line(".unlock", "Unlock group")}
${line(".open", "Open group")}
${line(".close", "Close group")}
${line(".promote @user", "Promote member")}
${line(".tagall [text]", "Tag all members")}
${line(".revoke [confirm]", "Reset group link")}
${line(".setname <name>", "Change group name")}
${line(".setdesc <text>", "Change description")}
${line(".setgcpfp", "Change group picture")}
${line(".statusmode", "Configure status protection")}
${line(".welcome", "Welcome settings")}
${line(".goodbye", "Goodbye settings")}
${end}
${footer}`);
    }

    // ═══════════════════════════════════════════════════════
    // MUTE MENU
    // ═══════════════════════════════════════════════════════

    if (sub === "mute") {
      return sendMenu(sock, from, m, reply, `
${header("MUTE MANAGEMENT", "🔇")}
┃
┃  *MUTE COMMANDS*
${line(".mute @user [10m]", "Mute member")}
${line(".unmute @user", "Unmute member")}
${line(".mutelist", "View muted members")}
${line(".mute warn @user", "Give warning")}
${line(".mute unwarn @user", "Clear warnings")}
${line(".mute warnlist", "View warning list")}
${line(".mute kick on/off", "Enable mute kick")}
${line(".mute delete on/off", "Delete muted messages")}
${end}
${footer}`);
    }

    // ═══════════════════════════════════════════════════════
    // MEDIA MENU
    // ═══════════════════════════════════════════════════════

    if (sub === "media") {
      return sendMenu(sock, from, m, reply, `
${header("MEDIA CENTER", "🎬")}
┃
┃  *DOWNLOADS*
${line(".media yt <link>", "YouTube video")}
${line(".media ytmp3 <link>", "YouTube audio")}
${line(".media tiktok <link>", "TikTok download")}
${line(".media ig <link>", "Instagram download")}
${line(".media fb <link>", "Facebook download")}
${line(".media twitter <link>", "Twitter download")}
${line(".media song <name>", "Search songs")}
${line(".media image <name>", "Search images")}
${line(".media wallpaper <name>", "Find wallpapers")}
${line(".media mp3 <link>", "MP3 download")}
${line(".media mp4 <link>", "MP4 download")}
${line(".media gif <name>", "Search GIF")}
┃
┃  *MEDIA CONVERSION*
${line(".media sticker", "Image to sticker")}
${line(".media toimg", "Sticker to image")}
${line(".media tovideo", "Sticker to video")}
${line(".media toaudio", "Video to audio")}
${line(".media tovoice", "Audio to voice note")}
${line(".media meme <text>", "Create meme")}
${line(".media qr <text>", "Generate QR")}
${line(".media screenshot <link>", "Website screenshot")}
${end}
${footer}`);
    }

    // ═══════════════════════════════════════════════════════
    // TOOLS MENU
    // ═══════════════════════════════════════════════════════

    if (sub === "tools") {
      return sendMenu(sock, from, m, reply, `
${header("UTILITY TOOLS", "🛠️")}
┃
┃  *GENERAL TOOLS*
${line(".tools qr <text>", "QR generator")}
${line(".tools shorten <link>", "URL shortener")}
${line(".tools translate <text>", "Translator")}
${line(".tools calc 2+2", "Calculator")}
${line(".tools weather Lagos", "Weather information")}
${line(".tools screenshot <link>", "Website screenshot")}
${line(".tools whois <domain>", "Domain information")}
${line(".tools ip <ip>", "IP information")}
${line(".tools password", "Password generator")}
${line(".tools uuid", "UUID generator")}
┃
┃  *TEXT UTILITIES*
${line(".tools base64 <text>", "Encode text")}
${line(".tools unbase64 <code>", "Decode text")}
${line(".tools binary <text>", "Binary converter")}
${line(".tools reverse <text>", "Reverse text")}
${line(".tools upper <text>", "Uppercase")}
${line(".tools lower <text>", "Lowercase")}
${line(".tools count <text>", "Count characters")}
┃
┃  *INFORMATION*
${line(".tools time", "Current time")}
${line(".tools date", "Current date")}
${line(".tools currency", "Currency conversion")}
${line(".tools dictionary <word>", "Word definition")}
${line(".tools bible John 3:16", "Bible verse")}
${line(".tools news", "Latest news")}
${line(".tools joke", "Random joke")}
${line(".tools quote", "Inspirational quote")}
${line(".tools meme", "Random meme")}
${line(".tools poll", "Create a poll")}
${end}
${footer}`);
    }

    // ═══════════════════════════════════════════════════════
    // OWNER MENU
    // ═══════════════════════════════════════════════════════

    if (sub === "owner") {
      return sendMenu(sock, from, m, reply, `
${header("OWNER CONTROL PANEL", "👑")}
┃
┃  *BOT MANAGEMENT*
${line(".owner restart", "Restart bot")}
${line(".owner shutdown", "Shutdown bot")}
${line(".owner ping", "Check response")}
${line(".owner uptime", "Bot uptime")}
${line(".owner mode", "Change bot mode")}
${line(".owner stats", "Bot statistics")}
${line(".owner backup", "Backup data")}
${line(".owner clearcache", "Clear cache")}
┃
┃  *BROADCAST & PROFILE*
${line(".owner broadcast", "Broadcast message")}
${line(".owner bgroup", "Broadcast to groups")}
${line(".owner bstatus", "Broadcast status")}
${line(".owner setpp", "Change profile picture")}
${line(".owner setbio", "Change biography")}
${line(".owner setname", "Change bot name")}
${line(".owner setprefix", "Change prefix")}
┃
┃  *SECURITY & ACCESS*
${line(".owner block", "Block user")}
${line(".owner unblock", "Unblock user")}
${line(".owner ban", "Ban user")}
${line(".owner unban", "Unban user")}
${line(".owner banlist", "View ban list")}
${line(".addsudo @user", "Add sudo")}
${line(".desudo @user", "Remove sudo")}
${line(".listsudo", "View sudo members")}
${line(".setowner", "Configure owner")}
┃
┃  *SESSION & GROUPS*
${line(".owner join <link>", "Join group")}
${line(".owner leave", "Leave group")}
${line(".owner allgroups", "List groups")}
${line(".owner invite", "Invite information")}
${line(".owner getsession", "Session management")}
${line(".owner pair", "Pairing information")}
┃
┃  *PRIVACY*
${line(".private", "Private mode")}
${line(".public", "Public mode")}
${line(".modest", "Group-only mode")}
${line(".ownerprivacy show", "Privacy settings")}
${line(".ownerprivacy setup", "Configure privacy")}
${line(".ownerprivacy allow", "Allow DM")}
${end}
${footer}`);
    }

    // ═══════════════════════════════════════════════════════
    // MAIN MENU
    // ═══════════════════════════════════════════════════════

    const menu = `
╭━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃  ⚡ *${BOT_NAME}*
┃  👋 Welcome, @${name}
┃  🚀 Premium WhatsApp Bot
┃  👑 Developer: ${OWNER_NAME}
╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯

┏━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃       *MAIN NAVIGATION*
┗━━━━━━━━━━━━━━━━━━━━━━━━━━┛
┃
${line(".menu", "Main menu")}
${line(".menu group", "Group commands")}
${line(".menu mute", "Mute commands")}
${line(".menu media", "Media center")}
${line(".menu tools", "Utility tools")}
${line(".menu owner", "Owner control panel")}
┃
┏━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃       *GROUP MANAGEMENT*
┗━━━━━━━━━━━━━━━━━━━━━━━━━━┛
┃
${line(".leave [confirm]", "Leave group")}
${line(".lock / .unlock", "Group restrictions")}
${line(".open / .close", "Group permissions")}
${line(".promote @user", "Promote member")}
${line(".tagall [text]", "Tag all members")}
${line(".revoke", "Reset group link")}
${line(".setname / .setdesc", "Group settings")}
${line(".setgcpfp", "Group profile picture")}
${line(".statusmode", "Status protection")}
${line(".welcome / .goodbye", "Member greetings")}
┃
┏━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃         *MUTE SYSTEM*
┗━━━━━━━━━━━━━━━━━━━━━━━━━━┛
┃
${line(".mute @user [10m]", "Mute member")}
${line(".unmute @user", "Unmute member")}
${line(".mutelist", "Muted members")}
${line(".mute warn", "Warning system")}
${line(".mute unwarn", "Clear warnings")}
${line(".mute warnlist", "Warning records")}
${line(".mute kick on/off", "Automatic kick")}
${line(".mute delete on/off", "Message deletion")}
┃
┏━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃          *MEDIA HUB*
┗━━━━━━━━━━━━━━━━━━━━━━━━━━┛
┃
${line(".media yt / ytmp3", "YouTube downloads")}
${line(".media tiktok", "TikTok downloads")}
${line(".media ig / fb", "Social media downloads")}
${line(".media twitter", "Twitter downloads")}
${line(".media song <name>", "Song search")}
${line(".media image <name>", "Image search")}
${line(".media wallpaper", "Wallpapers")}
${line(".media sticker", "Image to sticker")}
${line(".media toimg", "Sticker to image")}
${line(".media tovideo", "Sticker to video")}
${line(".media toaudio", "Video to audio")}
${line(".media tovoice", "Voice conversion")}
${line(".media meme <text>", "Meme generator")}
${line(".media gif <name>", "GIF search")}
${line(".media mp3 / mp4", "Media conversion")}
${line(".media qr <text>", "QR generator")}
${line(".media screenshot", "Website screenshot")}
┃
┏━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃        *STICKER STUDIO*
┗━━━━━━━━━━━━━━━━━━━━━━━━━━┛
┃
${line(".sticker", "Convert image to sticker")}
${line(".sticker cat / dog", "Animal stickers")}
${line(".sticker anime / waifu", "Anime stickers")}
${line(".sticker happy / sad", "Emotion stickers")}
${line(".sticker love / angry", "Reaction stickers")}
${line(".sticker hug / pat / dance", "Action stickers")}
${line(".sticker hello / bye", "Greeting stickers")}
${line(".sticker meme / funny", "Meme stickers")}
${line(".sticker cool / fire / crown", "Special stickers")}
${line(".sticker random", "Random sticker")}
┃
┏━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃         *VIDEO HUB*
┗━━━━━━━━━━━━━━━━━━━━━━━━━━┛
┃
${line(".video funny / cat / dog", "Funny videos")}
${line(".video anime / nature", "Entertainment")}
${line(".video space / ocean / city", "Nature videos")}
${line(".video football / dance", "Sports and dance")}
${line(".video music / motivation", "Music and motivation")}
${line(".video love / sad / happy", "Emotion videos")}
${line(".video car / bike / gaming", "Lifestyle videos")}
${line(".video science / tech", "Technology videos")}
${line(".video travel / cooking", "Lifestyle")}
${line(".video search <name>", "Search videos")}
${line(".video random", "Random video")}
┃
┏━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃        *REACTION HUB*
┗━━━━━━━━━━━━━━━━━━━━━━━━━━┛
┃
${line(".reaction hug @user", "Send a hug")}
${line(".reaction pat / poke", "Friendly reactions")}
${line(".reaction highfive / wave", "Social reactions")}
${line(".reaction dance / laugh", "Funny reactions")}
${line(".reaction cry / angry", "Emotions")}
${line(".reaction smile / wink", "Expressions")}
${line(".reaction clap / cheer", "Celebrations")}
${line(".reaction love / hello", "Friendly actions")}
${line(".reaction bye / sorry", "Social messages")}
${line(".reaction birthday", "Birthday reaction")}
┃
┏━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃         *TOOLS CENTER*
┗━━━━━━━━━━━━━━━━━━━━━━━━━━┛
┃
${line(".tools qr <text>", "QR generator")}
${line(".tools shorten <link>", "URL shortener")}
${line(".tools translate <text>", "Translation")}
${line(".tools calc <math>", "Calculator")}
${line(".tools weather <city>", "Weather")}
${line(".tools screenshot <link>", "Screenshot")}
${line(".tools whois <domain>", "Domain lookup")}
${line(".tools ip <address>", "IP lookup")}
${line(".tools password / uuid", "Generators")}
${line(".tools base64 / unbase64", "Text encoding")}
${line(".tools binary / reverse", "Text conversion")}
${line(".tools upper / lower / count", "Text utilities")}
${line(".tools time / date", "Date and time")}
${line(".tools currency", "Currency converter")}
${line(".tools dictionary", "Dictionary")}
${line(".tools bible", "Bible verses")}
${line(".tools news / joke / quote", "Information")}
${line(".tools meme / sticker / toimg", "Media tools")}
${line(".tools download / poll", "Extra utilities")}
┃
┏━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃       *OWNER CONTROL*
┗━━━━━━━━━━━━━━━━━━━━━━━━━━┛
┃
${line(".owner help", "Owner command guide")}
${line(".private / .public", "Bot visibility")}
${line(".modest / .mode", "Bot operating mode")}
${line(".setpp", "Change bot picture")}
${line(".addsudo / .desudo", "Sudo management")}
${line(".listsudo", "Sudo list")}
${line(".ownerprivacy show", "Privacy information")}
${line(".ownerprivacy setup", "Privacy configuration")}
┃
╭━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃  💎 *PRIME MD EXPERIENCE*
┃
┃  📌 Use .menu followed by a category
┃  📌 Example: .menu group
┃  📌 Example: .menu media
┃
┃  ⚡ *YOUR BOT. YOUR CONTROL.*
┃  👑 *${OWNER_NAME}*
┃  ${FOOTER}
╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯
`;

    return sendMenu(sock, from, m, reply, menu);
  }
};
┃ ├╼⟡ .tools sticker / toimg / download / poll
┃ └╼⟡ .tools list - Full list
┃
┃ *👑 OWNER - 40 + PRIVACY*
┃ ├╼⟡ .owner help - All 40 owner cmds
┃ ├╼⟡ .private / .public / .modest / .mode
┃ ├╼⟡ .setpp - Set bot pic
┃ ├╼⟡ .addsudo / .desudo / .listsudo / .sudo
┃ ├╼⟡ .ownerprivacy show - Privacy
┃ └╼⟡ .ownerprivacy setup private - Go private
┗━━━━━━━━━━━━━━━━━❍
┃ ⚠️ Type .menu <category> for full list
┃ ✅ TOTAL = 200+ CMDS
┗━━━━━━━━━━━━━━━━━❍
┃ *PARAMETER*
┗━━━━━━━━━━━━━━━━━❍
POWER BY PARAMETER`);
  }
};
