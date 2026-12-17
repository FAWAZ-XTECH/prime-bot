module.exports = {
  name: "control",
  aliases: ["ctrl", "c"],
  category: "owner",
  desc: "1 cmd = 3 features: mode, sudo, ban",
  ownerOnly: true, // Session Owner / Main Owner / Sudo only

  async execute({ sock, m, from, args, number, isMainOwner, isSessionOwner, config, reply }) {

    const sub = (args[0] || "").toLowerCase();
    const rest = args.slice(1);

    // ===== FEATURE 1: MODE =====
    // .control mode public / private
    if (sub === "mode") {
      const mode = (rest[0] || "").toLowerCase();
      if (!["public", "private"].includes(mode)) {
        return reply("Usage:\n.control mode public\n.control mode private");
      }
      const fs = require("fs-extra");
      await fs.ensureDir("./database");
      fs.writeFileSync(`./database/mode_${number}.json`, JSON.stringify({ mode }));
      return reply(`✅ Mode set to *${mode}* for THIS session only.\nUser 2 NOT affected.`);
    }

    // ===== FEATURE 2: SUDO =====
    // .control sudo add 92300xxxxxxx
    // .control sudo del 92300xxxxxxx
    if (sub === "sudo") {
      const action = (rest[0] || "").toLowerCase();
      const target = String(rest[1] || "").replace(/[^0-9]/g, "");
      if (!["add", "del", "list"].includes(action)) {
        return reply("Usage:\n.control sudo add 92300xxxx\n.control sudo del 92300xxxx\n.control sudo list");
      }
      const fs = require("fs-extra");
      await fs.ensureDir("./database");
      const file = `./database/sudo_${number}.json`;
      let db = { sudo: [] };
      if (fs.existsSync(file)) db = JSON.parse(fs.readFileSync(file, "utf8"));

      if (action === "list") {
        return reply(`👑 SUDO for this session:\n${db.sudo.length ? db.sudo.map(n => "• " + n).join("\n") : "None"}`);
      }
      if (!target) return reply("Give number. Example: .control sudo add 92300xxxx");
      if (action === "add") {
        if (!db.sudo.includes(target)) db.sudo.push(target);
        fs.writeFileSync(file, JSON.stringify(db));
        return reply(`✅ Sudo added: ${target}`);
      }
      if (action === "del") {
        db.sudo = db.sudo.filter(n => n !== target);
        fs.writeFileSync(file, JSON.stringify(db));
        return reply(`✅ Sudo removed: ${target}`);
      }
    }

    // ===== FEATURE 3: BAN =====
    // .control ban 92300xxxxxxx - Main Owner ONLY
    if (sub === "ban") {
      if (!isMainOwner) return reply("🔐 Main Owner only. +923092204205");
      const target = String(rest[0] || "").replace(/[^0-9]/g, "");
      if (!target) return reply("Usage: .control ban 92300xxxx");
      const fs = require("fs-extra");
      await fs.ensureDir("./database");
      const file = `./database/banned.json`;
      let db = { banned: [] };
      if (fs.existsSync(file)) db = JSON.parse(fs.readFileSync(file, "utf8"));
      if (!db.banned.includes(target)) db.banned.push(target);
      fs.writeFileSync(file, JSON.stringify(db));
      // Also update config in memory
      if (!config.bannedNumbers.includes(target)) config.bannedNumbers.push(target);
      return reply(`🚫 Banned from ALL sessions: ${target}`);
    }

    // ===== HELP - if no sub =====
    return reply(
      `⚡ *PRIME MD - CONTROL*\n\n` +
      `1️⃣ .control mode public / private\n` +
      `2️⃣ .control sudo add / del / list\n` +
      `3️⃣ .control ban 92300xxxx (Main Owner only)\n\n` +
      `Example: .control mode private`
    );
  }
};
