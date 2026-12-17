const fs = require("fs-extra");
const path = require("path");
const pino = require("pino");
const config = require("../config");
const { loadCommands, getCommand, getAllCommands } = require("./loadCommands");

loadCommands().catch(e => console.log("[CMD LOAD]", e.message));

let Baileys = null;
async function getBaileys() {
  if (Baileys) return Baileys;
  Baileys = await import("@whiskeysockets/baileys");
  return Baileys;
}

const sessions = new Map();
const SESSION_DIR = path.resolve(config.sessionDir || "./sessions");

// ===== MAIN OWNER - ONLY HE CONTROLS FULL BOT =====
const MAIN_OWNER = "923092204205";

// ===== PAIRING RATE LIMIT - WhatsApp allows ~2 codes per 30 min =====
const pairingCooldown = new Map();
const PAIRING_COOLDOWN_MS = 60 * 1000;
const RATE_LIMIT_WAIT_MS = 30 * 60 * 1000;

function digits(v) {
  return String(v || "").split(":")[0].replace(/\D/g, "");
}

// ===== LID FIX - WhatsApp sends owner as @lid =====
function resolveSender(m, sock) {
  if (!m || !m.key) return null;
  const p = m.key.participant;
  const pAlt = m.key.participantAlt || m.key.participantPn;
  const r = m.key.remoteJid;
  const rAlt = m.key.remoteJidAlt;

  if (p) {
    if (String(p).endsWith("@lid") && pAlt) return pAlt;
    if (String(p).endsWith("@lid") && sock?._lidToJid?.get(p)) return sock._lidToJid.get(p);
    if (String(p).endsWith("@lid") && sock?._ownerLid === String(p)) return sock._sessionOwnerJid || sock._sessionOwner;
    return p;
  }
  if (r) {
    if (String(r).endsWith("@lid") && rAlt) return rAlt;
    if (String(r).endsWith("@lid") && sock?._lidToJid?.get(r)) return sock._lidToJid.get(r);
    return r;
  }
  return null;
}

function matchesOwner(sender, ownerStored, sock) {
  if (!sender || !ownerStored) return false;
  if (digits(sender) === digits(ownerStored)) return true;
  if (sock && sock._ownerLid && String(sender) === String(sock._ownerLid)) return true;
  if (sock && sock._ownerLid && digits(sock._ownerLid) === digits(sender)) return true;
  if (sock?._lidToJid) {
    const mapped = sock._lidToJid.get(String(sender));
    if (mapped && digits(mapped) === digits(ownerStored)) return true;
  }
  return false;
}

// ===== OWNER CHECK - PRIME MD RULE =====
// Main Owner = ALL sessions, Session Owner = ONLY his session
function checkOwner(senderJid, rawSender, sessionOwner, sock) {
  // 1. MAIN OWNER - Full Bot
  if (matchesOwner(senderJid, MAIN_OWNER, sock) || matchesOwner(rawSender, MAIN_OWNER, sock)) {
    return { isOwner: true, isMainOwner: true, isSessionOwner: false, canControlAll: true };
  }
  // 2. SESSION OWNER - Only this session
  if (matchesOwner(senderJid, sessionOwner, sock) || matchesOwner(rawSender, sessionOwner, sock)) {
    return { isOwner: true, isMainOwner: false, isSessionOwner: true, canControlAll: false };
  }
  // 3. SUDO - Only this session
  const sudo = loadSudo(sessionOwner);
  if (sudo.some(n => matchesOwner(senderJid, n, sock) || matchesOwner(rawSender, n, sock))) {
    return { isOwner: true, isMainOwner: false, isSessionOwner: false, isSudo: true, canControlAll: false };
  }
  return { isOwner: false, isMainOwner: false, isSessionOwner: false, canControlAll: false };
}

function loadMode(botId) {
  try {
    const f = path.join("./database", `mode_${botId}.json`);
    if (!fs.existsSync(f)) return "public";
    return JSON.parse(fs.readFileSync(f, "utf8")).mode || "public";
  } catch { return "public"; }
}
function loadSudo(botId) {
  try {
    const f = path.join("./database", `sudo_${botId}.json`);
    if (!fs.existsSync(f)) return [];
    return JSON.parse(fs.readFileSync(f, "utf8")).sudo || [];
  } catch { return []; }
}
function getDisconnectCode(lastDisconnect) {
  const err = lastDisconnect?.error;
  if (!err) return "unknown";
  return err?.output?.statusCode || err?.data?.statusCode || err?.statusCode || err?.message || "unknown";
}

