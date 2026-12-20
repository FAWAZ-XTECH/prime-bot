const axios = require("axios");

const MENU_VIDEO = "https://files.catbox.moe/2trg1n.mp4";
const BOT_NAME = "PRIME MD";
const FOOTER = "POWERED BY FACELESS TECH";

// Video on top + menu text as caption
async function sendMenu(sock, from, m, reply, text) {
  try {
    const r = await axios.get(MENU_VIDEO, {
      responseType: "arraybuffer",
      timeout: 20000,
      headers: { "User-Agent": "Mozilla/5.0" },
      maxContentLength: 30 * 1024 * 1024
    });

    await sock.sendMessage(
      from,
      {
        video: Buffer.from(r.data),
        caption: text,
        gifPlayback: true,
        mimetype: "video/mp4"
      },
      { quoted: m }
    );
  } catch (e) {
    console.log("[PRIME MD MENU VIDEO FAIL]", e.message);
    await reply(text);
  }
}

function header(title) {
  return `┏━━━━━━━━━━━━━━━━━❍
┃ ${title}
┃ ✧ *${BOT_NAME}*
┗━━━━━━━━━━━━━━━━━❍`;
}

module.exports = {
  name: "menu",
  aliases: ["help", "commands", "all", "list"],
  desc: "Show PRIME MD commands",
  category: "Main",
  ownerOnly: false,

  execute: async (a, b, c) => {
    let sock, m, args, from, sender, reply, config;

    // Support object-based and legacy command loaders
    if (a && a.sock) {
      ({ sock, m, args = [], from, sender, reply, config } = a);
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

    if (!sock || !from) return;

    if (!reply) {
      reply = async (txt) =>
        sock.sendMessage(from, { text: txt }, { quoted: m });
    }

    const sub = String(args[0] || "").toLowerCase();
    const name = String(sender || "")
      .split("@")[0]
      .split(":")[0] || "User";

    // GROUP MENU
    if (sub === "group") {
      return sendMenu(sock, from, m, reply, `${header("👥 GROUP MENU")}

┃ ├╼⟡ .leave [confirm] - Bot leaves
┃ ├╼⟡ .lock - Lock group
┃ ├╼⟡ .unlock - Unlock group
┃ ├╼⟡ .open - Open group
┃ ├╼⟡ .close - Close group
┃ ├╼⟡ .promote @user - Make admin
┃ ├╼⟡ .tagall [text] - Tag all
┃ ├╼⟡ .revoke [confirm] - New link
┃ ├╼⟡ .setname <name> - Group name
┃ ├╼⟡ .setdesc <text> - Group description
┃ ├╼⟡ .setgcpfp - Group picture
┃ ├╼⟡ .statusmode warn/kick/delete/off
┃ ├╼⟡ .welcome - Auto welcome info
┃ └╼⟡ .goodbye - Auto goodbye info
┗━━━━━━━━━━━━━━━━━❍

${FOOTER}`);
    }

    // MUTE MENU
    if (sub === "mute") {
      return sendMenu(sock, from, m, reply, `${header("🔇 MUTE MENU - 8")}

┃ ├╼⟡ .mute @user [10m] - Mute
┃ ├╼⟡ .unmute @user - Unmute
┃ ├╼⟡ .mutelist - See muted
┃ ├╼⟡ .mute warn @user - Warn
┃ ├╼⟡ .mute unwarn @user - Clear warns
┃ ├╼⟡ .mute warnlist - See warns
┃ ├╼⟡ .mute kick on/off - Auto kick
┃ └╼⟡ .mute delete on/off - Delete muted msgs
┗━━━━━━━━━━━━━━━━━❍

${FOOTER}`);
    }

    // MEDIA MENU
    if (sub === "media") {
      return sendMenu(sock, from, m, reply, `${header("🎬 MEDIA MENU")}

┃ *MEDIA - 20*
┃ ├╼⟡ .media yt <link> - YouTube video
┃ ├╼⟡ .media ytmp3 <link> - YouTube audio
┃ ├╼⟡ .media tiktok <link> - TikTok
┃ ├╼⟡ .media ig <link> - Instagram
┃ ├╼⟡ .media fb <link> - Facebook
┃ ├╼⟡ .media twitter <link> - Twitter
┃ ├╼⟡ .media song <name> - Song
┃ ├╼⟡ .media image <name> - Image
┃ ├╼⟡ .media wallpaper <name> - Wallpaper
┃ ├╼⟡ .media sticker - Image to sticker
┃ ├╼⟡ .media toimg - Sticker to image
┃ ├╼⟡ .media tovideo - Sticker to video
┃ ├╼⟡ .media toaudio - Video to audio
┃ ├╼⟡ .media tovoice - Audio to voice note
┃ ├╼⟡ .media meme <text> - Meme
┃ ├╼⟡ .media gif <name> - GIF
┃ ├╼⟡ .media mp3 <link> - MP3
┃ ├╼⟡ .media mp4 <link> - MP4
┃ ├╼⟡ .media qr <text> - QR
┃ └╼⟡ .media screenshot <link> - Screenshot
┃
┃ *STICKER - 30*
┃ ├╼⟡ .sticker - Reply image = sticker
┃ ├╼⟡ .sticker cat / dog / anime / waifu
┃ ├╼⟡ .sticker happy / sad / love / angry
┃ ├╼⟡ .sticker hug / pat / dance / hello / bye
┃ └╼⟡ .sticker meme / funny / cool / fire / random
┃
┃ *VIDEO - 30*
┃ ├╼⟡ .video funny / cat / dog / anime
┃ ├╼⟡ .video nature / space / ocean / city
┃ ├╼⟡ .video football / dance / music / love
┃ ├╼⟡ .video search <name>
┃ └╼⟡ .video random
┃
┃ *REACTION - 30*
┃ ├╼⟡ .reaction hug @user
┃ ├╼⟡ .reaction pat / poke / dance @user
┃ └╼⟡ .reaction laugh / cry / love @user
┗━━━━━━━━━━━━━━━━━❍

${FOOTER}`);
    }

    // TOOLS MENU
    if (sub === "tools") {
      return sendMenu(sock, from, m, reply, `${header("🛠️ TOOLS MENU - 30")}

┃ ├╼⟡ .tools qr <text> - Make QR
┃ ├╼⟡ .tools shorten <link> - Short link
┃ ├╼⟡ .tools translate <text> - Translate
┃ ├╼⟡ .tools calc 2+2 - Calculator
┃ ├╼⟡ .tools weather Lagos - Weather
┃ ├╼⟡ .tools screenshot <link> - Screenshot
┃ ├╼⟡ .tools whois <domain> - Domain info
┃ ├╼⟡ .tools ip <ip> - IP info
┃ ├╼⟡ .tools password - Random password
┃ ├╼⟡ .tools uuid - Random UUID
┃ ├╼⟡ .tools base64 <text> - Encode
┃ ├╼⟡ .tools unbase64 <code> - Decode
┃ ├╼⟡ .tools binary <text> - To binary
┃ ├╼⟡ .tools reverse <text> - Reverse
┃ ├╼⟡ .tools upper <text> - UPPERCASE
┃ ├╼⟡ .tools lower <text> - lowercase
┃ ├╼⟡ .tools count <text> - Count chars
┃ ├╼⟡ .tools time - Current time
┃ ├╼⟡ .tools date - Current date
┃ ├╼⟡ .tools currency 100 USD to NGN
┃ ├╼⟡ .tools dictionary <word>
┃ ├╼⟡ .tools bible John 3:16
┃ ├╼⟡ .tools news - Latest news
┃ ├╼⟡ .tools joke - Joke
┃ ├╼⟡ .tools quote - Quote
┃ ├╼⟡ .tools meme - Meme
┃ ├╼⟡ .tools sticker - Image to sticker
┃ ├╼⟡ .tools toimg - Sticker to image
┃ ├╼⟡ .tools download <link>
┃ └╼⟡ .tools poll <q> | Opt1 | Opt2
┗━━━━━━━━━━━━━━━━━❍

${FOOTER}`);
    }

    // OWNER MENU
    if (sub === "owner") {
      return sendMenu(sock, from, m, reply, `${header("👑 OWNER MENU - 40")}

┃ ├╼⟡ .owner restart / shutdown / ping / uptime
┃ ├╼⟡ .owner mode public/private
┃ ├╼⟡ .owner broadcast / bgroup / bstatus
┃ ├╼⟡ .owner setpp / setbio / setname / setprefix
┃ ├╼⟡ .owner block / unblock / ban / unban / banlist
┃ ├╼⟡ .owner join <link> / leave / allgroups / invite
┃ ├╼⟡ .owner del / eval / exec / getsession / pair
┃ ├╼⟡ .owner autoread / autostatus on/off
┃ ├╼⟡ .owner stats / sendto / getpp / check / backup
┃ ├╼⟡ .owner setowner / listowner / clearcache / status
┃ ├╼⟡ .private - Owner only
┃ ├╼⟡ .public - Everybody can use bot
┃ ├╼⟡ .modest - Groups only
┃ ├╼⟡ .mode public/private/modest
┃ ├╼⟡ .setpp - Set bot picture
┃ ├╼⟡ .addsudo @user - Add sudo
┃ ├╼⟡ .desudo @user - Remove sudo
┃ ├╼⟡ .listsudo - List sudo
┃ ├╼⟡ .ownerprivacy show - Privacy settings
┃ ├╼⟡ .ownerprivacy setup private/public/max
┃ └╼⟡ .ownerprivacy allow 234...
┗━━━━━━━━━━━━━━━━━❍

${FOOTER}`);
    }

    // MAIN MENU
    return sendMenu(sock, from, m, reply, `┏━━━━━━━━━━━━━━━━━❍
┃ 🤖 *PRIME MD - MAIN MENU*
┃ ✧ *PREMIUM WHATSAPP BOT*
┃ 👋 Hi @${name}
┗━━━━━━━━━━━━━━━━━❍
┃
┃ *📋 MAIN*
┃ ├╼⟡ .menu - Main menu
┃ ├╼⟡ .menu group - Group menu
┃ ├╼⟡ .menu mute - Mute menu
┃ ├╼⟡ .menu media - Media menu
┃ ├╼⟡ .menu tools - Tools menu
┃ └╼⟡ .menu owner - Owner menu
┃
┃ *👥 GROUP - 14*
┃ ├╼⟡ .leave [confirm]
┃ ├╼⟡ .lock / .unlock
┃ ├╼⟡ .open / .close
┃ ├╼⟡ .promote @user
┃ ├╼⟡ .tagall [text]
┃ ├╼⟡ .revoke [confirm]
┃ ├╼⟡ .setname <name>
┃ ├╼⟡ .setdesc <text>
┃ ├╼⟡ .setgcpfp
┃ ├╼⟡ .statusmode warn/kick/delete/off
┃ ├╼⟡ .welcome
┃ └╼⟡ .goodbye
┃
┃ *🔇 MUTE - 8*
┃ ├╼⟡ .mute @user [10m]
┃ ├╼⟡ .unmute @user
┃ ├╼⟡ .mutelist
┃ ├╼⟡ .mute warn @user
┃ ├╼⟡ .mute unwarn @user
┃ ├╼⟡ .mute warnlist
┃ ├╼⟡ .mute kick on/off
┃ └╼⟡ .mute delete on/off
┃
┃ *🎬 MEDIA - 20*
┃ ├╼⟡ .media yt / ytmp3 <link>
┃ ├╼⟡ .media tiktok <link>
┃ ├╼⟡ .media ig / fb / twitter <link>
┃ ├╼⟡ .media song <name>
┃ ├╼⟡ .media image / wallpaper <name>
┃ ├╼⟡ .media sticker / toimg
┃ ├╼⟡ .media tovideo / toaudio / tovoice
┃ ├╼⟡ .media meme <text>
┃ ├╼⟡ .media gif <name>
┃ ├╼⟡ .media mp3 / mp4 <link>
┃ ├╼⟡ .media qr <text>
┃ └╼⟡ .media screenshot <link>
┃
┃ *😎 STICKER - 30*
┃ ├╼⟡ .sticker - Reply image
┃ ├╼⟡ .sticker meme / cat / dog / anime / waifu
┃ ├╼⟡ .sticker happy / sad / love / angry
┃ ├╼⟡ .sticker hug / pat / dance / hello / bye
┃ ├╼⟡ .sticker goodmorning / goodnight / birthday
┃ └╼⟡ .sticker funny / cool / fire / crown / food / random
┃
┃ *🎬 VIDEO - 30*
┃ ├╼⟡ .video funny / cat / dog / anime / nature
┃ ├╼⟡ .video space / ocean / city / football / dance
┃ ├╼⟡ .video music / motivation / love / sad / happy
┃ ├╼⟡ .video car / bike / food / gaming / tech
┃ ├╼⟡ .video science / animal / baby / wedding
┃ ├╼⟡ .video travel / workout / cooking / magic
┃ ├╼⟡ .video search <name>
┃ └╼⟡ .video random
┃
┃ *😀 REACTION - 30*
┃ ├╼⟡ .reaction hug / pat / poke / highfive
┃ ├╼⟡ .reaction wave / dance / laugh / cry / angry
┃ ├╼⟡ .reaction smile / wink / clap / cheer / love
┃ ├╼⟡ .reaction hello / bye / goodmorning / goodnight
┃ └╼⟡ .reaction birthday / sorry / thankyou / slap / bonk
┃
┃ *🛠️ TOOLS - 30*
┃ ├╼⟡ .tools qr <text>
┃ ├╼⟡ .tools shorten <link>
┃ ├╼⟡ .tools translate <text>
┃ ├╼⟡ .tools calc 2+2
┃ ├╼⟡ .tools weather Lagos
┃ ├╼⟡ .tools screenshot <link>
┃ ├╼⟡ .tools whois <domain> / ip <ip>
┃ ├╼⟡ .tools password / uuid
┃ ├╼⟡ .tools base64 / unbase64 / binary
┃ ├╼⟡ .tools reverse / upper / lower / count
┃ ├╼⟡ .tools time / date / currency
┃ ├╼⟡ .tools dictionary / bible
┃ ├╼⟡ .tools joke / quote / meme / news
┃ └╼⟡ .tools sticker / toimg / download / poll
┃
┃ *👑 OWNER - 40 + PRIVACY*
┃ ├╼⟡ .owner help
┃ ├╼⟡ .private / .public / .modest / .mode
┃ ├╼⟡ .setpp
┃ ├╼⟡ .addsudo / .desudo / .listsudo
┃ └╼⟡ .ownerprivacy show / setup
┃
┗━━━━━━━━━━━━━━━━━❍
┃ ⚠️ Type .menu <category> for full list
┃ ✅ TOTAL = 200+ COMMANDS
┗━━━━━━━━━━━━━━━━━❍
┃ *PRIME MD*
┃ *${FOOTER}*
┗━━━━━━━━━━━━━━━━━❍`);
  }
};
