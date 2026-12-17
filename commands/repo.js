module.exports = {
  name: "repo",
  aliases: ["repository", "sc", "source", "script", "github"],
  category: "general",
  desc: "Send bot repo link - .repo",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, reply, prefix }) {
    const pfx = prefix || ".";
    const cmd = (args[0] || "").toLowerCase();

    // .repo menu - show all repo cmds
    if (cmd === "menu") {
      return reply(`📦 *REPO CMDS*\n\n.repo - Bot repo link\n.repo clone - Git clone cmd\n.repo zip - Download ZIP\n.repo npm - Install cmds\n.repo deploy - Deploy guide\n\n⚡ PRIME MD`);
    }

    // .repo clone
    if (cmd === "clone") {
      return reply(`📦 *GIT CLONE*\n\n\`git clone https://github.com/FAWAZ-XTECH/prime-bot.git\`\n\`cd prime-bot\`\n\`npm install\`\n\`node index.js\`\n\n⚡ PRIME MD`);
    }

    // .repo zip
    if (cmd === "zip") {
      return reply(`📦 *DOWNLOAD ZIP*\n\nhttps://github.com/FAWAZ-XTECH/prime-bot/archive/refs/heads/main.zip\n\nExtract > npm install > node index.js`);
    }

    // .repo npm
    if (cmd === "npm") {
      return reply(`📦 *NPM INSTALL*\n\n\`npm install\`\n\nIf error:\n\`rm -rf node_modules package-lock.json\`\n\`npm install\`\n\nStart:\n\`node index.js\``);
    }

    // .repo deploy
    if (cmd === "deploy") {
      return reply(`🚀 *DEPLOY PRIME BOT*\n\n1. Render: render.com > New Web Service > Connect Repo > Start: node index.js\n2. Railway: railway.app > Deploy from GitHub\n3. Heroku: heroku create > git push heroku main\n4. Panel: Upload ZIP > npm install > node index.js\n\nRepo: https://github.com/FAWAZ-XTECH/prime-bot`);
    }

    // Default: .repo - Main repo card
    return sock.sendMessage(from, {
      text: `📦 *PRIME MD - REPO*\n\n⭐ Star + Fork the repo!\n\n🔗 *Repository:*\nhttps://github.com/FAWAZ-XTECH/prime-bot\n\n📥 *Clone:*\n\`git clone https://github.com/FAWAZ-XTECH/prime-bot.git\`\n\n📦 *ZIP:*\nhttps://github.com/FAWAZ-XTECH/prime-bot/archive/refs/heads/main.zip\n\n⚙️ *Install:*\n\`npm install\`\n\`node index.js\`\n\n*More:*\n${pfx}repo clone\n${pfx}repo zip\n${pfx}repo npm\n${pfx}repo deploy\n\n⚡ PRIME MD | FAWAZ-XTECH`,
    }, { quoted: m });
  }
};
