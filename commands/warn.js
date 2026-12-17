const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "database");
function getFile(botId) { return path.join(DIR, `warn_${botId}.json`); }
function getBotId(sock, fallback) { return String(fallback || sock?.sessionBotId || sock?.user?.id || "").split(":")[0].replace(/\D/g, ""); }
function load(botId) { try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; } }
function save(botId, db) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(db, null, 2)); }

module.exports = {
  name: "warn",
  aliases: ["unwarn", "resetwarn", "warnings", "warnlist", "warns"],
  category: "group",
  desc: "Warn system - .warn @user <reason> | .unwarn | .resetwarn | .warnings",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, isOwner, reply, number, config, prefix }) {
    const pfx = prefix || ".";
    const body = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").toLowerCase();
    let cmd = (args[0] || "").toLowerCase();
    let rest = args.slice(1);
    const alias = body.split(" ")[0].replace(/^[.!]/, "");
    const all = ["unwarn", "resetwarn", "warnings", "warnlist", "warns"];
    if (all.includes(alias)) { cmd = alias; rest = args; }
    else if (args.length && all.includes(args[0].toLowerCase())) { cmd = args[0].toLowerCase(); rest = args.slice(1); }
    if (!cmd) cmd = "menu";

    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");

    // Check admin
    let isAdmin = isOwner;
    try {
      const meta = await sock.groupMetadata(from);
      const me = meta.participants.find(p => p.id.includes(sender) || sender.includes(p.id.split("@")[0].split(":")[0]));
      if (me?.admin === "admin" || me?.admin === "superadmin") isAdmin = true;
    } catch {}
    if (!isAdmin && cmd !== "warnings") return reply("⛔ Only group admins.");

    const botId = getBotId(sock, number || config?.botId);
    const db = load(botId);
    if (!db[from]) db[from] = {};

    const getTarget = () => {
      const q = m.message?.extendedTextMessage?.contextInfo?.participant;
      const men = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
      if (men) return men;
      if (q) return q;
      if (rest[0]) { const n = String(rest[0]).replace(/[^0-9]/g, ""); if (n) return n + "@s.whatsapp.net"; }
      return null;
    };

    // ===== MENU =====
    if (cmd === "menu") {
      return reply(`⚠️ *WARN SYSTEM*\n\n.warn @user <reason> - Warn user (3 warns = kick)\n.unwarn @user - Remove 1 warn\n.resetwarn @user - Clear all warns\n.warnings @user - Check warns\n.warnlist - All warned users\n\nMax warns: 3 = Auto Kick\n⚡ PRIME MD`);
    }

    // ===== WARN =====
    if (cmd === "warn") {
      const target = getTarget();
      if (!target) return reply(`Usage: ${pfx}warn @user <reason>\nExample: ${pfx}warn @John Spamming`);
      const reason = rest.filter(a => !a.includes("@") && !/^[0-9]+$/.test(a)).join(" ") || "No reason";
      if (!db[from][target]) db[from][target] = { count: 0, reasons: [] };
      db[from][target].count++;
      db[from][target].reasons.push({ reason, by: sender, date: new Date().toISOString().slice(0, 10) });
      const count = db[from][target].count;
      save(botId, db);

      if (count >= 3) {
        // Auto kick on 3 warns
        delete db[from][target]; save(botId, db);
        try { await sock.groupParticipantsUpdate(from, [target], "remove"); } catch {}
        return sock.sendMessage(from, { text: `🚫 @${target.split("@")[0]} KICKED!\nReason: Reached 3 warns\nLast warn: ${reason}\n\n⚡ PRIME MD`, mentions: [target] });
      }
      return sock.sendMessage(from, { text: `⚠️ *WARN ${count}/3*\n\nUser: @${target.split("@")[0]}\nReason: ${reason}\nWarned by: @${sender.split("@")[0]}\n\n${3 - count} more warn(s) = Kick!`, mentions: [target, sender] });
    }

    // ===== UNWARN - Remove 1 warn =====
    if (cmd === "unwarn") {
      const target = getTarget();
      if (!target) return reply(`Usage: ${pfx}unwarn @user`);
      if (!db[from][target] || db[from][target].count === 0) return reply(`✅ @${target.split("@")[0]} has no warns.`);
      db[from][target].count--;
      db[from][target].reasons.pop();
      if (db[from][target].count === 0) delete db[from][target];
      save(botId, db);
      return sock.sendMessage(from, { text: `✅ *UNWARNED*\n\nUser: @${target.split("@")[0]}\nRemaining warns: *${db[from][target]?.count || 0}/3*`, mentions: [target] });
    }

    // ===== RESETWARN - Clear all warns =====
    if (cmd === "resetwarn") {
      const target = getTarget();
      if (!target) return reply(`Usage: ${pfx}resetwarn @user`);
      if (!db[from][target]) return reply(`✅ @${target.split("@")[0]} has no warns.`);
      delete db[from][target]; save(botId, db);
      return sock.sendMessage(from, { text: `🔄 *WARNS RESET*\n\nUser: @${target.split("@")[0]}\nAll warns cleared! Now 0/3`, mentions: [target] });
    }

    // ===== WARNINGS - Check one user =====
    if (cmd === "warnings" || cmd === "warns") {
      const target = getTarget() || sender;
      const w = db[from][target];
      if (!w || w.count === 0) return reply(`✅ @${target.split("@")[0]} has *0/3* warns. Clean!`);
      let txt = `⚠️ *WARNINGS - @${target.split("@")[0]}*\n\nCount: *${w.count}/3*\n\n`;
      w.reasons.forEach((r, i) => txt += `${i + 1}. ${r.reason} - ${r.date}\n`);
      txt += `\n${3 - w.count} more = Kick`;
      return sock.sendMessage(from, { text: txt, mentions: [target] }, { quoted: m });
    }

    // ===== WARNLIST - All warned =====
    if (cmd === "warnlist") {
      const entries = Object.entries(db[from]);
      if (!entries.length) return reply("✅ No one is warned in this group!");
      let txt = `⚠️ *WARN LIST*\n\n`;
      entries.forEach(([id, w], i) => txt += `${i + 1}. @${id.split("@")[0]} - ${w.count}/3 - ${w.reasons[w.reasons.length - 1]?.reason || ""}\n`);
      return sock.sendMessage(from, { text: txt, mentions: entries.map(([id]) => id) }, { quoted: m });
    }

    return reply("❌ Unknown. Type .warn menu");
  }
};
