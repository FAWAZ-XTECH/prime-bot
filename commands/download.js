const { exec } = require("child_process");
const util = require("util");
const execPromise = util.promisify(exec);
const fs = require("fs");
const path = require("path");

function run(cmd) {
  return execPromise(cmd, { timeout: 90000, maxBuffer: 1024 * 1024 * 100 });
}

module.exports = {
  name: "downloader",
  aliases: ["dl", "play", "ytmp3", "ytmp4", "tiktok", "ig", "fb", "twitter", "song", "video"],
  category: "downloader",
  desc: "Downloader - NO API - Uses yt-dlp",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, reply }) {
    const body = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").toLowerCase();
    let cmd = (args[0] || "").toLowerCase();
    let rest = args.slice(1);
    const aliasCmd = body.split(" ")[0].replace(/^[.!]/, "");
    if (["play", "ytmp3", "song", "video", "ytmp4", "tiktok", "ig", "fb", "twitter", "dl"].includes(aliasCmd)) {
      cmd = aliasCmd; rest = args;
    }
    if (!cmd || cmd === "menu") {
      return reply(`📥 *DOWNLOADER - NO API*\n\n1. .play <song name / link> - Audio\n2. .video <name / link> - Video\n3. .tiktok <link>\n4. .ig <link>\n5. .fb <link>\n6. .twitter <link>\n\n⚡ PRIME MD`);
    }

    const query = rest.join(" ");
    if (!query) return reply(`Usage: .${cmd} <name or link>`);

    const isLink = query.startsWith("http");
    const tmpDir = path.join(__dirname, "..", "tmp");
    fs.mkdirSync(tmpDir, { recursive: true });
    const outBase = path.join(tmpDir, `dl_${Date.now()}`);

    // Clean old files after send
    const cleanup = () => {
      try {
        fs.readdirSync(tmpDir).forEach(f => {
          if (f.startsWith("dl_")) {
            try { fs.unlinkSync(path.join(tmpDir, f)); } catch {}
          }
        });
      } catch {}
    };

    try {
      // ===== 1. PLAY - Audio (yt-dlp search + mp3) =====
      if (cmd === "play" || cmd === "ytmp3" || cmd === "song") {
        await reply("⏳ Downloading audio... Please wait...");
        const search = isLink ? query : `ytsearch1:${query}`;
        // -x extract audio, mp3, best quality
        await run(`yt-dlp -x --audio-format mp3 --audio-quality 0 -o "${outBase}.%(ext)s" "${search.replace(/"/g, "")}"`);
        const file = fs.readdirSync(tmpDir).find(f => f.startsWith(path.basename(outBase)) && f.endsWith(".mp3"));
        if (!file) return reply("❌ Audio not found. Try another name.");
        await sock.sendMessage(from, { audio: fs.readFileSync(path.join(tmpDir, file)), mimetype: "audio/mpeg", fileName: `${query.slice(0, 50)}.mp3` }, { quoted: m });
        cleanup();
        return;
      }

      // ===== 2. VIDEO - YouTube Video =====
      if (cmd === "video" || cmd === "ytmp4") {
        await reply("⏳ Downloading video... Please wait...");
        const search = isLink ? query : `ytsearch1:${query}`;
        // Best mp4 under 720p (WhatsApp limit)
        await run(`yt-dlp -f "best[ext=mp4][height<=720]/best[height<=720]" -o "${outBase}.%(ext)s" "${search.replace(/"/g, "")}"`);
        const file = fs.readdirSync(tmpDir).find(f => f.startsWith(path.basename(outBase)));
        if (!file) return reply("❌ Video not found.");
        await sock.sendMessage(from, { video: fs.readFileSync(path.join(tmpDir, file)), caption: `🎥 *${query}*\n⚡ PRIME MD` }, { quoted: m });
        cleanup();
        return;
      }

      // ===== 3/4/5/6. TIKTOK / IG / FB / TWITTER - Direct link only =====
      if (["tiktok", "ig", "fb", "twitter", "dl"].includes(cmd)) {
        if (!isLink) return reply(`❌ Send a link.\nUsage: .${cmd} <link>`);
        await reply("⏳ Downloading... Please wait...");
        // yt-dlp handles TikTok, IG, FB, Twitter automatically
        await run(`yt-dlp -f "best[ext=mp4][height<=720]/best[height<=720]/best" -o "${outBase}.%(ext)s" "${query.replace(/"/g, "")}"`);
        const file = fs.readdirSync(tmpDir).find(f => f.startsWith(path.basename(outBase)));
        if (!file) return reply("❌ Failed. Link may be private / deleted.");
        const ext = path.extname(file).toLowerCase();
        if ([".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
          await sock.sendMessage(from, { image: fs.readFileSync(path.join(tmpDir, file)), caption: `📸 *${cmd.toUpperCase()}*\n⚡ PRIME MD` }, { quoted: m });
        } else {
          await sock.sendMessage(from, { video: fs.readFileSync(path.join(tmpDir, file)), caption: `🎥 *${cmd.toUpperCase()}*\n⚡ PRIME MD` }, { quoted: m });
        }
        cleanup();
        return;
      }

      return reply("❌ Unknown. Type .downloader menu");
    } catch (e) {
      console.log("[DOWNLOADER ERROR]", e.message);
      cleanup();
      if (e.message.includes("yt-dlp")) return reply("❌ yt-dlp not installed.\nRun: pip install yt-dlp");
      return reply("❌ Download failed.\n• Link may be private\n• Video too long / too big\n• Try again");
    }
  }
};
