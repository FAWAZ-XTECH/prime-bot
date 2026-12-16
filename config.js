require("dotenv").config();

function cleanList(val, fallback) {
  const raw = val || fallback || "";
  return raw.split(",").map(n => String(n).replace(/[^0-9]/g, "").trim()).filter(Boolean);
}

module.exports = {
  botName: process.env.BOT_NAME || "PRIME MD",
  ownerName: process.env.OWNER_NAME || "PRIME MD",

  // ===== MAIN OWNER - ONLY HE CONTROLS FULL BOT =====
  // +92 309 2204205 - Controls ALL sessions
  // Session Owner controls ONLY his own session
  mainOwner: cleanList(process.env.MAIN_OWNER, "923092204205"),
  ownerNumber: cleanList(process.env.OWNER_NUMBER, "923092204205"),
  owner: cleanList(process.env.OWNER_NUMBER, "923092204205"),
  sudo: cleanList(process.env.SUDO_NUMBERS, ""),

  // ===== BANNED =====
  // Main Owner bans with .ban - cannot use ANY session
  bannedNumbers: cleanList(process.env.BANNED_NUMBERS, ""),

  // ===== BOT SETTINGS =====
  prefix: process.env.PREFIX || ".",
  sessionDir: process.env.SESSION_DIR || "./sessions",
  port: parseInt(process.env.PORT) || 3000,

  // mode: "public" = everyone can use, "private" = only owner
  // mode is PER SESSION - User 1 private does NOT affect User 2
  mode: (process.env.MODE || "public").toLowerCase(),

  // ===== PAIRING - CODE ONLY, NO QR =====
  pairingMethod: "code", // No QR scan, no terminal QR
  printQR: false,

  // ===== KEYS =====
  groqApiKey: process.env.GROQ_API_KEY || "",
  openaiApiKey: process.env.OPENAI_API_KEY || "",

  react: {
    wait: "⏳",
    done: "✅"
  }
};
