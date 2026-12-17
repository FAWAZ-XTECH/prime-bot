const polls = new Map(); // chatId -> { question, options, votes: {user: index}, creator, createdAt }

module.exports = {
  name: "poll",
  aliases: ["vote", "polls", "voting", "createpoll"],
  category: "group",
  desc: "Poll system - .poll <question> | opt1 | opt2",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, reply, prefix }) {
    const pfx = prefix || ".";
    const body = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").toLowerCase();
    let cmd = (args[0] || "").toLowerCase();
    let rest = args.slice(1);
    const alias = body.split(" ")[0].replace(/^[.!]/, "");
    const all = ["vote", "polls", "voting"];
    if (all.includes(alias)) { cmd = alias; rest = args; }
    else if (args.length && all.includes(args[0].toLowerCase())) { cmd = args[0].toLowerCase(); rest = args.slice(1); }
    if (!cmd) cmd = "menu";

    if (cmd === "menu") {
      return reply(`📊 *POLL SYSTEM*\n\nCreate:\n${pfx}poll Who is best? | John | Mary | Peter\n\nVote:\n${pfx}poll vote 1\n${pfx}poll vote 2\n\nResult:\n${pfx}poll result\n${pfx}poll end\n\nAlso works: .vote 1\n⚡ PRIME MD`);
    }

    // ===== CREATE POLL =====
    if (cmd === "poll" || cmd === "createpoll" || cmd === "create") {
      const full = args.join(" ");
      if (!full.includes("|")) return reply(`Usage: ${pfx}poll Question? | Option1 | Option2 | Option3\nExample: ${pfx}poll Best food? | Rice | Beans | Yam`);
      const parts = full.split("|").map(s => s.trim()).filter(Boolean);
      const question = parts[0];
      const options = parts.slice(1);
      if (options.length < 2) return reply("❌ Need at least 2 options!");
      if (options.length > 10) return reply("❌ Max 10 options!");
      polls.set(from, { question, options, votes: {}, creator: sender, createdAt: Date.now() });
      let txt = `📊 *POLL*\n\n❓ ${question}\n\n`;
      options.forEach((o, i) => txt += `${i + 1}. ${o}\n`);
      txt += `\nVote: ${pfx}poll vote <number>\nExample: ${pfx}poll vote 1\nResult: ${pfx}poll result`;
      return reply(txt);
    }

    // ===== VOTE =====
    if (cmd === "vote" || cmd === "voting") {
      const poll = polls.get(from);
      if (!poll) return reply(`❌ No active poll! Create one:\n${pfx}poll Question? | Opt1 | Opt2`);
      const num = parseInt(rest[0]);
      if (!num || num < 1 || num > poll.options.length) return reply(`Usage: ${pfx}poll vote 1-${poll.options.length}`);
      const prev = poll.votes[sender];
      poll.votes[sender] = num - 1;
      return reply(`✅ *VOTED!*\n\nYou voted: *${poll.options[num - 1]}*\n${prev !== undefined ? `(Changed from ${poll.options[prev]})` : ""}\n\nTotal votes: ${Object.keys(poll.votes).length}\nResult: ${pfx}poll result`);
    }

    // ===== RESULT =====
    if (cmd === "result" || cmd === "results") {
      const poll = polls.get(from);
      if (!poll) return reply("❌ No active poll!");
      const counts = new Array(poll.options.length).fill(0);
      Object.values(poll.votes).forEach(v => counts[v]++);
      const total = Object.keys(poll.votes).length;
      let txt = `📊 *POLL RESULT*\n\n❓ ${poll.question}\n\n`;
      poll.options.forEach((o, i) => {
        const pct = total ? Math.round((counts[i] / total) * 100) : 0;
        const bar = "█".repeat(Math.round(pct / 10)) + "░".repeat(10 - Math.round(pct / 10));
        txt += `${i + 1}. ${o}\n${bar} ${counts[i]} votes (${pct}%)\n\n`;
      });
      txt += `Total: ${total} votes\n${pfx}poll vote <number> to vote`;
      return reply(txt);
    }

    // ===== END =====
    if (cmd === "end" || cmd === "close" || cmd === "stop") {
      const poll = polls.get(from);
      if (!poll) return reply("❌ No active poll!");
      const counts = new Array(poll.options.length).fill(0);
      Object.values(poll.votes).forEach(v => counts[v]++);
      const max = Math.max(...counts);
      const winners = poll.options.filter((_, i) => counts[i] === max);
      polls.delete(from);
      let txt = `🏆 *POLL ENDED*\n\n❓ ${poll.question}\n\n`;
      poll.options.forEach((o, i) => txt += `${i + 1}. ${o} - ${counts[i]} votes\n`);
      txt += `\n🏆 Winner: *${winners.join(", ")}* (${max} votes)`;
      return reply(txt);
    }

    // If user typed .poll <question> directly without subcmd
    if (cmd !== "menu") {
      // Treat whole args as poll creation
      const full = [cmd, ...rest].join(" ");
      if (full.includes("|")) {
        const parts = full.split("|").map(s => s.trim()).filter(Boolean);
        polls.set(from, { question: parts[0], options: parts.slice(1), votes: {}, creator: sender, createdAt: Date.now() });
        let txt = `📊 *POLL*\n\n❓ ${parts[0]}\n\n`;
        parts.slice(1).forEach((o, i) => txt += `${i + 1}. ${o}\n`);
        txt += `\nVote: ${pfx}poll vote <number>`;
        return reply(txt);
      }
    }
    return reply("❌ Unknown. Type .poll menu");
  }
};
