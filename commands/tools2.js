// tools2.js - GitClone, NPM, APK, PlayStore, App Search, etc.
// NO API KEY - Uses free public APIs

async function fetchJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "PRIME-MD/1.0" } });
  return res.json();
}

module.exports = {
  name: "tools2",
  aliases: ["gitclone", "git", "github", "npm", "npmpkg", "apk", "playstore", "app", "play", "pypi", "pip", "docker", "vscode", "extension", "font", "icon", "wallpaper", "ringtone", "modapk", "apkmirror"],
  category: "tools",
  desc: "20 Tools2 - GitClone, NPM, APK, etc.",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, reply, prefix }) {
    const pfx = prefix || ".";
    const body = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").toLowerCase();
    let cmd = (args[0] || "").toLowerCase();
    let rest = args.slice(1);
    const alias = body.split(" ")[0].replace(/^[.!]/, "");
    const all = ["gitclone", "git", "github", "npm", "npmpkg", "apk", "playstore", "app", "play", "pypi", "pip", "docker", "vscode", "extension", "font", "icon", "wallpaper", "ringtone", "modapk", "apkmirror"];
    if (all.includes(alias)) { cmd = alias; rest = args; }
    else if (args.length && all.includes(args[0].toLowerCase())) { cmd = args[0].toLowerCase(); rest = args.slice(1); }
    if (!cmd) cmd = "menu";
    const q = rest.join(" ");

    if (cmd === "menu") {
      return reply(`🧰 *TOOLS2 - 20 CMDS*\n\n*GIT / CODE (1-5)*\n1. gitclone <user/repo> - Get repo zip link\n2. git / github <user/repo> - Repo info\n3. npm <package> - NPM package info\n4. pypi / pip <package> - Python package\n5. docker <image> - Docker image info\n\n*APK / APP (6-10)*\n6. apk <app> - APK download link\n7. playstore / play <app> - PlayStore link\n8. app <app> - App info\n9. modapk <app> - Mod APK info\n10. apkmirror <app> - APKMirror link\n\n*DESIGN (11-15)*\n11. font <name> - Font link\n12. icon <name> - Icon search\n13. wallpaper <q> - Wallpaper\n14. ringtone <q> - Ringtone search\n15. vscode / extension <name> - VSCode extension\n\n*OTHER (16-20)*\n16. npmpkg - Same as npm\n17. github - Same as git\n18. play - Same as playstore\n19. pip - Same as pypi\n20. tools2 menu\n\nUse: ${pfx}tools2 gitclone prime/repo\n⚡ PRIME MD`);
    }

    try {
      // ===== 1. GITCLONE =====
      if (cmd === "gitclone") {
        if (!q || !q.includes("/")) return reply(`Usage: ${pfx}tools2 gitclone username/repo\nExample: ${pfx}tools2 gitclone whiskeysockets/baileys`);
        const [user, repo] = q.split("/");
        await reply("⏳ Fetching repo...");
        const data = await fetchJson(`https://api.github.com/repos/${user}/${repo}`);
        if (data.message === "Not Found") return reply(`❌ Repo not found: ${q}`);
        const zip = `https://github.com/${user}/${repo}/archive/refs/heads/${data.default_branch || "main"}.zip`;
        const clone = `git clone https://github.com/${user}/${repo}.git`;
        return reply(`📦 *GITCLONE - ${user}/${repo}*\n\n⭐ Stars: ${data.stargazers_count} | 🍴 Forks: ${data.forks_count}\n📝 Desc: ${data.description || "No description"}\n👤 Owner: ${data.owner.login}\n📅 Updated: ${data.updated_at.slice(0, 10)}\n\n*DOWNLOAD ZIP:*\n${zip}\n\n*CLONE CMD:*\n\`${clone}\`\n\n*CLONE IN TERMUX:*\n\`pkg install git\`\n\`${clone}\`\n\`cd ${repo}\`\n\`npm install\``);
      }
      // ===== 2. GIT / GITHUB INFO =====
      if (cmd === "git" || cmd === "github") {
        if (!q || !q.includes("/")) return reply(`Usage: ${pfx}tools2 git username/repo`);
        const data = await fetchJson(`https://api.github.com/repos/${q}`);
        if (data.message === "Not Found") return reply(`❌ Repo not found: ${q}`);
        return reply(`🐙 *GITHUB - ${data.full_name}*\n\n📝 ${data.description || "No desc"}\n⭐ ${data.stargazers_count} | 🍴 ${data.forks_count} | 👀 ${data.watchers_count}\n💻 Language: ${data.language || "N/A"}\n📅 Created: ${data.created_at.slice(0, 10)}\n🔗 ${data.html_url}\n\nZip: ${data.html_url}/archive/refs/heads/${data.default_branch}.zip`);
      }
      // ===== 3. NPM =====
      if (cmd === "npm" || cmd === "npmpkg") {
        if (!q) return reply(`Usage: ${pfx}tools2 npm baileys\nExample: ${pfx}tools2 npm express`);
        await reply("⏳ Checking NPM...");
        const data = await fetchJson(`https://registry.npmjs.org/${encodeURIComponent(q.split(" ")[0])}`);
        if (data.error) return reply(`❌ NPM package not found: ${q}`);
        const latest = data["dist-tags"]?.latest;
        const v = data.versions[latest];
        return reply(`📦 *NPM - ${data.name}*\n\n📝 ${v.description || data.description || "No desc"}\n📌 Version: *${latest}*\n👤 Author: ${v.author?.name || data.author?.name || "Unknown"}\n📅 Published: ${data.time[latest]?.slice(0, 10) || ""}\n📄 License: ${v.license || "N/A"}\n🔗 https://www.npmjs.com/package/${data.name}\n\n*INSTALL:*\n\`npm install ${data.name}\`\n\n*IN TERMUX:*\n\`npm install ${data.name}\``);
      }
      // ===== 4. PYPI / PIP =====
      if (cmd === "pypi" || cmd === "pip") {
        if (!q) return reply(`Usage: ${pfx}tools2 pypi requests`);
        const data = await fetchJson(`https://pypi.org/pypi/${encodeURIComponent(q.split(" ")[0])}/json`);
        if (data.message) return reply(`❌ PyPI package not found: ${q}`);
        const info = data.info;
        return reply(`🐍 *PYPI - ${info.name}*\n\n📝 ${(info.summary || "").slice(0, 200)}\n📌 Version: *${info.version}*\n👤 Author: ${info.author || "Unknown"}\n🔗 ${info.home_page || info.project_url}\n\n*INSTALL:*\n\`pip install ${info.name}\``);
      }
      // ===== 5. DOCKER =====
      if (cmd === "docker") {
        if (!q) return reply(`Usage: ${pfx}tools2 docker nginx`);
        const name = q.includes("/") ? q : `library/${q}`;
        const data = await fetchJson(`https://hub.docker.com/v2/repositories/${name}/`);
        if (data.detail) return reply(`❌ Docker image not found: ${q}`);
        return reply(`🐳 *DOCKER - ${data.name}*\n\n📝 ${(data.description || "").slice(0, 200)}\n⭐ Stars: ${data.star_count} | 📥 Pulls: ${data.pull_count}\n\n*PULL:*\n\`docker pull ${data.namespace}/${data.name}\``);
      }
      // ===== 6. APK =====
      if (cmd === "apk") {
        if (!q) return reply(`Usage: ${pfx}tools2 apk whatsapp`);
        const app = q.toLowerCase().replace(/\s/g, "-");
        return reply(`📱 *APK - ${q}*\n\nDownload APK (Free, No Login):\n\n1. APKPure:\nhttps://apkpure.com/search?q=${encodeURIComponent(q)}\n\n2. APKMirror:\nhttps://www.apkmirror.com/?post_type=app_release&searchtype=apk&s=${encodeURIComponent(q)}\n\n3. Uptodown:\nhttps://en.uptodown.com/android/search/${encodeURIComponent(q)}\n\n4. Direct Search:\nhttps://apkpure.com/${app}/com.${app}/download\n\n⚠️ Only download from trusted sites!`);
      }
      // ===== 7. PLAYSTORE =====
      if (cmd === "playstore" || cmd === "play" || cmd === "app") {
        if (!q) return reply(`Usage: ${pfx}tools2 playstore whatsapp`);
        return reply(`🎮 *PLAYSTORE - ${q}*\n\n🔗 PlayStore:\nhttps://play.google.com/store/search?q=${encodeURIComponent(q)}&c=apps\n\n📱 APKPure:\nhttps://apkpure.com/search?q=${encodeURIComponent(q)}\n\n🍎 AppStore (iOS):\nhttps://apps.apple.com/us/search?term=${encodeURIComponent(q)}`);
      }
      // ===== 8. MODAPK =====
      if (cmd === "modapk") {
        if (!q) return reply(`Usage: ${pfx}tools2 modapk whatsapp`);
        return reply(`⚠️ *MOD APK - ${q}*\n\nSearch Mod APK:\nhttps://happyMod.com/search.html?q=${encodeURIComponent(q)}\nhttps://moddroid.com/search/${encodeURIComponent(q)}\n\n⚠️ WARNING: Mod APKs can contain malware! Use official apps only.\nPRIME MD does NOT recommend mod APKs.`);
      }
      // ===== 9. APKMIRROR =====
      if (cmd === "apkmirror") {
        if (!q) return reply(`Usage: ${pfx}tools2 apkmirror whatsapp`);
        return reply(`📱 *APKMIRROR - ${q}*\n\nhttps://www.apkmirror.com/?post_type=app_release&searchtype=apk&s=${encodeURIComponent(q)}`);
      }
      // ===== 10. FONT =====
      if (cmd === "font") {
        if (!q) return reply(`Usage: ${pfx}tools2 font Poppins`);
        return reply(`🔤 *FONT - ${q}*\n\nGoogle Fonts:\nhttps://fonts.google.com/specimen/${encodeURIComponent(q)}\n\nDownload:\nhttps://fonts.google.com/download?family=${encodeURIComponent(q)}\n\nDaFont:\nhttps://www.dafont.com/search.php?q=${encodeURIComponent(q)}`);
      }
      // ===== 11. ICON =====
      if (cmd === "icon") {
        if (!q) return reply(`Usage: ${pfx}tools2 icon heart`);
        return reply(`🎨 *ICON - ${q}*\n\nFlaticon:\nhttps://www.flaticon.com/search?word=${encodeURIComponent(q)}\n\nIcons8:\nhttps://icons8.com/icons/set/${encodeURIComponent(q)}\n\nEmoji:\nhttps://emojipedia.org/search/?q=${encodeURIComponent(q)}`);
      }
      // ===== 12. WALLPAPER =====
      if (cmd === "wallpaper") {
        if (!q) return reply(`Usage: ${pfx}tools2 wallpaper nature`);
        await reply("⏳ Finding wallpaper...");
        const data = await fetchJson(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=3`);
        if (!data.results?.length) return reply(`Wallpapers:\nhttps://wallhaven.cc/search?q=${encodeURIComponent(q)}\nhttps://unsplash.com/s/photos/${encodeURIComponent(q)}`);
        const img = data.results[0];
        return sock.sendMessage(from, { image: { url: img.url }, caption: `🖼️ *WALLPAPER - ${q}*\n\nMore: https://wallhaven.cc/search?q=${encodeURIComponent(q)}` }, { quoted: m });
      }
      // ===== 13. RINGTONE =====
      if (cmd === "ringtone") {
        if (!q) return reply(`Usage: ${pfx}tools2 ringtone iphone`);
        return reply(`🔔 *RINGTONE - ${q}*\n\nZedge:\nhttps://www.zedge.net/find/ringtones/${encodeURIComponent(q)}\n\nMobCup:\nhttps://mobcup.net/browse/ringtones/${encodeURIComponent(q)}\n\nAudiko:\nhttps://audiko.net/search?search=${encodeURIComponent(q)}`);
      }
      // ===== 14. VSCODE EXTENSION =====
      if (cmd === "vscode" || cmd === "extension") {
        if (!q) return reply(`Usage: ${pfx}tools2 vscode prettier`);
        return reply(`💻 *VSCODE EXT - ${q}*\n\nMarketplace:\nhttps://marketplace.visualstudio.com/search?term=${encodeURIComponent(q)}\n\nInstall in VSCode:\n\`code --install-extension ${q}\``);
      }
      return reply("❌ Unknown. Type .tools2 menu");
    } catch (e) { console.log("[TOOLS2 ERROR]", e.message); return reply("❌ Tools2 failed. Try again."); }
  }
};
