"use strict";
// Commands/ping.js - BOT PRIME MD - by PARAMETER - Speed only
// React first, then send ping

module.exports = {
  name: "ping",
  aliases: ["p", "speed"],
  desc: "Ping - speed only",
  category: "General",
  ownerOnly: false,

  execute: async (a, b, c) => {
    let sock, m, from, reply;
    if (a && a.sock) ({ sock, m, from, reply } = a);
    else { sock = a; m = b; const ctx = c || {}; from = ctx.from || m?.key?.remoteJid; reply = ctx.reply; }
    if (!reply) reply = async (t) => sock.sendMessage(from, { text: t }, { quoted: m });

    // 1. REACT FIRST - on your .ping message
    try {
      await sock.sendMessage(from, {
        react: { text: "⚡", key: m.key }
      });
    } catch {}

    // 2. THEN SEND PING
    const start = Date.now();
    const sent = await sock.sendMessage(from, { text: "𖣓 Pong - *...*" }, { quoted: m });
    const ms = Date.now() - start;

    const text = `𖣓 Pong - *${ms}ms* 🚀`;

    try {
      await sock.sendMessage(from, { text, edit: sent?.key }, { quoted: m });
    } catch {
      await reply(text);
    }
  }
};
