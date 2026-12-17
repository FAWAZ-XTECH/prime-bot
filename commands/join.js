module.exports = {
  name: "join",
  aliases: ["joingroup"],
  category: "group",
  desc: "Bot joins group - Owner Only",
  ownerOnly: true, // ✅ ONLY OWNER
  mainOwnerOnly: false,

  async execute({ sock, from, args, reply }) {
    if (!args[0]) return reply("Usage:\n.join https://chat.whatsapp.com/xxxxxxxx");
    const link = args[0].trim();
    const match = link.match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/);
    if (!match) return reply("❌ Invalid link.");
    const code = match[1];
    await reply("⏳ Joining group...");
    try {
      const groupId = await sock.groupAcceptInvite(code);
      await reply(`✅ Joined group!\nGroup ID: ${groupId}\n⚡ PRIME MD`);
    } catch {
      await reply("❌ Failed to join. Link expired / Group full.");
    }
  }
};
