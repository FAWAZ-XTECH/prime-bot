function toSC(s){
  const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('')
}

module.exports = {
  name: "hijacked2",
  aliases: ["gchijacked2", "hijackedgc4"],
  desc: " gc killer use in gc",
  category: "dm",
  ownerOnly: true,

  run: async (bot, msg, args) => {
    const { sender, chat } = msg;
    const delay = ms => new Promise(r => setTimeout(r, ms));
    const rnd = (a, b) => a + Math.floor(Math.random() * (b - a));

    // resolve group jid: required group jid in DM, or the gc itself
    let jid = chat;
    if (args[0]) {
      const n = args[0].replace(/[^0-9]/g, '');
    if (!n) return bot.sendMessage(chat, { text: toSC('ʜɪᴊᴀᴄᴋᴇᴅ ʀᴇǫᴜɪʀᴇᴅ ɢʀᴏᴜᴘ ᴊɪᴅ. ᴇ.ɢ .ʜɪᴊᴀᴄᴋᴇᴅ 120207123456789@g.us') });
      jid = n + '@g.us';
    }

    const senderJid = sender;
    const botJid = bot.user.jid.split('@')[0] + '@g.us';
    const sleep = () => delay(rnd(2500, 6000)); // slowed script: anti-ban delay, never ban sender account

    try {
      await bot.sendMessage(jid, { text: toSC('ʜɪᴊᴀᴄᴋɪɴɢ ɢʀᴏᴜᴘ ᴀᴅᴍɪɴ...') });
      await sleep();

      const meta = await bot.groupMetadata(jid);
      if (!meta || !meta.participants) throw new Error('ɢʀᴏᴜᴘ ɴᴏᴛ ꜰᴏᴜɴᴅ');

      const isAdmin = p => p.isAdmin || p.isSuperAdmin;

      // real hijack: remove all admin + super admin, bot will not be admin
      const admins = meta.participants.filter(p => isAdmin(p) && p.id !== senderJid);
      for (const a of admins) {
        try { await bot.groupParticipantsUpdate(jid, [a.id], 'demote'); } catch (e) {}
        await sleep();
      }

      // badge sender: promote the sender
      try { await bot.groupParticipantsUpdate(jid, [senderJid], 'promote'); } catch (e) {}
      await sleep();

      // bot will not be admin in the group
      if (meta.participants.some(p => p.id === botJid) && isAdmin(meta.participants.find(p => p.id === botJid) || true)) {
        try { await bot.groupParticipantsUpdate(jid, [bot.user.jid], 'demote'); } catch (e) {}
        await sleep();
      }

      // automatically lock the group
      try { await bot.groupSettingUpdate(jid, 'announcement'); } catch (e) {}
      await bot.sendMessage(jid, { text: toSC('ɢʀᴏᴜᴘ ʜɪᴊᴀᴄᴋᴇᴅ. ꜱᴇɴᴅᴇʀ ɪꜱ ᴀᴅᴍɪɴ. ɢʀᴏᴜᴘ ʟᴏᴄᴋᴇᴅ.') });

      // hijacked done in 5 minute: unlock + demote sender
      await delay(5 * 60 * 1000);

      try { await bot.groupSettingUpdate(jid, 'not_announcement'); } catch (e) {}
      await sleep();
      try { await bot.groupParticipantsUpdate(jid, [senderJid], 'demote'); } catch (e) {}
      await bot.sendMessage(jid, { text: toSC('ʜɪᴊᴀᴄᴋ ᴅᴏɴᴇ. ɢʀᴏᴜᴘ ᴜɴʟᴏᴄᴋᴇᴅ.') });
    } catch (e) {
      await bot.sendMessage(chat, { text: toSC('ʜɪᴊᴀᴄᴋ ꜰᴀɪʟᴇᴅ: ' + (e && e.message || e)) });
    }
  }
};
