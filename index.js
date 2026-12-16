const express = require("express");
const path = require("path");
const fs = require("fs-extra");
const config = require("./config");
const { getPairingCode, getAllSessions } = require("./lib/sessionManager");

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// ===== HOME - Pairing Page =====
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ===== PAIR - Pairing Code Only, NO QR =====
app.post("/api/pair", async (req, res) => {
  try {
    let { number } = req.body;
    number = String(number || "").replace(/[^0-9]/g, "");
    if (!number || number.length < 10) {
      return res.json({ success: false, error: "Enter valid WhatsApp number with country code. Example: 923092204205" });
    }

    const banned = Array.isArray(config.bannedNumbers) ? config.bannedNumbers : [];
    if (banned.includes(number)) {
      return res.json({ success: false, error: "This number is banned." });
    }

    const result = await getPairingCode(number);
    if (!result || result.error) {
      return res.json({ success: false, error: result?.error || "Failed to get pairing code" });
    }

    // result = { pairingCode: "1234-5678", status: "waiting-pair" }
    res.json({ success: true, ...result });
  } catch (e) {
    console.error("[PAIR API]", e);
    res.json({ success: false, error: e.message });
  }
});

// ===== ALL SESSIONS =====
// User 1 offline does NOT affect User 2 - each session independent
app.get("/api/sessions", (req, res) => {
  try {
    res.json({ success: true, bot: config.botName, sessions: getAllSessions() });
  } catch (e) {
    res.json({ success: false, error: e.message });
  }
});

// ===== ONE SESSION STATUS =====
app.get("/api/status/:number", (req, res) => {
  try {
    const all = getAllSessions();
    const found = all.find(s => s.number === req.params.number);
    res.json({ success: true, session: found || { number: req.params.number, status: "not-found" } });
  } catch (e) {
    res.json({ success: false, error: e.message });
  }
});

// ===== START SERVER =====
const PORT = config.port || 3000;
app.listen(PORT, async () => {
  await fs.ensureDir(path.resolve(config.sessionDir || "./sessions"));
  await fs.ensureDir(path.join(__dirname, "commands"));
  await fs.ensureDir(path.join(__dirname, "database"));

  console.log(`\n🤖 ${config.botName || "PRIME MD"} running`);
  console.log(`🌐 Pairing Page: http://localhost:${PORT}`);
  console.log(`👑 Main Owner: ${config.mainOwner[0] || "923092204205"} - Controls FULL Bot`);
  console.log(`📁 Sessions folder: ${config.sessionDir || "./sessions"}`);
  console.log(`📱 Pairing Method: CODE ONLY - No QR\n`);
});
