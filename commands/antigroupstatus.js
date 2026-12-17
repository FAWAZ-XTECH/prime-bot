const fs = require("fs");
const path = require("path");

const DIR = path.join(__dirname, "..", "database");

function digits(v) {
    return String(v || "").split(":")[0].replace(/\D/g, "");
}

function getFile(botId) {
    return path.join(DIR, `antigroupstatus_${digits(botId)}.json`);
}

function load(botId) {
    try {
        const file = getFile(botId);
        if (!fs.existsSync(file)) return {};
        return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch { return {}; }
}

function save(botId, data) {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2));
}

function fmt(msg) {
    return `╭─❏ 「 ANTIGROUPSTATUS」
│ ${msg}
╰───────────────
> ©𝐏𝐨𝐰𝐞𝐫𝐞𝐝 𝐁𝐲 𝐅𝐚𝐜𝐞𝐥𝐞𝐬𝐬 is tech prime MD`;
}

const validModes = ["off", "warn", "kick", "delete"];

function resolveBotId(sock, extra = {}) {
    return (
        digits(sock?.sessionBotId) ||
        digits(extra.botId) ||
        digits(extra.number) ||
        digits(extra.config?.botId) ||
        digits(sock?.user?.id)
    );
}

async function isGroupAdmin(sock, group, senderJid) {
    try {
        const metadata = await sock.groupMetadata(group);
        const senderNumber = digits(senderJid);
        const participant = metadata.participants.find(p =>
            p.id === senderJid ||
            p.phoneNumber === senderJid ||
            p.lid === senderJid ||
            digits(p.id) === senderNumber ||
            digits(p.phoneNumber) === senderNumber ||
            digits(p.lid) === senderNumber
        );
        return !!(participant && ["admin", "superadmin"].includes(participant.admin));
    } catch { return false; }
}

// ===== CHECK IF MESSAGE IS A GROUP STATUS =====
// Group Status = Status forwarded to group / status@broadcast / status mention
function isGroupStatus(m) {
    try {
        const msg = m.message;
        if (!msg) return false;
        // 1. Status forwarded
        const ctx = msg.extendedTextMessage?.contextInfo || msg.imageMessage?.contextInfo || msg.videoMessage?.contextInfo || {};
        if (ctx.forwardedNewsletterMessageInfo) return true;
        // 2. Status from status@broadcast
        if (m.key?.remoteJid === "status@broadcast") return true;
        // 3. Message has status-like caption: "View Status" / forwarded from status
        const text = msg.conversation || msg.extendedTextMessage?.text || msg.imageMessage?.caption || msg.videoMessage?.caption || "";
        if (msg.extendedTextMessage?.contextInfo?.isForwarded && ctx.forwardingScore >= 5) return false; // normal forward, not status
        // 4. Baileys marks status shares with statusMention
        if (ctx.statusMention) return true;
        if (m.message?.statusMentionMessage) return true;
        return false;
    } catch { return false; }
}

