module.exports = {
  name: "leave",
  aliases: ["exit", "left", "bye"],
  category: "group",
  desc: "Bot leaves group - Owner Only",
  ownerOnly: true, // ✅ ONLY OWNER NOW
  mainOwnerOnly: false,

  async execute({ sock, from, reply }) {
    if (!from.endsWith("@g.us")) return reply("❌ Only in groups.");

    await reply("👋 Bye bye! Leaving group...\nOwner said leave.\nThanks for using PRIME MD ⚡");
    await new Promise(r => setTimeout(r, 1000));
    try {
      await sock.groupLeave(from);
    } catch {
      await reply("❌ Failed to leave.");
    }
  }
};