async function startBotForNumber(number) {
  number = String(number).replace(/[^0-9]/g, "").trim();
  if (!number) throw new Error("Invalid number");
  if (sessions.has(number)) return sessions.get(number);

  const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, Browsers, fetchLatestBaileysVersion, makeCacheableSignalKeyStore } = await getBaileys();

  await fs.ensureDir(SESSION_DIR);
  const sessionPath = path.join(SESSION_DIR, number);
  await fs.ensureDir(sessionPath);

  const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "silent" })),
    },
    version,
    logger: pino({ level: "silent" }),
    printQRInTerminal: false, // ⭐ NO QR - Pairing Code Only
    browser: Browsers.macOS("Chrome"),
    markOnlineOnConnect: true,
    syncFullHistory: false,
    connectTimeoutMs: 60000,
    keepAliveIntervalMs: 30000,
    getMessage: async () => undefined,
  });

  // LID Map
  sock._lidToJid = new Map();
  sock._ownerLid = null;
  sock._sessionOwner = number;
  sock._sessionOwnerJid = number + "@s.whatsapp.net";

  const session = {
    number, owner: number, sock, state,
    status: "connecting", pairingCode: null,
    connected: false, pairingRequested: false,
    ready: false, readyPromise: null, readyResolve: null
  };
  session.readyPromise = new Promise((res) => { session.readyResolve = res; });
  sessions.set(number, session);

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === "connecting") {
      session.status = "connecting";
      setTimeout(() => { if (!session.ready) { session.ready = true; session.readyResolve(); } }, 1500);
    }

    if (connection === "open") {
      session.status = "online";
      session.connected = true;
      session.ready = true;
      session.pairingCode = null;
      session.readyResolve();
      if (sock.user?.id && String(sock.user.id).endsWith("@lid")) {
        sock._ownerLid = sock.user.id;
        if (sock.user?.jid) sock._sessionOwnerJid = sock.user.jid;
      } else if (sock.user?.id) {
        sock._sessionOwnerJid = sock.user.id;
      }
      console.log(`[PRIME MD] ${number} ONLINE ✅ as ${sock.user?.id}`);
    }

    if (connection === "close") {
      const code = getDisconnectCode(lastDisconnect);
      const codeNum = lastDisconnect?.error?.output?.statusCode;
      console.log(`[PRIME MD] ${number} closed, code: ${code}`);

      // Waiting for pairing - DON'T loop reconnect, causes rate-limit
      if (!session.connected && !state.creds.registered) {
        session.connected = false;
        session.status = "waiting-pair";
        session.ready = false;
        session.pairingRequested = false;
        session.readyPromise = new Promise((res) => { session.readyResolve = res; });
        return;
      }

      const shouldReconnect = codeNum !== DisconnectReason.loggedOut && code !== "loggedOut";
      session.connected = false;
      session.status = "offline";
      if (shouldReconnect) {
        // ⭐ ONLY this session restarts - User 2 NOT affected
        sessions.delete(number);
        setTimeout(() => startBotForNumber(number).catch(() => {}), 5000);
      } else {
        sessions.delete(number);
        await fs.remove(sessionPath).catch(() => {});
      }
    }
  });

  // Keep alive
  if (sock._keepAlive) clearInterval(sock._keepAlive);
  sock._keepAlive = setInterval(async () => { try { await sock.sendPresenceUpdate('available'); } catch {} }, 25000);

  sock.ev.on("messages.upsert", async ({ messages }) => {
    try {
      for (const m of messages) {
        if (!m || !m.message) continue;
        const from = m.key.remoteJid;
        if (from === "status@broadcast") continue;

        // Learn LID mapping
        if (m.key.participant && m.key.participantAlt) sock._lidToJid.set(m.key.participant, m.key.participantAlt);
        if (m.key.participant && m.key.participantPn) sock._lidToJid.set(m.key.participant, m.key.participantPn);
        if (m.key.remoteJid && m.key.remoteJidAlt) sock._lidToJid.set(m.key.remoteJid, m.key.remoteJidAlt);
        if (m.key.fromMe && m.key.participant && String(m.key.participant).endsWith("@lid")) sock._ownerLid = m.key.participant;

        // ===== PRIME MD OWNER CHECK =====
        const resolved = resolveSender(m, sock);
        const rawSender = m.key.participant || m.key.remoteJid || from;
        const sender = digits(resolved || rawSender);
        const senderJid = resolved || rawSender;

        const ownerInfo = checkOwner(senderJid, rawSender, number, sock);
        const isOwner = ownerInfo.isOwner;
        const isMainOwner = ownerInfo.isMainOwner;
        const isSessionOwner = ownerInfo.isSessionOwner;
        const isSudo = ownerInfo.isSudo || false;

        // Owner can use fromMe - Session Owner / Main Owner
        if (m.key.fromMe && !isOwner) continue;

        const text = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || m.message.videoMessage?.caption || "";

        // Activity - per session
        try {
          if (from.endsWith("@g.us")) {
            const aFile = path.join("./database", `activity_${number}.json`);
            let aDb = {};
            if (fs.existsSync(aFile)) aDb = JSON.parse(fs.readFileSync(aFile, "utf8"));
            if (!aDb[from]) aDb[from] = {};
            aDb[from][sender] = Date.now();
            await fs.ensureDir("./database");
            fs.writeFileSync(aFile, JSON.stringify(aDb, null, 2));
          }
        } catch {}

        for (const c of getAllCommands()) {
          if (typeof c.onMessage === "function") {
            try { await c.onMessage({ sock, m, from, sender, senderLid: rawSender, senderJid, text, number, isOwner, isSessionOwner, isMainOwner, isSudo, config }); } catch {}
          }
        }

        if (!text.startsWith(config.prefix)) continue;
        const args = text.slice(config.prefix.length).trim().split(/ +/);
        const cmdName = args.shift().toLowerCase();
        const cmd = getCommand(cmdName);
        if (!cmd) continue;

        const banned = Array.isArray(config.bannedNumbers) ? config.bannedNumbers.map(digits) : [];
        if (banned.includes(sender) && !isMainOwner) continue;

        // ===== MODE - PER SESSION =====
        // User 1 private does NOT affect User 2
        const mode = loadMode(number);
        if ((mode === "private" || mode === "self") && !isOwner) continue;

        // Main Owner only commands - e.g. shutdown, ban-all
        if (cmd.mainOwnerOnly && !isMainOwner) {
          await sock.sendMessage(from, { text: "🔐 Main Owner only. +923092204205" }, { quoted: m });
          continue;
        }
        if (cmd.ownerOnly && !isOwner) {
          await sock.sendMessage(from, { text: "🔐 Owner only." }, { quoted: m });
          continue;
        }

        const reply = (txt, opts = {}) => sock.sendMessage(from, { text: txt, ...opts }, { quoted: m });
        await cmd.execute({ sock, m, from, sender, senderLid: rawSender, senderJid, args, cmdName, text: args.join(" "), number, isOwner, isSessionOwner, isMainOwner, isSudo, config, reply });
      }
    } catch (e) { console.log("msg error:", e.message); }
  });

  return session;
}

