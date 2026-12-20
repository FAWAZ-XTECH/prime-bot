
// ═══════════════════════════════════════════
//  PRIME MD - PREMIUM MENU SYSTEM
//  Developer: PARAMETER
// ═══════════════════════════════════════════

const BOT = "PRIME MD";
const OWNER = "FAWAZ-XTECH";
const REPO = "https://github.com/FAWAZ-XTECH/prime-bot";
const VERSION = "v3.0.0";
const PFP = "https://files.catbox.moe/qmokfx.jpeg";

async function sendMenu(sock, from, m, caption, reply) {
  try {
    return await sock.sendMessage(from, {
      image: { url: PFP },
      caption
    }, m ? { quoted: m } : {});
  } catch (e) {
    console.error("[PRIME MD MENU]", e.message);
    if (reply) return reply(caption);
    return sock.sendMessage(from, { text: caption });
  }
}

function header(title) {
  return `╭─── ❰ ${title} ❱ ───╮\n`;
}

function footer() {
  return `\n╰──────────────────╯\n⚡ ${BOT} | ${OWNER}`;
}

function section(num, emoji, title, lines) {
  let t = `\n${emoji} *${num}. ${title}*\n`;
  t += `──────────────────\n`;
  lines.forEach(l => t += `  ▸ ${l}\n`);
  return t;
}

