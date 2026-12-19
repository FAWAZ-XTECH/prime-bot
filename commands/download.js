const { execFile } = require("child_process");
const util = require("util");
const execFilePromise = util.promisify(execFile);
const fs = require("fs");
const path = require("path");

function run(args) {
  // ✅ No shell = no injection, args passed as array
  return execFilePromise("yt-dlp", args, { timeout: 90000, maxBuffer: 1024 * 1024 * 100 });
}

module.exports = {
  name: "downloader",
  aliases: ["dl", "play", "ytmp3", "ytmp4", "tiktok", "ig", "fb", "twitter", "song", "video"],
  category: "downloader",
  desc: "Downloader - NO API - Uses yt-dlp",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, reply, command }) {
    // ✅ FIX: use command name from handler, don't re-parse body
    let cmd = (command || args[0] || "").toLowerCase();
    let rest = args;

    // If handler passes full args including command (old handler), strip it
    if (["play", "ytmp3", "song", "video", "ytmp4", "tiktok", "ig", "fb", "twitter", "dl", "downloader"].includes(args[0]?.toLowerCase())) {
      // Only strip if command was not provided separately
      if (!command) { cmd = args[0].toLowerCase(); rest = args.slice(1); }
    }

    if (!cmd || cmd === "menu" || cmd === "downloader") {
      return reply(`📥 *DOWNLOADER - NO API*\n\n1. .play <song name / link> - Audio\n2. .video <name / link> - Video\n3. .tiktok <link>\n4. .ig <link>\n5. .fb <link>\n6. .twitter <link>\n\n⚡ PRIME MD`);
    }

    const query = rest.join(" ").trim();
    if (!query) return reply(`Usage: .${cmd} <name or link>`);
    if (query.length > 500) return reply("❌ Query too long.");

    const isLink = query.startsWith("http");

    // ✅ FIX: Unique folder per download - no race, no deleting others
    const tmpDir = path.join(__dirname, "..", "tmp", `dl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
    fs.mkdirSync(tmpDir, { recursive: true });
    const outBase = path.join(tmpDir, "out");

    const cleanup = () => {
      try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
    };

    try {
      // ===== 1. PLAY - Audio =====
      if (cmd === "play" || cmd === "ytmp3" || cmd === "song") {
        await reply("⏳ Downloading audio... Please wait...");
        const search = isLink ? query : `ytsearch1:${query}`;
        await run(["-x", "--audio-format", "mp3", "--audio-quality", "0", "--no-playlist", "-o", `${outBase}.%(ext)s`, search]);
        const file = fs.readdirSync(tmpDir).find(f => f.endsWith(".mp3"));
        if (!file) return reply("❌ Audio not found. Try another name.");
        const filePath = path.join(tmpDir, file);
        if (fs.statSync(filePath).size > 64 * 1024 * 1024) { cleanup(); return reply("❌ Audio too big (>64MB) for WhatsApp."); }
        await sock.sendMessage(from, { audio: fs.readFileSync(filePath), mimetype: "audio/mpeg", fileName: `${query.slice(0, 50)}.mp3` }, { quoted: m });
        cleanup();
        return;
      }

      // ===== 2. VIDEO =====
      if (cmd === "video" || cmd === "ytmp4") {
        await reply("⏳ Downloading video... Please wait...");
        const search = isLink ? query : `ytsearch1:${query}`;
        await run(["-f", "best[ext=mp4][height<=720]/best[height<=720]", "--no-playlist", "-o", `${outBase}.%(ext)s`, search]);
        const file = fs.readdirSync(tmpDir).find(f => !f.startsWith("out."));
        const realFile = fs.readdirSync(tmpDir)[0];
        if (!realFile) return reply("❌ Video not found.");
        const filePath = path.join(tmpDir, realFile);
        if (fs.statSync(filePath).size > 64 * 1024 * 1024) { cleanup(); return reply("❌ Video too big (>64MB). Try shorter video."); }
        await sock.sendMessage(from, { video: fs.readFileSync(filePath), caption: `🎥 *${query.slice(0, 100)}*\n⚡ PRIME MD` }, { quoted: m });
        cleanup();
        return;
      }

      // ===== 3. TIKTOK / IG / FB / TWITTER =====
      if (["tiktok", "ig", "fb", "twitter", "dl"].includes(cmd)) {
        if (!isLink) return reply(`❌ Send a link.\nUsage: .${cmd} <link>`);
        await reply("⏳ Downloading... Please wait...");
        await run(["-f", "best[ext=mp4][height<=720]/best[height<=720]/best", "--no-playlist", "-o", `${outBase}.%(ext)s`, query]);
        const files = fs.readdirSync(tmpDir);
        if (!files.length) return reply("❌ Failed. Link may be private / deleted.");
        const file = files[0];
        const filePath = path.join(tmpDir, file);
        if (fs.statSync(filePath).size > 64 * 1024 * 1024) { cleanup(); return reply("❌ File too big (>64MB)."); }
        const ext = path.extname(file).toLowerCase();
        if ([".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
          await sock.sendMessage(from, { image: fs.readFileSync(filePath), caption: `📸 *${cmd.toUpperCase()}*\n⚡ PRIME MD` }, { quoted: m });
        } else {
          await sock.sendMessage(from, { video: fs.readFileSync(filePath), caption: `🎥 *${cmd.toUpperCase()}*\n⚡ PRIME MD` }, { quoted: m });
        }
        cleanup();
        return;
      }

      return reply("❌ Unknown. Type .downloader menu");
    } catch (e) {
      console.log("[DOWNLOADER ERROR]", e.message);
      cleanup();
      if (e.message.includes("ENOENT") || e.message.includes("yt-dlp")) return reply("❌ yt-dlp not installed on server.\nRender: add to Build Command:\n`pip install yt-dlp` or `pip3 install yt-dlp`");
      if (e.message.includes("Video unavailable") || e.message.includes("Private")) return reply("❌ Video private / deleted / age-restricted.");
      return reply("❌ Download failed.\n• Link may be private\n• Video too long / too big\n• Try again");
    }
  }
};
