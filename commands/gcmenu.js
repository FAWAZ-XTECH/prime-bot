const fs = require("fs-extra");
const path = require("path");

module.exports = {
  name: "menu",
  aliases: ["grouphelp", "gchelp", "gclist"],
  category: "general",
  desc: "Show all commands - .menu / .menu group",
  ownerOnly: false, mainOwnerOnly: false,

  async execute({ sock, from, args, reply }) {
    const category = (args[0] || "all").toLowerCase();

    // ===== LOAD ALL COMMANDS FROM FOLDER =====
    let cmds = [];
    try {
      const files = fs.readdirSync(path.join(__dirname)).filter(f => f.endsWith(".js"));
      for (const f of files) {
        try {
          delete require.cache[require.resolve(path.join(__dirname, f))];
          const c = require(path.join(__dirname, f));
          if (c.name) cmds.push({ name: c.name, category: (c.category || "general").toLowerCase(), desc: c.desc || "" });
        } catch {}
      }
    } catch {}

    // Fallback if folder scan fails - hardcoded group list
    if (!cmds.length) {
      cmds = [
        { name: "tagall", category: "group" }, { name: "hidetag", category: "group" },
        { name: "open", category: "group" }, { name: "close", category: "group" },
        { name: "kick", category: "group" }, { name: "add", category: "group" },
        { name: "mute", category: "group" }, { name: "unmute", category: "group" },
        { name: "promote", category: "group" }, { name: "demote", category: "group" },
        { name: "admins", category: "group" }, { name: "groupinfo", category: "group" },
        { name: "setgrouppp", category: "group" }, { name: "setgcname", category: "group" },
        { name: "setgcdesc", category: "group" }, { name: "link", category: "group" },
        { name: "revoke", category: "group" }, { name: "request", category: "group" },
        { name: "accept", category: "group" }, { name: "reject", category: "group" },
        { name: "activetag", category: "group" }, { name: "inactivetag", category: "group" },
        { name: "ghosttag", category: "group" },
      ];
    }

    // ===== .menu group - ONLY GROUP COMMANDS =====
    if (category === "group" || category === "gc" || category === "groups") {
      const group = cmds.filter(c => c.category === "group");
      let text = `╔═══════════════════╗\n`;
      text += `   👥 *PRIME MD - GROUP MENU*\n`;
      text += `╚═══════════════════╝\n\n`;

      text += `*📌 TAG COMMANDS*\n`;
      text += `➣ .tagall <text>\n`;
      text += `➣ .tagall admins <text>\n`;
      text += `➣ .tagall hide <text>\n`;
      text += `➣ .hidetag <text>\n`;
      text += `➣ .activetag [days]\n`;
      text += `➣ .inactivetag [days]\n`;
      text += `➣ .ghosttag\n\n`;

      text += `*🔨 MEMBER CONTROL*\n`;
      text += `➣ .kick @user\n`;
      text += `➣ .add 92300xxxxxxx\n`;
      text += `➣ .mute @user\n`;
      text += `➣ .unmute @user\n`;
      text += `➣ .promote @user\n`;
      text += `➣ .demote @user\n\n`;

      text += `*🔒 GROUP SETTINGS*\n`;
      text += `➣ .open\n`;
      text += `➣ .close\n`;
      text += `➣ .setgcname <name>\n`;
      text += `➣ .setgcdesc <desc>\n`;
      text += `➣ .setgrouppp (with image)\n\n`;

      text += `*🔗 LINK & REQUESTS*\n`;
      text += `➣ .link\n`;
      text += `➣ .revoke\n`;
      text += `➣ .request\n`;
      text += `➣ .accept @user / all\n`;
      text += `➣ .reject @user / all\n\n`;

      text += `*ℹ️ INFO*\n`;
      text += `➣ .admins\n`;
      text += `➣ .groupinfo\n\n`;
      text += `Total Group Cmds: *${group.length}*\n`;
      text += `⚡ PRIME MD`;

      return reply(text);
    }

    // ===== .menu - ALL COMMANDS BY CATEGORY =====
    const cats = [...new Set(cmds.map(c => c.category))];
    let text = `╔═══════════════════╗\n`;
    text += `   ⚡ *PRIME MD - MAIN MENU*\n`;
    text += `╚═══════════════════╝\n\n`;
    text += `👋 Hi! Total Cmds: *${cmds.length}*\n\n`;
    for (const cat of cats) {
      text += `*${cat.toUpperCase()}*\n`;
      cmds.filter(c => c.category === cat).forEach(c => {
        text += `➣ .${c.name}\n`;
      });
      text += `\n`;
    }
    text += `Type: *.menu group* for group cmds only\n⚡ PRIME MD`;
    return reply(text);
  }
};
