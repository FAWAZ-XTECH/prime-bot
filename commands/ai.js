// Get FREE key: https://console.groq.com/keys
// In .env: GROQ_API_KEY=gsk_xxxxxxxx

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// ✅ UPDATED 2026 - Only models wey still dey work on Groq
const MODELS = [
  process.env.GROQ_MODEL || "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "llama-3.1-8b-instant",
  "llama-3.3-70b-versatile"
];

async function groqAsk(prompt, system = "You are PRIME MD, a helpful WhatsApp bot. Reply short, fun, with emojis. Max 500 words.") {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("NO_KEY");

  let lastError = "";
  for (const MODEL of MODELS) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000); // 30s timeout
      const res = await fetch(GROQ_URL, {
        method: "POST",
        headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            { role: "system", content: system },
            { role: "user", content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 1000
        }),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      const data = await res.json();
      if (data.error) {
        lastError = data.error.message;
        console.log(`[GROQ] ${MODEL} failed: ${lastError} - trying next...`);
        // If na rate limit, wait small before next
        if (String(lastError).toLowerCase().includes("rate")) await new Promise(r => setTimeout(r, 2000));
        continue;
      }
      return data.choices?.[0]?.message?.content || "No reply.";
    } catch (e) {
      lastError = e.name === "AbortError" ? "Timeout (30s)" : e.message;
      continue;
    }
  }
  throw new Error(lastError || "All Groq models failed");
}

module.exports = {
  name: "ai",
  aliases: ["groq", "gpt", "chatgpt", "ask", "summarize", "translate", "code", "story", "joke", "roast"],
  category: "ai",
  desc: "10 AI cmds via GROQ - .ai <cmd>",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, reply, prefix, command }) {
    const pfx = prefix || ".";

    if (!process.env.GROQ_API_KEY) {
      return reply(`❌ *GROQ KEY MISSING*\n\n1. Go: https://console.groq.com/keys\n2. Create FREE key\n3. In .env add:\nGROQ_API_KEY=gsk_xxxx\n4. Restart bot\n\nFree: 14,400 requests/day`);
    }

    // ✅ FIXED: Use command wey user actually type, no be body parsing
    // .ai ask hello -> command=ai, args=[ask,hello]
    // .ask hello -> command=ask, args=[hello]
    // .ai summarize text -> command=ai, args=[summarize,text]
    let cmd = (command || "ai").toLowerCase();
    let rest = [...args];
    const subCmds = ["summarize", "translate", "code", "story", "joke", "roast", "ask", "gpt", "groq", "ai", "chatgpt"];

    if (cmd === "ai" && rest.length && subCmds.includes(rest[0].toLowerCase())) {
      cmd = rest[0].toLowerCase();
      rest = rest.slice(1);
    }
    // .ai alone -> menu, .ai hello -> chat
    if (["ai", "gpt", "groq", "chatgpt", "ask"].includes(cmd) && !rest.length && cmd === "ai") {
      // will show menu below if no query
    }

    if (cmd === "ai" && !rest.length) cmd = "menu";

    if (cmd === "menu") {
      return reply(`🤖 *AI - GROQ - 10 CMDS*\n\n1. ai <question> - Chat AI\n2. ask <question> - Same as ai\n3. summarize <text> - Summarize\n4. translate <text> to French - Translate\n5. code <task> - Write code\n6. story <topic> - Story\n7. joke - Random joke\n8. roast <name> - Friendly roast\n9. gpt <question> - Chat AI\n10. groq <question> - Chat AI\n\nUse: ${pfx}ai What is Nigeria?\n⚡ PRIME MD | Model: openai/gpt-oss-120b`);
    }

    try {
      const q = rest.join(" ").trim();

      if (["ai", "ask", "gpt", "groq", "chatgpt"].includes(cmd)) {
        if (!q) return reply("Usage: .ai What is Nigeria?");
        await reply("⏳ Thinking...");
        const ans = await groqAsk(q);
        return reply(`🤖 *AI - GROQ*\n\n${ans}\n\n⚡ PRIME MD`);
      }
      if (cmd === "summarize") {
        if (!q) return reply("Usage: .ai summarize <long text>");
        await reply("⏳ Summarizing...");
        const ans = await groqAsk(`Summarize this in 5 bullet points, short:\n\n${q}`, "You summarize text short and clear.");
        return reply(`📝 *SUMMARY*\n\n${ans}`);
      }
      if (cmd === "translate") {
        if (!q) return reply("Usage: .ai translate Hello to French / to Yoruba");
        await reply("⏳ Translating...");
        const ans = await groqAsk(`Translate this. If user says "to X", translate to X, else translate to English. Only give translation, no explanation:\n\n${q}`);
        return reply(`🌍 *TRANSLATE*\n\n${ans}`);
      }
      if (cmd === "code") {
        if (!q) return reply("Usage: .ai code Write python function to add 2 numbers");
        await reply("⏳ Coding...");
        const ans = await groqAsk(`Write clean code for: ${q}. Give code only + 1 line explanation.`, "You are a senior coder. Give clean, working code.");
        return reply(`💻 *CODE*\n\n${ans}`);
      }
      if (cmd === "story") {
        if (!q) return reply("Usage: .ai story A boy in Lagos");
        await reply("⏳ Writing story...");
        const ans = await groqAsk(`Write a short fun story about: ${q}. Max 300 words, with moral.`, "You are a storyteller.");
        return reply(`📖 *STORY*\n\n${ans}`);
      }
      if (cmd === "joke") {
        await reply("⏳ Thinking of joke...");
        const ans = await groqAsk("Tell one short funny joke, clean, Nigerian style if possible.", "You are funny.");
        return reply(`😂 *JOKE*\n\n${ans}`);
      }
      if (cmd === "roast") {
        const name = q || "my friend";
        const ans = await groqAsk(`Roast ${name} in a friendly funny way, no insults, no hate, clean joke only.`, "You roast friendly, clean.");
        return reply(`🔥 *ROAST*\n\n${ans}`);
      }
      return reply("❌ Unknown AI cmd. Type .ai menu");
    } catch (e) {
      if (e.message === "NO_KEY") return reply("❌ GROQ_API_KEY not set in .env");
      console.log("[AI ERROR]", e.message);
      return reply(`❌ AI failed: ${e.message}\nCheck your GROQ key.`);
    }
  }
};
