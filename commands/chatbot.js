// Auto-reply AI chatbot - Uses same GROQ key as ai.js
// .chatbot on - Bot replies to every DM / mention like a human
// .chatbot off - Stop auto reply

const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "database");
function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
function clean(v) { return String(v || "").split(":")[0].split("@")[0]; }
function getBotId(sock, fallback) { return digits(fallback || sock?.sessionBotId || sock?.__chatbotId || sock?.user?.id || sock?.user?.lid); }
function getFile(botId) { return path.join(DIR, `chatbot_${botId}.json`); }
function load(botId) { try { const f = getFile(botId); if (!fs.existsSync(f)) return {}; return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return {}; } }
function save(botId, data) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2)); }

const MODELS = [
  process.env.GROQ_MODEL || "openai/gpt-oss-120b",
  "llama-3.1-8b-instant",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "openai/gpt-oss-20b"
];

async function groqChat(history, userMsg, apiKey) {
  const key = apiKey || process.env.GROQ_API_KEY;
  if (!key) throw new Error("NO_KEY");
  let lastError = "";
  for (const MODEL of MODELS) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            { role: "system", content: "You are PRIME MD, a friendly Nigerian WhatsApp chatbot. Reply like a real human friend - short, fun, use Naija slang sometimes, emojis. Max 100 words. Never say you are AI unless asked. If asked who made you, say PRIME." },
            ...history.slice(-6),
            { role: "user", content: userMsg }
          ],
          temperature: 0.8,
          max_tokens: 300
        })
      });
      const data = await res.json();
      if (data.error) { lastError = data.error.message; continue; }
      return data.choices?.[0]?.message?.content || "Hmm, say that again? 😅";
    } catch (e) { lastError = e.message; continue; }
  }
  throw new Error(lastError || "All models failed");
}

function getText(m) {
  const msg = m.message || {};
  const inner = msg.ephemeralMessage?.message || msg.viewOnceMessage?.message || msg.viewOnceMessageV2?.message || msg;
  return inner.conversation || inner.extendedTextMessage?.text || inner.imageMessage?.caption || inner.videoMessage?.caption || "";
}

function attachEngine(sock, config) {
  if (config) { sock.__chatbotConfig = config; const b = digits(config.botId || config.sessionNumber); if (b) sock.__chatbotId = b; }
  if (!sock || sock.__chatbotAttached) return;
  sock.__chatbotAttached = true;

  const memory = new Map();
  const lastReply = new Map(); // ✅ anti-spam: 1 reply per chat per 1.5s

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      if (type !== 'notify' && type !== 'append') return;
      for (const m of messages) {
        try {
          if (!m?.message) continue;
          if (m.key.fromMe) continue;
          const from = m.key.remoteJid;
          if (!from || from === "status@broadcast") continue;
          const isGroup = from.endsWith("@g.us");
          const text = getText(m).trim();
          if (!text) continue;
          if (text.startsWith(".") || text.startsWith("!") || text.startsWith("/")) continue;

          const botId = getBotId(sock);
          if (!botId) continue;
          const db = load(botId);
          // ✅ FIX: Group uses db[from], DM uses db["global"] - not both
          const chatKey = isGroup ? from : "global";
          const s = db[chatKey] || { enabled: false, mode: "dm" };
          if (!s.enabled) continue;

          // ✅ FIX: Mention check with clean digits - handles @lid + :xxx
          const botNums = new Set([digits(sock.user?.id), digits(sock.user?.lid)].filter(Boolean));
          const ctx = m.message?.extendedTextMessage?.contextInfo || m.message?.ephemeralMessage?.message?.extendedTextMessage?.contextInfo || {};
          const mentioned = (ctx.mentionedJid || []).some(j => botNums.has(digits(j)));
          const repliedToBot = ctx.participant ? botNums.has(digits(ctx.participant)) : false;
          const isDM = !isGroup;

          let shouldReply = false;
          if (s.mode === "all") shouldReply = true;
          else if (s.mode === "dm" && isDM) shouldReply = true;
          else if (s.mode === "mention" && isGroup && (mentioned || repliedToBot)) shouldReply = true;
          else if (s.mode === "mention" && isDM) shouldReply = true; // mention mode still replies in DM
          else if (s.mode === "group" && isGroup && (mentioned || repliedToBot)) shouldReply = true;
          else if (s.mode === "group" && isDM) shouldReply = true;

          if (!shouldReply) continue;

          const cfg = sock.__chatbotConfig || config || {};
          const apiKey = cfg.GROQ_API_KEY || cfg.groqApiKey || process.env.GROQ_API_KEY;
          if (!apiKey) continue;

          // Anti-spam cooldown
          if (Date.now() - (lastReply.get(from) || 0) < 1500) continue;
          lastReply.set(from, Date.now());

          try { await sock.sendPresenceUpdate("composing", from); } catch {}

          // ✅ FIX: Don't push twice - groqChat adds userMsg itself
          if (!memory.has(from)) memory.set(from, []);
          const hist = memory.get(from);
          const ans = await groqChat(hist, text, apiKey);
          hist.push({ role: "user", content: text });
          hist.push({ role: "assistant", content: ans });
          if (hist.length > 10) hist.splice(0, hist.length - 10);

          await sock.sendMessage(from, { text: ans }, { quoted: m });
        } catch (e) { console.log("[CHATBOT ERROR]", e.message); }
      }
    } catch {}
  });
  console.log(`✅ CHATBOT ENGINE ATTACHED for ${getBotId(sock)}`);
}

