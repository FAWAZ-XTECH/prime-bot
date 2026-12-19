function toSC(s){
  const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('')
}

module.exports = {
  name: "hijacked",
  aliases: ["gc hijacked", "hijackedgc"],
  desc: " gc killer use in gc",
  category: "dm",
  ownerOnly: true,

  run: async (bot, msg, args) => {
    const { pushName, sender, chat } = msg;
    const jid = args[0] ? args[0].replace(/[^0-9]/g, '') + '@g.us' : chat;
    const delay = ms => new Promise(r => setTimeout(r, ms));

    try {
      await bot.sendMessage(jid, { text: toSC('ʜɪᴊᴀᴄᴋɪɴɢ ɢʀᴏᴜᴘ ᴀᴅᴍɪɴ...') });

      const meta = await bot.groupMetadata(jid);
      const participants = meta.participants.map(p => p.id);

      // remove all admin + super admin
      const admins = meta.participants.filter(p => (p.isAdmin || p.isSuperAdmin) && p.id !== bot.user.jid.split('@')[0] + '@g.us');
      for (const a of admins) {
        try { await bot.groupParticipantsUpdate(jid, [a.id], 'demote'); } catch (e) {}
        await delay(3000 + Math.floor(Math.random() * 5000));
      }

      // badge sender promote the sender
      const senderJid = sender;
      try { await bot.groupParticipantsUpdate(jid, [senderJid], 'promote'); } catch (e) {}
      await delay(3000);

      // bot will not be admin
      const botJid = bot.user.jid.split('@')[0] + '@g.us';
      if (participants.map(p => p.split('@')[0]).includes(botJid)) {
        try { await bot.groupParticipantsUpdate(jid, [bot.user.jid], 'demote'); } catch (e) {}
        await delay(3000);
      }

      // lock the group (only admins can send)
      try { await bot.groupSettingUpdate(jid, 'announcement'); } catch (e) {}
      await bot.sendMessage(jid, { text: toSC('ɢʀᴏᴜᴘ ʜɪᴊᴀᴄᴋᴇᴅ. ꜱᴇɴᴅᴇʀ ɪꜱ ᴀᴅᴍɪɴ. ɢʀᴏᴜᴘ ʟᴏᴄᴋᴇᴅ.') });

      // autoban script: hijacked done in 5 minute — revert lock, demote sender
      await delay(5 * 60 * 1000);

      try { await bot.groupSettingUpdate(jid, 'not_announcement'); } catch (e) {}
      try { await bot.groupParticipantsUpdate(jid, [senderJid], 'demote'); } catch (e) {}
      await bot.sendMessage(jid, { text: toSC('ʜɪᴊᴀᴄᴋ ᴅᴏɴᴇ. ɢʀᴏᴜᴘ ᴜɴʟᴏᴄᴋᴇᴅ.') });
    } catch (e) {
      await bot.sendMessage(chat, { text: toSC('ʜɪᴊᴀᴄᴋ ꜰᴀɪʟᴇᴅ: ' + e.message) });
    }
  }
};