module.exports = {
  name: "menu",
  aliases: ["help", "cmds", "commands", "list", "allmenu", "m"],
  category: "general",
  desc: "Premium menu with PFP",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute(a, b, c) {
    let sock, m, from, args, sender, reply, prefix;

    // Object-based loader
    if (a && typeof a === "object" && a.sock) {
      ({ sock, m, from, args = [], sender, reply, prefix } = a);
    } else {
      // Positional loader
      sock = a;
      m = b;
      const ctx = c || {};

      from = ctx.from || m?.chat || m?.key?.remoteJid;
      args = ctx.args || [];
      sender = ctx.sender || m?.sender || m?.key?.participant;
      reply = ctx.reply;
      prefix = ctx.prefix;
    }

    if (!sock || !from) return;

    if (!reply) {
      reply = async text =>
        sock.sendMessage(from, { text }, m ? { quoted: m } : {});
    }

    const pfx = prefix || ".";
    const cmd = String(args?.[0] || "").toLowerCase();
    const up = process.uptime();

    const runtime =
      `${Math.floor(up / 3600)}h ` +
      `${Math.floor((up % 3600) / 60)}m ` +
      `${Math.floor(up % 60)}s`;

    const user = String(sender || "User")
      .split("@")[0]
      .split(":")[0];

    // ══════════ 01 - GROUP ══════════
    if (cmd === "group" || cmd === "1") {
      return sendMenu(sock, from, m,
        header("GROUP MENU") +
        section("01", "👥", "GROUP MANAGEMENT", [
          `${pfx}tagall - Tag all members`,
          `${pfx}hidetag <msg> - Hidden tag`,
          `${pfx}activetag - Tag active`,
          `${pfx}inactivetag - Tag inactive`,
          `${pfx}ghosttag - Tag ghosts`,
          `${pfx}admins - Show admins`,
          `${pfx}groupinfo - Group information`,
        ]) +
        section("02", "🔒", "GROUP SETTINGS", [
          `${pfx}open / ${pfx}close`,
          `${pfx}lock / ${pfx}unlock`,
          `${pfx}mute / ${pfx}unmute`,
          `${pfx}link / ${pfx}revoke`,
          `${pfx}setgcname <name>`,
          `${pfx}setgcdesc <desc>`,
          `${pfx}setgrouppp (reply img)`,
          `${pfx}setname <name>`,
          `${pfx}setdesc <desc>`,
          `${pfx}setgcpfp`,
          `${pfx}statusmode`,
          `${pfx}welcome`,
          `${pfx}goodbye`,
        ]) +
        section("03", "🔇", "MUTE MANAGEMENT", [
          `${pfx}mute @user [10m]`,
          `${pfx}unmute @user`,
          `${pfx}mutelist`,
          `${pfx}mute warn @user`,
          `${pfx}mute unwarn @user`,
          `${pfx}mute warnlist`,
          `${pfx}mute kick on/off`,
          `${pfx}mute delete on/off`,
        ]) +
        section("04", "⚔️", "MEMBER CONTROL", [
          `${pfx}kick @user`,
          `${pfx}add 2348012345678`,
          `${pfx}promote / ${pfx}demote @user`,
          `${pfx}admins`,
          `${pfx}groupinfo`,
        ]) +
        section("05", "📩", "REQUESTS", [
          `${pfx}request`,
          `${pfx}accept / ${pfx}reject @user`,
          `${pfx}join <link> / ${pfx}leave`,
          `${pfx}gclist`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 02 - OWNER ══════════
    if (cmd === "owner" || cmd === "2") {
      return sendMenu(sock, from, m,
        header("OWNER MENU") +
        section("01", "👑", "OWNER ONLY", [
          `${pfx}owner`,
          `${pfx}restart / ${pfx}shutdown`,
          `${pfx}broadcast <msg>`,
          `${pfx}bgroup - Broadcast to groups`,
          `${pfx}bstatus - Broadcast status`,
          `${pfx}eval <code>`,
          `${pfx}setprefix <prefix>`,
          `${pfx}setbotname <name>`,
          `${pfx}setname <name>`,
          `${pfx}setbio <bio>`,
          `${pfx}mode public / self`,
          `${pfx}private / ${pfx}public`,
          `${pfx}modest`,
          `${pfx}ban / ${pfx}unban @user`,
          `${pfx}block / ${pfx}unblock @user`,
          `${pfx}savecontact / ${pfx}cleartmp`,
          `${pfx}setpp - Change bot picture`,
          `${pfx}addsudo / ${pfx}desudo`,
          `${pfx}listsudo`,
        ]) +
        section("02", "🔗", "SESSION & CONTROL", [
          `${pfx}pairing <number>`,
          `${pfx}session list`,
          `${pfx}getsesson - Session management`,
          `${pfx}ping / ${pfx}runtime`,
          `${pfx}uptime / ${pfx}stats`,
          `${pfx}backup / ${pfx}clearcache`,
          `${pfx}allgroups`,
          `${pfx}invite`,
        ]) +
        section("03", "🔐", "PRIVACY", [
          `${pfx}ownerprivacy show`,
          `${pfx}ownerprivacy setup`,
          `${pfx}ownerprivacy allow`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 03 - FUN ══════════
    if (cmd === "fun" || cmd === "3") {
      return sendMenu(sock, from, m,
        header("FUN MENU") +
        section("01", "😂", "FUN", [
          `${pfx}fun joke`,
          `${pfx}fun roast @user`,
          `${pfx}fun truth / dare`,
          `${pfx}fun 8ball <question>`,
          `${pfx}fun ship @user @user`,
          `${pfx}fun rate @user`,
          `${pfx}fun meme / pickup / fact`,
          `${pfx}fun wouldyou`,
          `${pfx}fun compliment @user`,
          `${pfx}fun slap / hug / kiss @user`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 04 - GAMES ══════════
    if (cmd === "games" || cmd === "4") {
      return sendMenu(sock, from, m,
        header("GAMES MENU") +
        section("01", "🎮", "GAMES", [
          `${pfx}games truth - Truth questions`,
          `${pfx}games dare - Dare challenges`,
          `${pfx}games joke - Random jokes`,
          `${pfx}games roast <name>`,
        ]) +
        section("02", "🧠", "BRAIN GAMES", [
          `${pfx}games quiz / riddle / math`,
          `${pfx}games guess 50`,
          `${pfx}games wouldyou / fact`,
        ]) +
        section("03", "🎰", "LUCK GAMES", [
          `${pfx}games rps rock`,
          `${pfx}games slots`,
          `${pfx}games coinflip heads`,
          `${pfx}games blackjack / score`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 05 - TOOLS ══════════
    if (cmd === "tools" || cmd === "5") {
      return sendMenu(sock, from, m,
        header("TOOLS MENU") +
        section("01", "🧰", "GENERAL TOOLS", [
          `${pfx}tools toimage / tovideo`,
          `${pfx}tools toaudio / toptt`,
          `${pfx}tools getpp / getbio @user`,
          `${pfx}tools calc 2+2*3`,
          `${pfx}tools random 1 100`,
          `${pfx}tools password 12`,
          `${pfx}tools flip / reverse`,
          `${pfx}tools uppercase / lowercase`,
          `${pfx}tools wordcount / charcount`,
          `${pfx}tools palindrome madam`,
          `${pfx}tools binary Hi / fancy Hello`,
          `${pfx}tools emojimix 😂+😭`,
          `${pfx}tools color / date / time`,
          `${pfx}tools age 2005-01-01`,
          `${pfx}tools runtime / ping`,
          `${pfx}tools dice / coin`,
          `${pfx}tools qrcode Hello`,
          `${pfx}tools readmore Hi || Secret`,
        ]) +
        section("02", "🔧", "EXTRA UTILITIES", [
          `${pfx}tools qr <text>`,
          `${pfx}tools shorten <link>`,
          `${pfx}tools translate <text>`,
          `${pfx}tools weather <city>`,
          `${pfx}tools screenshot <link>`,
          `${pfx}tools whois <domain>`,
          `${pfx}tools ip <address>`,
          `${pfx}tools base64 / unbase64`,
          `${pfx}tools count <text>`,
          `${pfx}tools upper / lower`,
          `${pfx}tools dictionary <word>`,
          `${pfx}tools currency`,
          `${pfx}tools news / joke / quote`,
          `${pfx}tools meme / poll`,
          `${pfx}tools bible John 3:16`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 06 - TOOLS2 ══════════
    if (cmd === "tools2" || cmd === "6") {
      return sendMenu(sock, from, m,
        header("TOOLS2 MENU") +
        section("01", "📦", "DEVELOPER TOOLS", [
          `${pfx}tools2 gitclone user/repo`,
          `${pfx}tools2 git user/repo`,
          `${pfx}tools2 npm baileys`,
          `${pfx}tools2 pypi requests`,
          `${pfx}tools2 docker nginx`,
          `${pfx}tools2 apk whatsapp`,
          `${pfx}tools2 playstore whatsapp`,
          `${pfx}tools2 modapk whatsapp`,
          `${pfx}tools2 font Poppins`,
          `${pfx}tools2 icon heart`,
          `${pfx}tools2 wallpaper nature`,
          `${pfx}tools2 ringtone iphone`,
          `${pfx}tools2 vscode prettier`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 07 - AI ══════════
    if (cmd === "ai" || cmd === "7") {
      return sendMenu(sock, from, m,
        header("AI MENU") +
        section("01", "🤖", "AI - GROQ", [
          `${pfx}ai What is Nigeria?`,
          `${pfx}ask <question>`,
          `${pfx}ai summarize <text>`,
          `${pfx}ai translate Hello to Yoruba`,
          `${pfx}ai code Write python...`,
          `${pfx}ai story A boy in Lagos`,
          `${pfx}ai joke / roast John`,
        ]) +
        section("02", "💬", "CHATBOT", [
          `${pfx}chatbot on dm / mention / all`,
          `${pfx}chatbot off`,
          `Model: openai/gpt-oss-120b`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 08 - ECONOMY ══════════
    if (cmd === "economy" || cmd === "8") {
      return sendMenu(sock, from, m,
        header("ECONOMY MENU") +
        section("01", "💰", "ECONOMY", [
          `${pfx}economy balance`,
          `${pfx}economy daily`,
          `${pfx}economy work`,
          `${pfx}economy bank`,
          `${pfx}economy deposit / withdraw 100`,
          `${pfx}economy pay @user 100`,
          `${pfx}economy rob @user`,
          `${pfx}economy bet 100`,
          `${pfx}economy shop / buy vip`,
          `${pfx}economy leaderboard`,
          `${pfx}economy level / profile`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 09 - SEARCH ══════════
    if (cmd === "search" || cmd === "9") {
      return sendMenu(sock, from, m,
        header("SEARCH MENU") +
        section("01", "🔍", "SEARCH", [
          `${pfx}search google <query>`,
          `${pfx}search wiki <query>`,
          `${pfx}search youtube <query>`,
          `${pfx}search weather <city>`,
          `${pfx}search news`,
          `${pfx}search lyrics <song>`,
          `${pfx}search image <query>`,
          `${pfx}search define <word>`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 10 - ANTI ══════════
    if (cmd === "anti" || cmd === "10") {
      return sendMenu(sock, from, m,
        header("ANTI MENU") +
        section("01", "🛡️", "ANTI PROTECTION", [
          `${pfx}anti menu`,
          `${pfx}anti antilink on delete/warn/kick`,
          `${pfx}anti antibot / antiword`,
          `${pfx}anti antidelete / antiviewonce`,
          `${pfx}anti antistatus`,
          `${pfx}anti antivideo / antiaudio`,
          `${pfx}anti antisticker / antiimage`,
          `${pfx}anti antidoc / antipoll`,
          `${pfx}anti antiforward / antiinvite`,
          `${pfx}anti antimention / antitagall`,
          `${pfx}anti antispam / antiping`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 11 - AUTO ══════════
    if (cmd === "auto" || cmd === "11") {
      return sendMenu(sock, from, m,
        header("AUTO MENU") +
        section("01", "🤖", "AUTO SYSTEM", [
          `${pfx}auto menu`,
          `${pfx}auto autoread on`,
          `${pfx}auto autoviewstatus on`,
          `${pfx}auto autolikestatus on`,
          `${pfx}auto autoreact on`,
          `${pfx}auto autotyping on`,
          `${pfx}auto autorecording on`,
          `${pfx}auto autoonline on`,
          `${pfx}auto autowelcome on`,
          `${pfx}auto autogoodbye on`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 12 - MEDIA ══════════
    if (cmd === "media" || cmd === "12") {
      return sendMenu(sock, from, m,
        header("MEDIA + EDIT MENU") +
        section("01", "🖼️", "MEDIA & DOWNLOADS", [
          `${pfx}media tourl (reply img)`,
          `${pfx}media ss <link>`,
          `${pfx}media get <link>`,
          `${pfx}media mediainfo (reply)`,
          `${pfx}media yt <link>`,
          `${pfx}media ytmp3 <link>`,
          `${pfx}media tiktok <link>`,
          `${pfx}media ig <link>`,
          `${pfx}media fb <link>`,
          `${pfx}media twitter <link>`,
          `${pfx}media song <name>`,
          `${pfx}media image <name>`,
          `${pfx}media wallpaper <name>`,
          `${pfx}media mp3 / mp4 <link>`,
          `${pfx}media gif <name>`,
        ]) +
        section("02", "✏️", "EDIT & CONVERSION", [
          `${pfx}edit enhance / blur / grey`,
          `${pfx}edit invert / rotate / flipimg`,
          `${pfx}edit meme Top | Bottom`,
          `${pfx}edit cartoon / anime / removebg`,
          `${pfx}media sticker`,
          `${pfx}media toimg`,
          `${pfx}media tovideo`,
          `${pfx}media toaudio`,
          `${pfx}media tovoice`,
          `${pfx}media meme <text>`,
          `${pfx}media qr <text>`,
          `${pfx}media screenshot <link>`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 13 - STICKER ══════════
    if (cmd === "sticker" || cmd === "13") {
      return sendMenu(sock, from, m,
        header("STICKER MENU") +
        section("01", "🏷️", "STICKER STUDIO", [
          `${pfx}sticker (with img/video)`,
          `${pfx}sticker toimage / tovideo`,
          `${pfx}sticker toaudio / toptt`,
          `${pfx}sticker take MyPack`,
          `${pfx}sticker stickerinfo`,
          `${pfx}sticker getsticker`,
          `${pfx}sticker crop / full`,
          `${pfx}sticker cat / dog`,
          `${pfx}sticker anime / waifu`,
          `${pfx}sticker happy / sad`,
          `${pfx}sticker love / angry`,
          `${pfx}sticker hug / pat / dance`,
          `${pfx}sticker hello / bye`,
          `${pfx}sticker meme / funny`,
          `${pfx}sticker cool / fire / crown`,
          `${pfx}sticker random`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 14 - SETTINGS ══════════
    if (cmd === "settings" || cmd === "14") {
      return sendMenu(sock, from, m,
        header("BOT SETTINGS MENU") +
        section("01", "⚙️", "SETTINGS", [
          `${pfx}botsettings menu`,
          `${pfx}botsettings prefix !`,
          `${pfx}botsettings mode public / self`,
          `${pfx}botsettings botname ${BOT}`,
          `${pfx}botsettings autoread on`,
          `${pfx}botsettings autoviewstatus on`,
          `${pfx}botsettings menuimage <link>`,
          `${pfx}botsettings reset`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 15 - WARN ══════════
    if (cmd === "warn" || cmd === "15") {
      return sendMenu(sock, from, m,
        header("WARN MENU") +
        section("01", "⚠️", "WARN SYSTEM", [
          `${pfx}warn @user <reason> (3 = kick)`,
          `${pfx}unwarn @user - Remove 1`,
          `${pfx}resetwarn @user - Clear all`,
          `${pfx}warnings @user - Check`,
          `${pfx}warnlist - All warned`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 16 - OTHER ══════════
    if (cmd === "other" || cmd === "16") {
      return sendMenu(sock, from, m,
        header("OTHER MENU") +
        section("01", "📦", "OTHER COMMANDS", [
          `${pfx}repo / clone / zip / npm / deploy`,
          `${pfx}poll Question? | Opt1 | Opt2`,
          `${pfx}poll vote 1 / result / end`,
          `${pfx}allremaining notes add Title | Text`,
          `${pfx}allremaining filter add hi | Hello!`,
          `${pfx}allremaining reminder 10m Drink water`,
          `${pfx}allremaining todo add Buy milk`,
          `${pfx}allremaining afk Sleeping`,
          `${pfx}allremaining birthday John | 2005-01-01`,
          `${pfx}allremaining quote / fact2 / shoutout`,
          `${pfx}welcome on / goodbye on`,
          `${pfx}vv - View viewonce`,
          `${pfx}pairing <number>`,
          `${pfx}session list`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 17 - VIDEO ══════════
    if (cmd === "video" || cmd === "17") {
      return sendMenu(sock, from, m,
        header("VIDEO MENU") +
        section("01", "🎬", "VIDEO HUB", [
          `${pfx}video funny / cat / dog`,
          `${pfx}video anime / nature`,
          `${pfx}video space / ocean / city`,
          `${pfx}video football / dance`,
          `${pfx}video music / motivation`,
          `${pfx}video love / sad / happy`,
          `${pfx}video car / bike / gaming`,
          `${pfx}video science / tech`,
          `${pfx}video travel / cooking`,
          `${pfx}video search <name>`,
          `${pfx}video random`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ 18 - REACTION ══════════
    if (cmd === "reaction" || cmd === "18") {
      return sendMenu(sock, from, m,
        header("REACTION MENU") +
        section("01", "💞", "REACTION HUB", [
          `${pfx}reaction hug @user`,
          `${pfx}reaction pat / poke`,
          `${pfx}reaction highfive / wave`,
          `${pfx}reaction dance / laugh`,
          `${pfx}reaction cry / angry`,
          `${pfx}reaction smile / wink`,
          `${pfx}reaction clap / cheer`,
          `${pfx}reaction love / hello`,
          `${pfx}reaction bye / sorry`,
          `${pfx}reaction birthday`,
        ]) +
        footer(), reply
      );
    }

    // ══════════ MAIN MENU ══════════
    return sendMenu(sock, from, m,
      `╭─── ❰ ${BOT} ❱ ───╮\n` +
      `│ 🤖 *${BOT} ${VERSION}*\n` +
      `│ 👋 Hello, @${user}\n` +
      `│ 👑 Owner: ${OWNER}\n` +
      `│ ⏱️ Uptime: ${runtime}\n` +
      `│ 📦 Total: *300+ Commands*\n` +
      `│ 🔥 Prefix: *${pfx}*\n` +
      `╰──────────────────╯\n` +
      `\n` +
      `*─── MAIN MENU ───*\n` +
      `\n` +
      `👥 *01.* Group ......... ${pfx}menu group\n` +
      `👑 *02.* Owner ......... ${pfx}menu owner\n` +
      `😂 *03.* Fun ........... ${pfx}menu fun\n` +
      `🎮 *04.* Games ......... ${pfx}menu games\n` +
      `🧰 *05.* Tools ......... ${pfx}menu tools\n` +
      `📦 *06.* Tools2 ........ ${pfx}menu tools2\n` +
      `🤖 *07.* AI + Chatbot .. ${pfx}menu ai\n` +
      `💰 *08.* Economy ...... ${pfx}menu economy\n` +
      `🔍 *09.* Search ........ ${pfx}menu search\n` +
      `🛡️ *10.* Anti .......... ${pfx}menu anti\n` +
      `🤖 *11.* Auto .......... ${pfx}menu auto\n` +
      `🖼️ *12.* Media + Edit . ${pfx}menu media\n` +
      `🏷️ *13.* Sticker ....... ${pfx}menu sticker\n` +
      `⚙️ *14.* Settings ...... ${pfx}menu settings\n` +
      `⚠️ *15.* Warn .......... ${pfx}menu warn\n` +
      `📦 *16.* Other ......... ${pfx}menu other\n` +
      `🎬 *17.* Video ......... ${pfx}menu video\n` +
      `💞 *18.* Reaction ...... ${pfx}menu reaction\n` +
      `\n` +
      `*─── QUICK ───*\n` +
      `▸ ${pfx}repo - Bot Repo\n` +
      `▸ ${pfx}ping - Speed\n` +
      `▸ ${pfx}owner - Owner\n` +
      `\n` +
      `🔗 Repo: ${REPO}\n` +
      `⚡ ${BOT} | ${OWNER}`,
      reply
    );
  }