module.exports = {
  name: "chatbot",
  aliases: ["chat", "autochat", "aichat"],
  category: "ai",
  desc: "Auto AI chatbot - .chatbot on/off/dm/mention/all",
  ownerOnly: true,
  attachEngine,
  onMessage: async (a, b) => { try { const sock = a?.sock || a; const cfg = a?.config || b?.config; if (sock) attachEngine(sock, cfg); } catch {} },

  async execute({ sock, m, from, args, isOwner, reply, number, config, prefix }) {
    if (!isOwner) return reply("⛔ Owner Only.");
    const pfx = prefix || ".";
    attachEngine(sock, config);
    const botId = getBotId(sock, number || config?.botId);
    const db = load(botId);
    const isGroup = from.endsWith("@g.us");
    // ✅ FIX: One scope only - group = this group, DM = global
    const chatKey = isGroup ? from : "global";
    if (!db[chatKey]) db[chatKey] = { enabled: false, mode: "dm" };

    const cmd = (args[0] || "menu").toLowerCase();
    const mode = (args[1] || "").toLowerCase();

    if (cmd === "menu" || cmd === "status") {
      const s = db[chatKey];
      return reply(`🤖 *CHATBOT - AUTO AI*\n\nThis ${isGroup ? "group" : "DM"}: ${s.enabled ? `✅ ON (${s.mode})` : "❌ OFF"}\nScope: ${isGroup ? "This group only" : "All DMs (global)"}\n\n*Modes:*\n• dm - Reply only in DM (default)\n• mention - Reply only when tagged in group\n• group - Reply in group when tagged\n• all - Reply to EVERY message\n\nUsage:\n${pfx}chatbot on dm\n${pfx}chatbot on mention\n${pfx}chatbot on all\n${pfx}chatbot off\n\nRequires: GROQ_API_KEY in .env\n⚡ PRIME MD`);
    }

    if (cmd === "on" || cmd === "enable") {
      const newMode = ["dm", "mention", "group", "all"].includes(mode) ? mode : "dm";
      db[chatKey] = { enabled: true, mode: newMode };
      save(botId, db);
      return reply(`✅ *CHATBOT ON*\nScope: ${isGroup ? "This group only" : "All DMs"}\nMode: ${newMode.toUpperCase()}\n\n${newMode === "dm" ? "Bot will reply to all DMs like a human 🤖" : newMode === "mention" ? "Bot will reply only when tagged in group" : newMode === "all" ? "Bot will reply to EVERY message ⚠️ (uses more Groq)" : "Bot will reply in groups when tagged"}\n\nTest: Send Hi from another number.`);
    }
    if (cmd === "off" || cmd === "disable") {
      db[chatKey] = { enabled: false, mode: "dm" };
      save(botId, db);
      return reply("❌ *CHATBOT OFF*\nBot will no longer auto-reply here.");
    }
    return reply(`Usage: ${pfx}chatbot on dm / mention / all\n${pfx}chatbot off`);
  }
};
