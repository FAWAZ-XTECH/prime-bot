
module.exports = {
  name: "ping",
  aliases: ["p", "speed"],
  desc: "Check bot speed",
  category: "General",
  ownerOnly: false,

  execute: async ({ sock, m, from, sender, number, isOwner, config, reply }) => {
    const start = Date.now();
    const sent = await reply("⏳ Initializing system diagnostics...");

    const speed = Date.now() - start;
    const timestamp = Number(m?.messageTimestamp || 0);
    const msgSpeed = timestamp
      ? Math.max(0, Date.now() - timestamp * 1000)
      : 0;

    const user = String(sender || "").replace(/[^0-9]/g, "");
    const mode = String(config?.mode || "PUBLIC").toUpperCase();
    const prefix = config?.prefix || ".";

    const performance =
      speed < 100 ? "ULTRA FAST ⚡" :
      speed < 300 ? "EXCELLENT 🚀" :
      speed < 700 ? "STABLE 🟢" : "SLOW 🟠";

    const txt =
`          ∞  P R I M E

    ┌─[ SYSTEM DIAGNOSTICS ]─┐
    │
    │  STATUS      : ONLINE
    │  CORE        : PRIME MD
    │  RESPONSE    : ${speed} ms
    │  PERFORMANCE : ${performance}
    │
    └───────────────────────┘

    ◈ NETWORK ANALYSIS
    ├─ Message Delay : ${msgSpeed} ms
    ├─ Connection    : ACTIVE
    └─ Engine        : BAILEYS

    ◈ SESSION IDENTITY
    ├─ Operator      : ${number || "UNKNOWN"}
    ├─ User          : @${user || "UNKNOWN"}
    ├─ Authorization : ${isOwner ? "ROOT ACCESS" : "USER ACCESS"}
    └─ Mode          : ${mode}

    ◈ CONFIGURATION
    ├─ Prefix        : ${prefix}
    └─ System        : OPERATIONAL

    ═══════════════════════
       P R I M E   X   M D
       POWERED BY PARAMETER
    ═══════════════════════`;

    try {
      if (sock && sent?.key) {
        await sock.sendMessage(from, { delete: sent.key });
      }
    } catch {}

    return sock
      ? sock.sendMessage(from, {
          text: txt,
          mentions: user ? [`${user}@s.whatsapp.net`] : []
        }, { quoted: m })
      : reply(txt);
  }
};