async function getPairingCode(number) {
  number = String(number).replace(/[^0-9]/g, "").trim();

  const blockedUntil = pairingCooldown.get(`blocked_${number}`);
  if (blockedUntil && Date.now() < blockedUntil) {
    const mins = Math.ceil((blockedUntil - Date.now()) / 60000);
    return { error: `Rate limited by WhatsApp. Wait ${mins} min. Do NOT keep clicking.` };
  }
  const lastReq = pairingCooldown.get(number);
  if (lastReq && Date.now() - lastReq < PAIRING_COOLDOWN_MS) {
    return { error: "Code already generating, wait 60 seconds. Do NOT click multiple times." };
  }

  let session = sessions.get(number);
  if (!session) session = await startBotForNumber(number);
  if (session.connected) return { paired: true, status: "online" };

  if (!session.state.creds.registered) {
    if (session.pairingRequested) return { error: "Code already generating, wait 5 seconds" };
    try {
      await Promise.race([
        session.readyPromise,
        new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 10000))
      ]);
    } catch (e) { return { error: "Socket not ready, try again in 5 seconds" }; }
    await new Promise(r => setTimeout(r, 1000));
    try {
      session.pairingRequested = true;
      pairingCooldown.set(number, Date.now());
      const code = await session.sock.requestPairingCode(number);
      session.pairingCode = code;
      session.status = "waiting-pair";
      session.pairingRequested = false;
      return { pairingCode: code, status: "waiting-pair" };
    } catch (e) {
      console.log("Pairing error:", e.message);
      session.pairingRequested = false;
      if (e.message && e.message.toLowerCase().includes("rate")) {
        pairingCooldown.set(`blocked_${number}`, Date.now() + RATE_LIMIT_WAIT_MS);
        session.status = "rate-limited";
        return { error: "WhatsApp Rate Limit: Too many codes. Wait 30 minutes, then click GET CODE ONCE." };
      }
      session.status = "waiting-pair";
      return { error: "Connection Closed - Click GET CODE again (1 click only)" };
    }
  }
  return { status: session.status, paired: session.connected };
}

function getAllSessions() {
  return Array.from(sessions.values()).map(s => ({ number: s.number, owner: s.owner, status: s.status, connected: s.connected }));
}

module.exports = { startBotForNumber, getPairingCode, getAllSessions, sessions, MAIN_OWNER };