module.exports = {
    name: "antigroupstatus",
    aliases: ["antigcstatus", "ags", "nogroupstatus", "blockgcstatus"],
    category: "group",
    description: "Protect groups against unwanted Group Status updates.",

    // ===== 🔥 ENFORCEMENT - THIS WAS MISSING =====
    onMessage: async ({ sock, m, from, sender, senderJid, number, botId, config }) => {
        try {
            if (!from?.endsWith("@g.us")) return;
            if (m.key.fromMe) return;

            const myBotId = resolveBotId(sock, { botId, number, config });
            if (!myBotId) return;

            const db = load(myBotId);
            const setting = db[from];
            if (!setting?.enabled || setting.mode === "off") return;

            const mode = setting.mode || "delete";
            if (!isGroupStatus(m)) return;

            const senderId = senderJid || sender;

            // Don't punish admins / owner
            if (await isGroupAdmin(sock, from, senderId)) return;

            // ===== DELETE MODE =====
            if (mode === "delete") {
                try { await sock.sendMessage(from, { delete: m.key }); } catch {}
                return;
            }

            // ===== WARN MODE =====
            if (mode === "warn") {
                try { await sock.sendMessage(from, { delete: m.key }); } catch {}
                // Warn count
                db[from].warns = db[from].warns || {};
                const key = digits(senderId);
                db[from].warns[key] = (db[from].warns[key] || 0) + 1;
                save(myBotId, db);

                if (db[from].warns[key] >= 3) {
                    try { await sock.groupParticipantsUpdate(from, [senderId], "remove"); } catch {}
                    await sock.sendMessage(from, { text: fmt(`@${key} kicked after 3 Group Status warnings 🚫`), mentions: [senderId] });
                    delete db[from].warns[key];
                    save(myBotId, db);
                } else {
                    await sock.sendMessage(from, { text: fmt(`⚠️ @${key} - Group Status NOT allowed!\n│ Warning ${db[from].warns[key]}/3\n│ Next: Kick`), mentions: [senderId] });
                }
                return;
            }

            // ===== KICK MODE =====
            if (mode === "kick") {
                try { await sock.sendMessage(from, { delete: m.key }); } catch {}
                try { await sock.groupParticipantsUpdate(from, [senderId], "remove"); } catch {}
                await sock.sendMessage(from, { text: fmt(`🚫 @${digits(senderId)} kicked for posting Group Status`), mentions: [senderId] });
                return;
            }
        } catch (e) {
            console.error("[AGS onMessage]", e);
        }
    },

    execute: async ({ sock, m, from, sender, senderJid, args, number, botId, isOwner, isSessionOwner, config, reply, prefix }) => {
        try {
            const chat = from || m?.key?.remoteJid;
            const pfx = prefix || ".";
            if (!chat?.endsWith("@g.us")) return reply(fmt("This command is for groups only."));
            const myBotId = resolveBotId(sock, { botId, number, config });
            if (!myBotId) return reply(fmt("Bot identity unavailable."));
            const owner = !!(isOwner || isSessionOwner);
            if (!owner && !(await isGroupAdmin(sock, chat, senderJid))) {
                return reply(fmt("Only group admins or the bot owner can use this command."));
            }
            const db = load(myBotId);
            const current = db[chat]?.mode || "off";
            const val = String(args?.[0] || "").toLowerCase();
            const normalised =
                ["on", "enable", "enabled", "activate", "true", "1", "yes"].includes(val) ? "delete"
                : ["disable", "disabled", "deactivate", "false", "0", "no", "stop"].includes(val) ? "off"
                : val;
            if (!normalised) {
                const modeLabel = { warn: "WARN ⚠️", kick: "KICK 🚫", delete: "DELETE 🗑️", off: "OFF ❌" }[current] || "OFF ❌";
                return reply(fmt(`Status: *${modeLabel}*\n\n│ Usage:\n│ *${pfx}antigroupstatus on*\n│ *${pfx}antigroupstatus delete*\n│ *${pfx}antigroupstatus warn*\n│ *${pfx}antigroupstatus kick*\n│ *${pfx}antigroupstatus off*\n│ *${pfx}antigroupstatus status*\n\n│ DELETE: Delete only.\n│ WARN: Warn members.\n│ KICK: Kick offending members.\n│ OFF: Disable protection.`));
            }
            if (normalised === "status") return reply(fmt(`Current mode: *${current.toUpperCase()}*`));
            if (!validModes.includes(normalised)) return reply(fmt(`Invalid option: *${val}*\n│ Use: on, delete, warn, kick, or off.`));
            if (current === normalised) return reply(fmt(`AntiGroupStatus is already *${normalised.toUpperCase()}*.`));
            db[chat] = { ...(db[chat] || {}), mode: normalised, enabled: normalised !== "off" };
            save(myBotId, db);
            const descriptions = {
                off: "AntiGroupStatus DISABLED ❌\n│ Group protection is off.",
                delete: "AntiGroupStatus DELETE 🗑️\n│ Delete-only mode selected.",
                warn: "AntiGroupStatus WARN ⚠️\n│ Warning mode selected.",
                kick: "AntiGroupStatus KICK 🚫\n│ Kick mode selected."
            };
            return reply(fmt(descriptions[normalised]));
        } catch (error) {
            console.error("[AGS COMMAND]", error);
            return reply(fmt("Command failed. Check the bot logs."));
        }
    }
};
