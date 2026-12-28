// Commands/vv.js
// Quoted Media Downloader - Baileys
// Owner Only

const {
  downloadContentFromMessage
} = require('@whiskeysockets/baileys');

function toSC(s) {
  const mp = {
    a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',
    g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',
    m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',
    s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',
    x:'x',y:'ʏ',z:'ᴢ'
  };

  return String(s).toLowerCase()
    .split('')
    .map(c => mp[c] || c)
    .join('');
}

function digits(v) {
  return String(v || '').split(':')[0].replace(/\D/g, '');
}

function isOwnerCheck(sock, m, sender, isOwner, config) {
  if (isOwner || m?.isOwner) return true;
  if (m?.key?.fromMe || m?.fromMe) return true;

  const ids = [
    digits(sender),
    digits(m?.sender),
    digits(m?.key?.participant)
  ].filter(Boolean);

  const owners = [
    ...(config?.mainOwner || []),
    process.env.MAIN_OWNER,
    process.env.OWNER_NUMBER
  ].map(digits).filter(Boolean);

  return ids.some(id => owners.includes(id));
}

function unwrap(msg) {
  let q = msg;

  for (let i = 0; i < 6; i++) {
    if (!q) break;

    if (q.ephemeralMessage) {
      q = q.ephemeralMessage.message;
    } else if (q.documentWithCaptionMessage) {
      q = q.documentWithCaptionMessage.message;
    } else {
      break;
    }
  }

  return q;
}

async function streamToBuffer(stream) {
  const chunks = [];

  for await (const chunk of stream) {
    chunks.push(chunk);
  }

  return Buffer.concat(chunks);
}

module.exports = {
  name: 'vv',
  aliases: ['viewonce', 'vo'],
  desc: 'Download quoted media - Owner Only',
  category: 'Download',
  ownerOnly: true,

  execute: async (a, b, c) => {
    let sock, m, args, from, sender, reply, isOwner, config;

    if (a && a.sock) {
      ({ sock, m, args = [], from, sender, reply, isOwner, config } = a);
    } else {
      sock = a;
      m = b;
      const ctx = c || {};

      args = ctx.args || [];
      from = ctx.from || m?.chat || m?.from;
      sender = ctx.sender || m?.sender;
      reply = ctx.reply;
      isOwner = ctx.isOwner;
      config = ctx.config;
    }

    if (!reply) {
      reply = async txt =>
        sock.sendMessage(from, { text: txt }, { quoted: m });
    }

    if (!config) config = { mainOwner: [] };

    if (!isOwnerCheck(sock, m, sender, isOwner, config)) {
      return reply(`> ${toSC('Owner only')}`);
    }

    try {
      const ctxInfo =
        m?.message?.extendedTextMessage?.contextInfo ||
        m?.message?.imageMessage?.contextInfo ||
        m?.message?.videoMessage?.contextInfo ||
        m?.contextInfo;

      let quotedMsg = ctxInfo?.quotedMessage || null;
      let quotedKey = null;

      if (quotedMsg) {
        quotedKey = {
          remoteJid: from,
          id: ctxInfo.stanzaId,
          fromMe: false,
          participant: ctxInfo.participant
        };
      }

      if (!quotedMsg && m?.quoted) {
        quotedMsg =
          m.quoted.message ||
          m.quoted.msg ||
          m.quoted;

        quotedKey = m.quoted.key || null;
      }

      if (!quotedMsg) {
        return reply(`> ${toSC('Reply to a normal image, video or audio')}`);
      }

      const q = unwrap(quotedMsg);

      const mediaTypes = [
        'imageMessage',
        'videoMessage',
        'audioMessage'
      ];

      const mediaType = mediaTypes.find(type => q?.[type]);

      if (!mediaType) {
        return reply(`> ${toSC('Unsupported media type')}`);
      }

      const mediaObj = q[mediaType];

      // Do not bypass View Once restrictions.
      if (mediaObj?.viewOnce) {
        return reply(`> ${toSC('View Once media is not supported')}`);
      }

      const type = mediaType.replace('Message', '');

      const stream = await downloadContentFromMessage(
        mediaObj,
        type
      );

      const buffer = await streamToBuffer(stream);

      if (!buffer || buffer.length === 0) {
        return reply(`> ${toSC('Media download failed')}`);
      }

      if (type === 'image') {
        await sock.sendMessage(from, {
          image: buffer,
          caption: '> ɪᴍᴀɢᴇ ᴅᴏᴡɴʟᴏᴀᴅᴇᴅ'
        }, { quoted: m });

      } else if (type === 'video') {
        await sock.sendMessage(from, {
          video: buffer,
          caption: '> ᴠɪᴅᴇᴏ ᴅᴏᴡɴʟᴏᴀᴅᴇᴅ'
        }, { quoted: m });

      } else if (type === 'audio') {
        await sock.sendMessage(from, {
          audio: buffer,
          mimetype: mediaObj.mimetype || 'audio/ogg',
          ptt: mediaObj.ptt || false
        }, { quoted: m });
      }

      try {
        await sock.sendMessage(from, {
          react: {
            text: '✅',
            key: m.key
          }
        });
      } catch {}

    } catch (e) {
      console.error('[VV ERROR]', e);

      return reply(
        `> ${toSC('Download failed. Please try again')}`
      );
    }
  }
};
