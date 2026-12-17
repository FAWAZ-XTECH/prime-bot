// ═══════════════════════════════════════════
//  PRIME MD - MENU - With Bot PFP On Top
//  PFP: https://files.catbox.moe/qmokfx.jpeg
//  Repo: https://github.com/FAWAZ-XTECH/prime-bot
// ═══════════════════════════════════════════

const BOT = "PRIME MD";
const OWNER = "FAWAZ-XTECH";
const REPO = "https://github.com/FAWAZ-XTECH/";
const VERSION = "v3.0.0";
const PFP = "https://files.catbox.moe/qmokfx.jpeg";

// ─── SEND MENU WITH PFP IMAGE ON TOP ───
async function sendMenu(sock, from, m, caption) {
  try {
    return await sock.sendMessage(from, {
      image: { url: PFP },
      caption: caption,
    }, { quoted: m });
  } catch (e) {
    // If image fails, send text only
    return await sock.sendMessage(from, { text: caption }, { quoted: m });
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

  async execute({ sock, m, from, args, sender, reply, prefix, isOwner }) {
    const pfx = prefix || ".";
    const cmd = (args[0] || "").toLowerCase();
    const up = process.uptime();
    const runtime = `${Math.floor(up / 3600)}h ${Math.floor((up % 3600) / 60)}m ${Math.floor(up % 60)}s`;
    const user = sender.split("@")[0];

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
        ]) +
        section("02", "🔒", "GROUP SETTINGS", [
          `${pfx}open / ${pfx}close`,
          `${pfx}mute / ${pfx}unmute`,
          `${pfx}link / ${pfx}revoke`,
          `${pfx}setgcname <name>`,
          `${pfx}setgcdesc <desc>`,
          `${pfx}setgrouppp (reply img)`,
        ]) +
        section("03", "⚔️", "MEMBER CONTROL", [
          `${pfx}kick @user`,
          `${pfx}add 2348012345678`,
          `${pfx}promote / ${pfx}demote @user`,
          `${pfx}admins`,
          `${pfx}groupinfo`,
        ]) +
        section("04", "📩", "REQUESTS", [
          `${pfx}request`,
          `${pfx}accept / ${pfx}reject @user`,
          `${pfx}join <link> / ${pfx}leave`,
          `${pfx}gclist`,
        ]) +
        footer()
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
          `${pfx}eval <code>`,
          `${pfx}setprefix <prefix>`,
          `${pfx}setbotname <name>`,
          `${pfx}mode public / self`,
          `${pfx}ban / ${pfx}unban @user`,
          `${pfx}block / ${pfx}unblock @user`,
          `${pfx}savecontact / ${pfx}cleartmp`,
        ]) +
        section("02", "🔗", "SESSION", [
          `${pfx}pairing <number>`,
          `${pfx}session list`,
          `${pfx}ping / ${pfx}runtime`,
        ]) +
        footer()
      );
    }

    // ══════════ 03 - FUN ══════════
    if (cmd === "fun" || cmd === "3") {
      return sendMenu(sock, from, m,
        header("FUN MENU") +
        section("01", "😂", "FUN (15)", [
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
        footer()
      );
    }

    // ══════════ 04 - GAMES ══════════
    if (cmd === "games" || cmd === "4") {
      return sendMenu(sock, from, m,
        header("GAMES MENU") +
        section("01", "🎮", "100 EACH (400+)", [
          `${pfx}games truth - 100 Truth`,
          `${pfx}games dare - 100 Dare`,
          `${pfx}games joke - 100 Joke`,
          `${pfx}games roast <name> - 100 Roast`,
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
        footer()
      );
    }

    // ══════════ 05 - TOOLS ══════════
    if (cmd === "tools" || cmd === "5") {
      return sendMenu(sock, from, m,
        header("TOOLS MENU") +
        section("01", "🧰", "TOOLS (30)", [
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
        footer()
      );
    }

    // ══════════ 06 - TOOLS2 ══════════
    if (cmd === "tools2" || cmd === "6") {
      return sendMenu(sock, from, m,
        header("TOOLS2 MENU") +
        section("01", "📦", "TOOLS2 (20)", [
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
        footer()
      );
    }

    // ══════════ 07 - AI ══════════
    if (cmd === "ai" || cmd === "7") {
      return sendMenu(sock, from, m,
        header("AI MENU") +
        section("01", "🤖", "AI - GROQ (10)", [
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
        footer()
      );
    }

    // ══════════ 08 - ECONOMY ══════════
    if (cmd === "economy" || cmd === "8") {
      return sendMenu(sock, from, m,
        header("ECONOMY MENU") +
        section("01", "💰", "ECONOMY (20)", [
          `${pfx}economy balance`,
          `${pfx}economy daily - +500`,
          `${pfx}economy work - +100-300`,
          `${pfx}economy bank`,
          `${pfx}economy deposit / withdraw 100`,
          `${pfx}economy pay @user 100`,
          `${pfx}economy rob @user`,
          `${pfx}economy bet 100`,
          `${pfx}economy shop / buy vip`,
          `${pfx}economy leaderboard`,
          `${pfx}economy level / profile`,
        ]) +
        footer()
      );
    }

    // ══════════ 09 - SEARCH ══════════
    if (cmd === "search" || cmd === "9") {
      return sendMenu(sock, from, m,
        header("SEARCH MENU") +
        section("01", "🔍", "SEARCH (12)", [
          `${pfx}search google Nigeria`,
          `${pfx}search wiki Lagos`,
          `${pfx}search youtube Asake`,
          `${pfx}search weather Lagos`,
          `${pfx}search news`,
          `${pfx}search lyrics Asake - Song`,
          `${pfx}search image cat`,
          `${pfx}search define love`,
        ]) +
        footer()
      );
    }

    // ══════════ 10 - ANTI ══════════
    if (cmd === "anti" || cmd === "10") {
      return sendMenu(sock, from, m,
        header("ANTI MENU") +
        section("01", "🛡️", "ANTI (30)", [
          `${pfx}anti menu - Full list`,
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
        footer()
      );
    }

    // ══════════ 11 - AUTO ══════════
    if (cmd === "auto" || cmd === "11") {
      return sendMenu(sock, from, m,
        header("AUTO MENU") +
        section("01", "🤖", "AUTO (30)", [
          `${pfx}auto menu - Full list`,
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
        footer()
      );
    }

    // ══════════ 12 - MEDIA ══════════
    if (cmd === "media" || cmd === "12") {
      return sendMenu(sock, from, m,
        header("MEDIA + EDIT MENU") +
        section("01", "🖼️", "MEDIA (10)", [
          `${pfx}media tourl (reply img)`,
          `${pfx}media ss https://google.com`,
          `${pfx}media get <link>`,
          `${pfx}media mediainfo (reply)`,
        ]) +
        section("02", "✏️", "EDIT (10)", [
          `${pfx}edit enhance / blur / grey`,
          `${pfx}edit invert / rotate / flipimg`,
          `${pfx}edit meme Top | Bottom`,
          `${pfx}edit cartoon / anime / removebg`,
        ]) +
        footer()
      );
    }

    // ══════════ 13 - STICKER ══════════
    if (cmd === "sticker" || cmd === "13") {
      return sendMenu(sock, from, m,
        header("STICKER MENU") +
        section("01", "🏷️", "STICKER (10)", [
          `${pfx}sticker (with img/video)`,
          `${pfx}sticker toimage / tovideo`,
          `${pfx}sticker toaudio / toptt`,
          `${pfx}sticker take MyPack`,
          `${pfx}sticker stickerinfo`,
          `${pfx}sticker getsticker`,
          `${pfx}sticker crop / full`,
        ]) +
        footer()
      );
    }

    // ══════════ 14 - SETTINGS ══════════
    if (cmd === "settings" || cmd === "14") {
      return sendMenu(sock, from, m,
        header("BOT SETTINGS MENU") +
        section("01", "⚙️", "SETTINGS (20)", [
          `${pfx}botsettings menu`,
          `${pfx}botsettings prefix !`,
          `${pfx}botsettings mode public / self`,
          `${pfx}botsettings botname ${BOT}`,
          `${pfx}botsettings autoread on`,
          `${pfx}botsettings autoviewstatus on`,
          `${pfx}botsettings menuimage <link>`,
          `${pfx}botsettings reset`,
        ]) +
        footer()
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
        footer()
      );
    }

    // ══════════ 16 - OTHER ══════════
    if (cmd === "other" || cmd === "16") {
      return sendMenu(sock, from, m,
        header("OTHER MENU") +
        section("01", "📦", "OTHER (20+)", [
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
        footer()
      );
    }

    // ══════════ MAIN MENU - WITH PFP ON TOP ══════════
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
      `\n` +
      `*─── QUICK ───*\n` +
      `▸ ${pfx}repo - Bot Repo\n` +
      `▸ ${pfx}ping - Speed\n` +
      `▸ ${pfx}owner - Owner\n` +
      `\n` +
      `🔗 Repo: ${REPO}\n` +
      `⚡ ${BOT} | ${OWNER}`
    );
  }
};
