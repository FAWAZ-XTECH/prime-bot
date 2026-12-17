const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");
const util = require("util");
const execPromise = util.promisify(exec);

const DIR = path.join(__dirname, "..", "database");
function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function loadJson(file, def = {}) {
  try { if (!fs.existsSync(file)) return def; return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return def; }
}
function saveJson(file, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(file, JSON.stringify(data, null, 2)); }

module.exports = {
  name: "owner",
  aliases: ["own", "sudo"],
  category: "owner",
  desc: "20 Owner cmds in 1 file - .owner <cmd>",
  ownerOnly: true,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, isOwner, reply, number, config, prefix }) {
    if (!isOwner) return reply("⛔ Owner Only.");
    const pfx = prefix || ".";
    const cmd = (args[0] || "menu").toLowerCase();
    const rest = args.slice(1);
    const botId = digits(number || config?.botId || sock.user?.id);
    const getTarget = () => {
      const quoted = m.message?.extendedTextMessage?.contextInfo?.participant;
      const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
      if (quoted) return quoted;
      if (mentioned) return mentioned;
      if (rest[0]) { const n = String(rest[0]).replace(/[^0-9]/g, ""); if (n) return n + "@s.whatsapp.net"; }
      return null;
    };

    // ===== 1. MENU =====
    if (cmd === "menu" || cmd === "help" || cmd === "list") {
      return reply(`👑 *OWNER MENU - 20 CMDS*\n\n1. ${pfx}owner mode public/self\n2. ${pfx}owner block @user\n3. ${pfx}owner unblock @user\n4. ${pfx}owner blocklist\n5. ${pfx}owner broadcast <text>\n6. ${pfx}owner bcgroup <text>\n7. ${pfx}owner setpp (with image)\n8. ${pfx}owner setbio <text>\n9. ${pfx}owner setname <name>\n10. ${pfx}owner restart\n11. ${pfx}owner shutdown\n12. ${pfx}owner eval <code>\n13. ${pfx}owner shell <cmd>\n14. ${pfx}owner ban @user\n15. ${pfx}owner unban @user\n16. ${pfx}owner banlist\n17. ${pfx}owner join <link>\n18. ${pfx}owner leave\n19. ${pfx}owner setprefix <prefix>\n20. ${pfx}owner autoread on/off\n\n⚡ PRIME MD`);
    }

    // ===== 2. MODE PUBLIC / SELF =====
    if (cmd === "mode") {
      const mode = (rest[0] || "").toLowerCase();
      if (!["public", "self", "private"].includes(mode)) return reply(`Usage: ${pfx}owner mode public / self`);
      const f = path.join(DIR, `mode_${botId}.json`);
      saveJson(f, { mode });
      // Update live config if sessionManager reads it
      if (config) config.mode = mode;
      return reply(`✅ Mode set to *${mode.toUpperCase()}*\n${mode === "self" ? "Only owner can use bot." : "Everyone can use bot."}`);
    }

    // ===== 3. BLOCK =====
    if (cmd === "block") {
      const t = getTarget();
      if (!t) return reply(`Usage: ${pfx}owner block @user`);
      try { await sock.updateBlockStatus(t, "block"); return reply(`✅ Blocked @${t.split("@")[0]}`); } catch { return reply("❌ Failed to block."); }
    }

    // ===== 4. UNBLOCK =====
    if (cmd === "unblock") {
      const t = getTarget();
      if (!t) return reply(`Usage: ${pfx}owner unblock @user`);
      try { await sock.updateBlockStatus(t, "unblock"); return reply(`✅ Unblocked @${t.split("@")[0]}`); } catch { return reply("❌ Failed to unblock."); }
    }

    // ===== 5. BLOCKLIST =====
    if (cmd === "blocklist") {
      try {
        const list = await sock.fetchBlocklist();
        if (!list.length) return reply("✅ Blocklist empty.");
        let txt = `🚫 *BLOCKLIST (${list.length})*\n\n`;
        list.forEach((j, i) => { txt += `${i + 1}. @${j.split("@")[0]}\n`; });
        return sock.sendMessage(from, { text: txt, mentions: list });
      } catch { return reply("❌ Failed to fetch blocklist."); }
    }

    // ===== 6. BROADCAST ALL CHATS =====
    if (cmd === "broadcast" || cmd === "bc" || cmd === "bcall") {
      const text = rest.join(" ");
      if (!text) return reply(`Usage: ${pfx}owner broadcast Hello everyone`);
      await reply("⏳ Broadcasting...");
      try {
        const chats = await sock.groupFetchAllParticipating();
        const groups = Object.keys(chats);
        // Also DM chats from store if available
        let count = 0;
        for (const gid of groups) {
          try { await sock.sendMessage(gid, { text: `📢 *BROADCAST*\n\n${text}\n\n⚡ PRIME MD` }); count++; await new Promise(r => setTimeout(r, 500)); } catch {}
        }
        return reply(`✅ Broadcast sent to ${count} groups.`);
      } catch { return reply("❌ Broadcast failed."); }
    }

    // ===== 7. BCGROUP - Broadcast to groups only (same as above, alias) =====
    if (cmd === "bcgroup") {
      const text = rest.join(" ");
      if (!text) return reply(`Usage: ${pfx}owner bcgroup Hello groups`);
      const groups = await sock.groupFetchAllParticipating();
      let count = 0;
      for (const gid of Object.keys(groups)) {
        try { await sock.sendMessage(gid, { text: `📢 *GROUP BROADCAST*\n\n${text}\n\n⚡ PRIME MD` }); count++; await new Promise(r => setTimeout(r, 500)); } catch {}
      }
      return reply(`✅ Sent to ${count} groups.`);
    }

    // ===== 8. SETPP - Bot Profile Pic =====
    if (cmd === "setpp") {
      const imgMsg = m.message?.imageMessage || m.message?.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage;
      if (!imgMsg) return reply(`Send image + ${pfx}owner setpp`);
      try {
        const { downloadContentFromMessage } = await import("@whiskeysockets/baileys");
        let buf = Buffer.from([]);
        const s = await downloadContentFromMessage(imgMsg, "image");
        for await (const c of s) buf = Buffer.concat([buf, c]);
        await sock.updateProfilePicture(sock.user.id, buf);
        return reply("✅ Bot profile pic updated.");
      } catch { return reply("❌ Failed to set pp."); }
    }

    // ===== 9. SETBIO =====
    if (cmd === "setbio") {
      const bio = rest.join(" ");
      if (!bio) return reply(`Usage: ${pfx}owner setbio My new bio`);
      try { await sock.updateProfileStatus(bio); return reply(`✅ Bio updated:\n${bio}`); } catch { return reply("❌ Failed."); }
    }

    // ===== 10. SETNAME =====
    if (cmd === "setname") {
      const name = rest.join(" ");
      if (!name) return reply(`Usage: ${pfx}owner setname PRIME MD`);
      try { await sock.updateProfileName(name); return reply(`✅ Bot name updated: ${name}`); } catch { return reply("❌ Failed."); }
    }

    // ===== 11. RESTART =====
    if (cmd === "restart") {
      await reply("🔄 Restarting bot...");
      await new Promise(r => setTimeout(r, 1000));
      process.exit(0);
    }

    // ===== 12. SHUTDOWN =====
    if (cmd === "shutdown" || cmd === "off" || cmd === "stop") {
      await reply("🛑 Shutting down bot...");
      await new Promise(r => setTimeout(r, 1000));
      process.exit(0);
    }

    // ===== 13. EVAL =====
    if (cmd === "eval" || cmd === "ev") {
      const code = rest.join(" ");
      if (!code) return reply(`Usage: ${pfx}owner eval 1+1`);
      try {
        let result = await eval(code);
        if (typeof result !== "string") result = util.inspect(result, { depth: 3 });
        return reply(`✅ *EVAL*\n\n${String(result).slice(0, 3000)}`);
      } catch (e) { return reply(`❌ *EVAL ERROR*\n\n${e.message}`); }
    }

    // ===== 14. SHELL =====
    if (cmd === "shell" || cmd === "exec" || cmd === "cmd" || cmd === "$") {
      const command = rest.join(" ");
      if (!command) return reply(`Usage: ${pfx}owner shell ls`);
      try {
        const { stdout, stderr } = await execPromise(command, { timeout: 15000 });
        return reply(`💻 *SHELL*\n\n${(stdout || stderr || "Done").slice(0, 3000)}`);
      } catch (e) { return reply(`❌ ${e.message.slice(0, 1000)}`); }
    }

    // ===== 15. BAN =====
    if (cmd === "ban") {
      const t = getTarget();
      if (!t) return reply(`Usage: ${pfx}owner ban @user`);
      const f = path.join(DIR, `banned_${botId}.json`);
      const db = loadJson(f, { banned: [] });
      const num = digits(t);
      if (db.banned.includes(num)) return reply("⚠️ Already banned.");
      db.banned.push(num); saveJson(f, db);
      return reply(`🚫 Banned @${num}\nThey cannot use bot anymore.`);
    }

    // ===== 16. UNBAN =====
    if (cmd === "unban") {
      const t = getTarget();
      if (!t) return reply(`Usage: ${pfx}owner unban @user`);
      const f = path.join(DIR, `banned_${botId}.json`);
      const db = loadJson(f, { banned: [] });
      const num = digits(t);
      db.banned = db.banned.filter(n => n !== num); saveJson(f, db);
      return reply(`✅ Unbanned @${num}`);
    }

    // ===== 17. BANLIST =====
    if (cmd === "banlist") {
      const f = path.join(DIR, `banned_${botId}.json`);
      const db = loadJson(f, { banned: [] });
      if (!db.banned.length) return reply("✅ Banlist empty.");
      let txt = `🚫 *BANLIST (${db.banned.length})*\n\n`;
      db.banned.forEach((n, i) => { txt += `${i + 1}. @${n}\n`; });
      return sock.sendMessage(from, { text: txt, mentions: db.banned.map(n => n + "@s.whatsapp.net") });
    }

    // ===== 18. JOIN =====
    if (cmd === "join") {
      const link = rest[0] || "";
      const match = link.match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/);
      if (!match) return reply(`Usage: ${pfx}owner join https://chat.whatsapp.com/xxxx`);
      try {
        const gid = await sock.groupAcceptInvite(match[1]);
        return reply(`✅ Joined group: ${gid}`);
      } catch { return reply("❌ Failed to join. Link expired / Group full."); }
    }

    // ===== 19. LEAVE =====
    if (cmd === "leave") {
      if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");
      await reply("👋 Owner said leave. Bye!");
      await new Promise(r => setTimeout(r, 1000));
      try { await sock.groupLeave(from); } catch { return reply("❌ Failed to leave."); }
      return;
    }

    // ===== 20. SETPREFIX =====
    if (cmd === "setprefix") {
      const np = rest[0];
      if (!np || np.length > 2) return reply(`Usage: ${pfx}owner setprefix !`);
      const f = path.join(DIR, `prefix_${botId}.json`);
      saveJson(f, { prefix: np });
      if (config) config.prefix = np;
      return reply(`✅ Prefix changed to: *${np}*\nUse ${np}menu now. Restart bot to apply fully.`);
    }

    // ===== 21. BONUS - AUTOREAD =====
    if (cmd === "autoread") {
      const v = (rest[0] || "").toLowerCase();
      if (!["on", "off"].includes(v)) return reply(`Usage: ${pfx}owner autoread on/off`);
      const f = path.join(DIR, `autoread_${botId}.json`);
      saveJson(f, { enabled: v === "on" });
      if (config) config.autoRead = v === "on";
      return reply(v === "on" ? "✅ Autoread ON - Bot will blue-tick all messages." : "❌ Autoread OFF");
    }

    return reply(`❌ Unknown owner cmd: ${cmd}\nType ${pfx}owner menu`);
  }
};
