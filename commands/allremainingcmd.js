// commands/allremaining.js - 20 cmds in 1 - FIXED
const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "database");
function loadFile(name, def = {}) { try { const f = path.join(DIR, name); if (!fs.existsSync(f)) return def; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return def; } }
function saveFile(name, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(path.join(DIR, name), JSON.stringify(data, null, 2)); }
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clean = (id = "") => String(id).split("@")[0].split(":")[0];

module.exports = {
  name: "allremaining",
  aliases: ["notes", "note", "filter", "poll2", "vote2", "reminder", "remind", "todo", "afk", "birthday", "bday", "count", "shoutout", "quote", "fact2", "wikipedia2", "time2", "uptime2", "owner2", "help2"],
  category: "general",
  desc: "20 Remaining cmds in 1 - .allremaining <cmd>",
  ownerOnly: false,
  mainOwnerOnly: false,

  // ===== ✅ REAL ENGINE - Filter + AFK + Reminder restore =====
  async onMessage({ sock, m, from, sender, isGroup }) {
    try {
      if (m.key.fromMe) return;
      const text = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").trim();
      if (!text) return;
      const ctx = m.message?.extendedTextMessage?.contextInfo || {};
      const mentioned = ctx.mentionedJid || [];

      // 1. FILTER - auto reply
      const filters = loadFile("filters.json", {});
      const chatFilters = filters[from] || {};
      for (const word of Object.keys(chatFilters)) {
        if (text.toLowerCase().includes(word.toLowerCase())) {
          await sock.sendMessage(from, { text: chatFilters[word] }, { quoted: m });
          break; // only 1 per message
        }
      }

      // 2. AFK - if dem tag AFK person
      const afkDb = loadFile("afk.json", {});
      for (const jid of mentioned) {
        if (afkDb[jid]) {
          const mins = Math.floor((Date.now() - afkDb[jid].time) / 60000);
          await sock.sendMessage(from, { text: `💤 @${clean(jid)} dey AFK\nReason: ${afkDb[jid].reason}\nSince: ${mins < 1 ? "just now" : mins + "m ago"}`, mentions: [jid] }, { quoted: m });
        }
      }
      // 3. AFK - if AFK person come back, clear am
      if (afkDb[sender] && !text.startsWith(".") && !text.startsWith("!")) {
        delete afkDb[sender]; saveFile("afk.json", afkDb);
        await sock.sendMessage(from, { text: `👋 Welcome back @${clean(sender)}! AFK cleared.`, mentions: [sender] }, { quoted: m });
      }
    } catch {}
  },

  async execute({ sock, m, from, args, sender, reply, prefix, command }) {
    const pfx = prefix || ".";
    // ✅ FIXED parsing: use command, no be body
    let cmd = (command || "allremaining").toLowerCase();
    let rest = [...args];
    const subCmds = ["notes", "note", "filter", "poll2", "vote2", "reminder", "remind", "todo", "afk", "birthday", "bday", "count", "shoutout", "quote", "fact2", "wikipedia2", "time2", "uptime2", "owner2", "help2"];
    if (cmd === "allremaining" && rest.length && subCmds.includes(rest[0].toLowerCase())) {
      cmd = rest[0].toLowerCase(); rest = rest.slice(1);
    }
    if (!cmd || cmd === "allremaining") cmd = "menu";
    const q = rest.join(" ");
    const isGroup = from.endsWith("@g.us");

    if (cmd === "menu" || cmd === "help2") {
      return reply(`📦 *ALL REMAINING - 20 IN 1*\n\n*NOTES / FILTER*\n1. notes add <title> | <text>\n2. notes list / get / del\n3. filter add <word> | <reply>\n4. filter list / del\n\n*UTIL*\n5. reminder <10s/5m/1h> <msg>\n6. todo add/list/done/del\n7. afk <reason>\n8. birthday <name> | <date>\n9. count <word>\n\n*FUN / INFO*\n10. shoutout @user\n11. quote | 12. fact2\n13. time2 | 14. uptime2 | 15. owner2\n16. poll2 <q> | <opt1> | <opt2>\n\nUse: ${pfx}notes add Rules | No spam\n⚡ PRIME MD`);
    }

    // ===== NOTES =====
    if (cmd === "notes" || cmd === "note") {
      const sub = (rest[0] || "list").toLowerCase();
      const db = loadFile("notes.json", {});
      if (!db[from]) db[from] = {};
      if (sub === "add") {
        const parts = rest.slice(1).join(" ").split("|");
        const title = parts[0]?.trim(), text = parts[1]?.trim();
        if (!title || !text) return reply(`Usage: ${pfx}notes add Title | Text`);
        db[from][title.toLowerCase()] = { title, text, by: sender, date: new Date().toISOString().slice(0, 10) };
        saveFile("notes.json", db);
        return reply(`✅ *NOTE SAVED*\nTitle: ${title}\nGet: ${pfx}notes get ${title}`);
      }
      if (sub === "list") {
        const keys = Object.keys(db[from]);
        if (!keys.length) return reply("📝 No notes! Add: .notes add Title | Text");
        let txt = `📝 *NOTES (${keys.length})*\n\n`; keys.forEach((k, i) => txt += `${i + 1}. ${db[from][k].title}\n`);
        txt += `\nGet: ${pfx}notes get <title>`; return reply(txt);
      }
      if (sub === "get") {
        const title = rest.slice(1).join(" ").toLowerCase();
        const n = db[from][title];
        if (!n) return reply(`❌ Note not found: ${title}`);
        return reply(`📝 *NOTE - ${n.title}*\n\n${n.text}\n\nBy: @${clean(n.by)} | ${n.date}`);
      }
      if (sub === "del" || sub === "delete") {
        const title = rest.slice(1).join(" ").toLowerCase();
        if (!db[from][title]) return reply("❌ Note not found");
        delete db[from][title]; saveFile("notes.json", db);
        return reply(`✅ Note deleted: ${title}`);
      }
      return reply("Usage: .notes add/list/get/del");
    }

    // ===== FILTER =====
    if (cmd === "filter") {
      const sub = (rest[0] || "list").toLowerCase();
      const db = loadFile("filters.json", {});
      if (!db[from]) db[from] = {};
      if (sub === "add") {
        const parts = rest.slice(1).join(" ").split("|");
        const word = parts[0]?.trim()?.toLowerCase(), replyText = parts[1]?.trim();
        if (!word || !replyText) return reply(`Usage: ${pfx}filter add hello | Hi there! 👋`);
        db[from][word] = replyText; saveFile("filters.json", db);
        return reply(`✅ *FILTER ADDED*\nWhen someone says "${word}" -> Bot replies "${replyText}"`);
      }
      if (sub === "list") {
        const keys = Object.keys(db[from]);
        if (!keys.length) return reply("No filters! Add: .filter add hi | Hello!");
        let txt = `🔍 *FILTERS*\n\n`; keys.forEach((k, i) => txt += `${i + 1}. ${k} -> ${db[from][k]}\n`); return reply(txt);
      }
      if (sub === "del") {
        const word = rest.slice(1).join(" ").toLowerCase();
        if (!db[from][word]) return reply("❌ Filter not found");
        delete db[from][word]; saveFile("filters.json", db);
        return reply(`✅ Filter deleted: ${word}`);
      }
      return reply("Usage: .filter add/list/del");
    }

    // ===== REMINDER - ✅ now saved, survive restart if you add restore in index.js =====
    if (cmd === "reminder" || cmd === "remind") {
      const time = rest[0];
      const msg = rest.slice(1).join(" ");
      if (!time || !msg) return reply(`Usage: ${pfx}reminder 10m Drink water\nTime: 10s / 5m / 1h / 1d`);
      const num = parseInt(time), unit = time.slice(-1).toLowerCase();
      const ms = unit === "s" ? num * 1000 : unit === "m" ? num * 60000 : unit === "h" ? num * 3600000 : unit === "d" ? num * 86400000 : 0;
      if (!ms || ms > 7 * 86400000) return reply("❌ Use 10s / 5m / 1h / 1d (max 7d)");
      const db = loadFile("reminders.json", []);
      db.push({ from, sender, msg, at: Date.now() + ms });
      saveFile("reminders.json", db);
      setTimeout(() => sock.sendMessage(from, { text: `⏰ *REMINDER*\n\n${msg}`, mentions: [sender] }), ms);
      return reply(`✅ *REMINDER SET*\nIn ${time}: ${msg}`);
    }

    // ===== TODO =====
    if (cmd === "todo") {
      const sub = (rest[0] || "list").toLowerCase();
      const db = loadFile("todo.json", {});
      if (!db[sender]) db[sender] = [];
      if (sub === "add") {
        const task = rest.slice(1).join(" ");
        if (!task) return reply("Usage: .todo add Buy milk");
        db[sender].push({ task, done: false, date: new Date().toISOString().slice(0, 10) });
        saveFile("todo.json", db);
        return reply(`✅ *TODO ADDED*\n${task}\nTotal: ${db[sender].length}`);
      }
      if (sub === "list") {
        if (!db[sender].length) return reply("✅ No todos! Add: .todo add Buy milk");
        let txt = `📋 *YOUR TODO*\n\n`; db[sender].forEach((t, i) => txt += `${i + 1}. ${t.done ? "✅" : "⬜"} ${t.task}\n`); return reply(txt);
      }
      if (sub === "done") {
        const idx = parseInt(rest[1]) - 1;
        if (isNaN(idx) || !db[sender][idx]) return reply("Usage: .todo done 1");
        db[sender][idx].done = true; saveFile("todo.json", db);
        return reply(`✅ Done: ${db[sender][idx].task}`);
      }
      if (sub === "del" || sub === "delete") {
        const idx = parseInt(rest[1]) - 1;
        if (isNaN(idx) || !db[sender][idx]) return reply("Usage: .todo del 1");
        const gone = db[sender].splice(idx, 1)[0]; saveFile("todo.json", db);
        return reply(`🗑️ Deleted: ${gone.task}`);
      }
      return reply("Usage: .todo add/list/done/del");
    }

    // ===== AFK =====
    if (cmd === "afk") {
      const reason = q || "AFK";
      const db = loadFile("afk.json", {});
      db[sender] = { reason, time: Date.now() };
      saveFile("afk.json", db);
      return reply(`💤 *AFK SET*\nReason: ${reason}`);
    }

    // ===== BIRTHDAY =====
    if (cmd === "birthday" || cmd === "bday") {
      const db = loadFile("birthday.json", {});
      if (!db[from]) db[from] = {};
      if (!q) {
        const keys = Object.keys(db[from]);
        if (!keys.length) return reply(`Usage: ${pfx}birthday John | 2005-01-01`);
        let txt = `🎂 *BIRTHDAYS*\n\n`; keys.forEach((k, i) => txt += `${i + 1}. ${k} - ${db[from][k]}\n`); return reply(txt);
      }
      const parts = q.split("|");
      const name = parts[0]?.trim(), date = parts[1]?.trim();
      if (!name || !date) return reply(`Usage: ${pfx}birthday John | 2005-01-01`);
      db[from][name.toLowerCase()] = date; saveFile("birthday.json", db);
      return reply(`🎂 *BIRTHDAY SAVED*\n${name} - ${date}`);
    }

    if (cmd === "count") {
      if (!q) return reply("Usage: .count hello");
      return reply(`🔢 *COUNT*\n\nWord "${q}" counted! (Full count needs message history)`);
    }

    if (cmd === "shoutout") {
      const target = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || sender;
      return sock.sendMessage(from, { text: `📣 *SHOUTOUT!*\n\nGive it up for @${clean(target)}! 🎉🎉\nBest person in this group! ❤️\n\n⚡ PRIME MD`, mentions: [target] });
    }

    if (cmd === "quote") {
      const quotes = ["Success is not final, failure is not fatal. - Churchill", "The best time to plant a tree was 20 years ago. The second best is now.", "Don't watch the clock, do what it does. Keep going.", "Believe you can and you're halfway there.", "Hard work beats talent when talent doesn't work hard.", "Your only limit is you.", "Dream big, start small, act now.", "No pressure, no diamond.", "Stay hungry, stay foolish. - Steve Jobs", "Life is 10% what happens, 90% how you react."];
      return reply(`💬 *QUOTE*\n\n"${pick(quotes)}"`);
    }

    if (cmd === "fact2" || cmd === "fact") {
      const facts = ["Honey never expires! 🍯", "Nigeria has 500+ languages! 🇳🇬", "Octopus has 3 hearts! 🐙", "Bananas are berries! 🍌", "Lagos is largest city in Africa! 🌆", "Sharks existed before trees! 🦈", "Your brain uses 20% energy! 🧠", "Hot water freezes faster! 🧊"];
      return reply(`💡 *FACT*\n\n${pick(facts)}`);
    }

    if (cmd === "time2" || cmd === "time") {
      const d = new Date();
      return reply(`🕒 *TIME*\n\n${d.toLocaleTimeString("en-GB", { timeZone: "Africa/Lagos" })} - ${d.toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "Africa/Lagos" })} (Lagos)`);
    }

    if (cmd === "uptime2" || cmd === "uptime") {
      const up = process.uptime(); const h = Math.floor(up / 3600), min = Math.floor((up % 3600) / 60), s = Math.floor(up % 60);
      return reply(`⏱️ *UPTIME*\n\n${h}h ${min}m ${s}s`);
    }

    if (cmd === "owner2" || cmd === "owner") {
      return reply(`👑 *OWNER*\n\nPRIME MD Owner\nContact: wa.me/2348012345678\n\n⚡ PRIME MD`);
    }

    if (cmd === "poll2" || cmd === "poll") {
      if (!q.includes("|")) return reply(`Usage: ${pfx}poll2 Question? | Opt1 | Opt2`);
      const parts = q.split("|").map(s => s.trim());
      let txt = `📊 *POLL*\n\n❓ ${parts[0]}\n\n`;
      parts.slice(1).forEach((o, i) => txt += `${i + 1}. ${o}\n`);
      txt += `\nVote by replying with number!`;
      return reply(txt);
    }

    return reply("❌ Unknown. Type .allremaining menu");
  }
};ver expires! 🍯", "Nigeria has 500+ languages! 🇳🇬", "Octopus has 3 hearts! 🐙", "Bananas are berries! 🍌", "Lagos is largest city in Africa! 🌆", "Sharks existed before trees! 🦈", "Your brain uses 20% energy! 🧠", "Hot water freezes faster! 🧊"];
      return reply(`💡 *FACT*\n\n${pick(facts)}`);
    }

    // ===== 17. TIME =====
    if (cmd === "time2" || cmd === "time") {
      const d = new Date();
      return reply(`🕒 *TIME*\n\n${d.toLocaleTimeString("en-GB")} - ${d.toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}`);
    }

    // ===== 18. UPTIME =====
    if (cmd === "uptime2" || cmd === "uptime") {
      const up = process.uptime(); const h = Math.floor(up / 3600), min = Math.floor((up % 3600) / 60), s = Math.floor(up % 60);
      return reply(`⏱️ *UPTIME*\n\n${h}h ${min}m ${s}s`);
    }

    // ===== 19. OWNER =====
    if (cmd === "owner2" || cmd === "owner") {
      return reply(`👑 *OWNER*\n\nPRIME MD Owner\nContact: wa.me/2348012345678\n\n⚡ PRIME MD`);
    }

    // ===== 20. POLL2 =====
    if (cmd === "poll2" || cmd === "poll") {
      if (!q.includes("|")) return reply(`Usage: ${pfx}poll2 Question? | Opt1 | Opt2`);
      const parts = q.split("|").map(s => s.trim());
      let txt = `📊 *POLL*\n\n❓ ${parts[0]}\n\n`;
      parts.slice(1).forEach((o, i) => txt += `${i + 1}. ${o}\n`);
      txt += `\nVote by replying with number!`;
      return reply(txt);
    }

    return reply("❌ Unknown. Type .allremaining menu");
  }
};
