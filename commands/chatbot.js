// Auto-reply AI chatbot - Uses same GROQ key as ai.js
// .chatbot on - Bot replies to every DM / mention like a human
// .chatbot off - Stop auto reply
// FREE - No install - Uses built-in fetch

const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "database");
function digits(v) { return String(v || "").split(":")[0].replace(/\D/g, ""); }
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

async function groqChat(history, userMsg) {
  const key = process.env.GROQ_API_KEY;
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
            ...history.slice(-6), // Last 6 messages for memory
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

function attachEngine(sock, config) {
  if (config) { sock.__chatbotConfig = config; const b = digits(config.botId || config.sessionNumber); if (b) sock.__chatbotId = b; }
  if (!sock || sock.__chatbotAttached) return;
  sock.__chatbotAttached = true;

  // Per-chat memory: { chatId: [{role, content}, ...] }
  const memory = new Map();

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    try {
      if (type !== 'notify') return;
      for (const m of messages) {
        try {
          if (!m?.message) continue;
          if (m.key.fromMe) continue;
          const from = m.key.remoteJid;
          const isGroup = from.endsWith("@g.us");
          const text = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || "";
          if (!text) continue;
          if (text.startsWith(".")) continue; // Don't reply to commands

          const botId = getBotId(sock);
          if (!botId) continue;
          const db = load(botId);
          const s = db[from] || db["global"] || { enabled: false, mode: "dm" };
          if (!s.enabled) continue;

          // Check if bot should reply
          const botJid = sock.user?.id;
          const botNum = botJid?.split(":")[0];
          const mentioned = m.message.extendedTextMessage?.contextInfo?.mentionedJid?.some(j => j.includes(botNum));
          const repliedToBot = m.message.extendedTextMessage?.contextInfo?.participant?.includes(botNum);
          const isDM = !isGroup;

          let shouldReply = false;
          if (s.mode === "all") shouldReply = true; // Reply to every message
          else if (s.mode === "dm" && isDM) shouldReply = true; // Only DM
          else if (s.mode === "mention" && (mentioned || repliedToBot)) shouldReply = true; // Only when mentioned
          else if (s.mode === "group" && isGroup && (mentioned || repliedToBot)) shouldReply = true;

          if (!shouldReply) continue;
          if (!process.env.GROQ_API_KEY) continue;

          // Show typing...
          try { await sock.sendPresenceUpdate("composing", from); } catch {}

          // Memory
          if (!memory.has(from)) memory.set(from, []);
          const hist = memory.get(from);
          hist.push({ role: "user", content: text });
          const ans = await groqChat(hist, text);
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
    if (!db[from]) db[from] = { enabled: false, mode: "dm" };
    if (!db["global"]) db["global"] = { enabled: false, mode: "dm" };

    const cmd = (args[0] || "menu").toLowerCase();
    const mode = (args[1] || "").toLowerCase();

    if (cmd === "menu" || cmd === "status") {
      const s = db[from];
      const g = db["global"];
      return reply(`🤖 *CHATBOT - AUTO AI*\n\nThis chat: ${s.enabled ? `✅ ON (${s.mode})` : "❌ OFF"}\nGlobal: ${g.enabled ? `✅ ON (${g.mode})` : "❌ OFF"}\n\n*Modes:*\n• dm - Reply only in DM (default)\n• mention - Reply only when tagged in group\n• group - Reply in group when tagged\n• all - Reply to EVERY message\n\nUsage:\n${pfx}chatbot on dm\n${pfx}chatbot on mention\n${pfx}chatbot on all\n${pfx}chatbot off\n${pfx}chatbot on (this chat only)\n\nRequires: GROQ_API_KEY in .env\n⚡ PRIME MD`);
    }

    if (cmd === "on" || cmd === "enable") {
      const newMode = ["dm", "mention", "group", "all"].includes(mode) ? mode : "dm";
      db[from] = { enabled: true, mode: newMode };
      db["global"] = { enabled: true, mode: newMode };
      save(botId, db);
      return reply(`✅ *CHATBOT ON*\nMode: ${newMode.toUpperCase()}\n\n${newMode === "dm" ? "Bot will reply to all DMs like a human 🤖" : newMode === "mention" ? "Bot will reply only when tagged in group" : newMode === "all" ? "Bot will reply to EVERY message ⚠️ (uses more Groq)" : "Bot will reply in groups when tagged"}\n\nTest: Send Hi from another number.`);
    }
    if (cmd === "off" || cmd === "disable") {
      db[from] = { enabled: false, mode: "dm" };
      db["global"] = { enabled: false, mode: "dm" };
      save(botId, db);
      return reply("❌ *CHATBOT OFF*\nBot will no longer auto-reply.");
    }
    return reply(`Usage: ${pfx}chatbot on dm / mention / all\n${pfx}chatbot off`);
  }
};
