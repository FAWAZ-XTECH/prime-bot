module.exports = {
  name: "fun",
  aliases: ["joke", "quote", "fact", "8ball", "dice", "coin", "ship", "roast", "compliment", "truth", "dare", "meme", "gay", "simp"],
  category: "fun",
  desc: "15 Fun cmds in 1 file - .fun <cmd>",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, reply }) {
    // Support both .fun joke AND .joke directly (via aliases)
    // If user typed .joke, m body starts with .joke, so cmd = joke
    const body = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").toLowerCase();
    let cmd = (args[0] || "").toLowerCase();
    let rest = args.slice(1);

    // If called via alias like .joke, .dice - args[0] is empty, cmd should be alias name
    if (!cmd || ["joke", "quote", "fact", "8ball", "dice", "coin", "ship", "roast", "compliment", "truth", "dare", "meme", "gay", "simp"].includes(body.split(" ")[0].replace(/^[.!]/, ""))) {
      const aliasCmd = body.split(" ")[0].replace(/^[.!]/, "");
      if (["joke", "quote", "fact", "8ball", "dice", "coin", "ship", "roast", "compliment", "truth", "dare", "meme", "gay", "simp"].includes(aliasCmd)) {
        cmd = aliasCmd;
        rest = args;
      }
    }
    if (!cmd) cmd = "menu";

    const getTarget = () => {
      const quoted = m.message?.extendedTextMessage?.contextInfo?.participant;
      const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
      if (quoted) return quoted;
      if (mentioned) return mentioned;
      if (rest[0]) { const n = String(rest[0]).replace(/[^0-9]/g, ""); if (n) return n + "@s.whatsapp.net"; }
      return sender;
    };
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

    // ===== MENU =====
    if (cmd === "menu" || cmd === "help" || cmd === "list") {
      return reply(`🎲 *FUN MENU - 15 CMDS*\n\n1. .fun joke\n2. .fun quote\n3. .fun fact\n4. .fun 8ball <question>\n5. .fun dice\n6. .fun coin\n7. .fun ship @user @user\n8. .fun roast @user\n9. .fun compliment @user\n10. .fun truth\n11. .fun dare\n12. .fun meme\n13. .fun gay @user\n14. .fun simp @user\n15. .fun rate @user\n\nOr use directly: .joke .dice .coin .ship\n⚡ PRIME MD`);
    }

    // ===== 1. JOKE =====
    if (cmd === "joke") {
      const jokes = [
        "Why did the chicken cross the road? To get to the other side 😂",
        "Why don't skeletons fight each other? They don't have the guts 💀",
        "What do you call a fish without eyes? A fsh 🐟",
        "Why did the math book look sad? It had too many problems 📚",
        "Why did the scarecrow win an award? He was outstanding in his field 🌾",
        "What do you call cheese that isn't yours? Nacho cheese 🧀",
        "Why did the coffee file a police report? It got mugged ☕",
        "Parallel lines have so much in common. Shame they'll never meet 😢",
        "I told my wife she was drawing her eyebrows too high. She looked surprised 😳",
        "Why don't eggs tell jokes? They'd crack each other up 🥚"
      ];
      return reply(`😂 *JOKE*\n\n${pick(jokes)}`);
    }

    // ===== 2. QUOTE =====
    if (cmd === "quote") {
      const quotes = [
        "“The best way to predict the future is to create it.” - Abraham Lincoln",
        "“Success is not final, failure is not fatal: It is the courage to continue that counts.” - Winston Churchill",
        "“Believe you can and you're halfway there.” - Theodore Roosevelt",
        "“Don't watch the clock; do what it does. Keep going.” - Sam Levenson",
        "“Your limitation is only your imagination.”",
        "“Push yourself, because no one else is going to do it for you.”",
        "“Great things never come from comfort zones.”",
        "“Dream it. Wish it. Do it.”",
        "“Success doesn't just find you. You have to go out and get it.”",
        "“Hard work beats talent when talent doesn't work hard.”"
      ];
      return reply(`✨ *QUOTE*\n\n${pick(quotes)}`);
    }

    // ===== 3. FACT =====
    if (cmd === "fact") {
      const facts = [
        "Honey never expires. Archaeologists found 3000-year-old honey still edible 🍯",
        "Bananas are berries, but strawberries are NOT berries 🍌",
        "Octopuses have 3 hearts 🐙",
        "The Eiffel Tower grows 15cm taller in summer 🗼",
        "Humans share 60% DNA with bananas 🧬",
        "A day on Venus is longer than a year on Venus 🪐",
        "Hot water freezes faster than cold water - Mpemba Effect ❄️",
        "Sharks existed before trees 🦈",
        "Your brain uses 20% of your body's energy 🧠",
        "There are more stars in the universe than grains of sand on Earth ✨"
      ];
      return reply(`🧠 *DID YOU KNOW?*\n\n${pick(facts)}`);
    }

    // ===== 4. 8BALL =====
    if (cmd === "8ball") {
      if (!rest.join(" ")) return reply("Usage: .fun 8ball Will I pass exam?");
      const answers = ["Yes ✅", "No ❌", "Maybe 🤔", "Definitely! 💯", "Never 😂", "Ask again later 🔮", "Without a doubt! 🔥", "Don't count on it 🙅", "Yes in your dreams 😴", "Absolutely! 🎉"];
      return reply(`🎱 *8BALL*\n\nQ: ${rest.join(" ")}\nA: ${pick(answers)}`);
    }

    // ===== 5. DICE =====
    if (cmd === "dice") {
      const d1 = rand(1, 6), d2 = rand(1, 6);
      const faces = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
      return reply(`🎲 *DICE*\n\n${faces[d1]} ${faces[d2]}\nYou rolled: *${d1 + d2}*`);
    }

    // ===== 6. COIN =====
    if (cmd === "coin" || cmd === "flip") {
      const res = Math.random() > 0.5 ? "Heads 🪙" : "Tails 🪙";
      return reply(`🪙 *COIN FLIP*\n\nResult: *${res}*`);
    }

    // ===== 7. SHIP =====
    if (cmd === "ship") {
      const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
      const u1 = mentioned[0] || sender;
      const u2 = mentioned[1] || getTarget();
      const percent = rand(1, 100);
      let msg = percent > 80 ? "Perfect match! 💍" : percent > 50 ? "Good match! ❤️" : percent > 30 ? "Maybe... 🤔" : "Nope 😂";
      const bar = "❤️".repeat(Math.ceil(percent / 10)) + "🤍".repeat(10 - Math.ceil(percent / 10));
      return reply(`💘 *SHIP*\n\n@${u1.split("@")[0]} ❤️ @${u2.split("@")[0]}\n\n${bar} ${percent}%\n${msg}`, { mentions: [u1, u2] });
    }

    // ===== 8. ROAST =====
    if (cmd === "roast") {
      const t = getTarget();
      const roasts = [
        "Your brain is like a browser with 100 tabs open and none of them loading 🧠💀",
        "You're the reason the gene pool needs a lifeguard 😂",
        "I'd agree with you but then we'd both be wrong 🤡",
        "You're not stupid, you just have bad luck thinking 🫠",
        "Your WiFi is faster than your brain 📶",
        "If laziness was a job, you'd be CEO 😴",
        "You have the personality of a wet sock 🧦",
        "Your face makes onions cry 😭"
      ];
      return reply(`🔥 *ROAST*\n\n@${t.split("@")[0]} - ${pick(roasts)}`, { mentions: [t] });
    }

    // ===== 9. COMPLIMENT =====
    if (cmd === "compliment") {
      const t = getTarget();
      const comps = [
        "You have the best smile! 😊",
        "You're smarter than you think! 🧠",
        "Your energy is contagious! ✨",
        "You make everyone around you happy! 🌈",
        "You're a true legend! 👑",
        "Your vibes are unmatched! 🔥",
        "You're beautiful inside and out! 💖"
      ];
      return reply(`💖 *COMPLIMENT*\n\n@${t.split("@")[0]} - ${pick(comps)}`, { mentions: [t] });
    }

    // ===== 10. TRUTH =====
    if (cmd === "truth") {
      const truths = [
        "What is your biggest secret? 🤫",
        "Who is your crush? 😍",
        "What is the most embarrassing thing you did? 😳",
        "Have you ever lied to your best friend?",
        "What is your biggest fear?",
        "Who was your first love?",
        "Have you ever cheated in an exam? 📚",
        "What is the worst lie you ever told?"
      ];
      return reply(`🤫 *TRUTH*\n\n${pick(truths)}`);
    }

    // ===== 11. DARE =====
    if (cmd === "dare") {
      const dares = [
        "Send a voice note singing your favourite song 🎤",
        "Change your profile pic to a funny face for 1 hour 😂",
        "Text your crush 'Hi' right now 😍",
        "Do 10 pushups and send video 💪",
        "Speak in a funny accent for next 5 messages 🎭",
        "Send your last photo in gallery 📸",
        "Dance and send video 💃",
        "Call someone and say 'I love you' 📞"
      ];
      return reply(`😈 *DARE*\n\n${pick(dares)}`);
    }

    // ===== 12. MEME (text meme) =====
    if (cmd === "meme") {
      const memes = [
        "Me: I will sleep early\nAlso me at 3AM: Watching cat videos 🐱",
        "Nobody:\nMe during exam: *looks at ceiling for answers* 😂",
        "My bank account after salary: 💰\nMy bank account after 2 days: 💀",
        "Teacher: Why are you late?\nMe: Traffic\nAlso me: Woke up late 😴",
        "Mom: Who broke the plate?\nMe: *looks at dog* 🐶",
        "WiFi goes off for 1 sec\nMe: My life is over 😭"
      ];
      return reply(`😂 *MEME*\n\n${pick(memes)}`);
    }

    // ===== 13. GAY METER =====
    if (cmd === "gay") {
      const t = getTarget();
      const pct = rand(0, 100);
      return reply(`🏳️‍🌈 *GAY METER*\n\n@${t.split("@")[0]} is *${pct}%* gay 😂`, { mentions: [t] });
    }

    // ===== 14. SIMP METER =====
    if (cmd === "simp") {
      const t = getTarget();
      const pct = rand(0, 100);
      return reply(`🥺 *SIMP METER*\n\n@${t.split("@")[0]} is *${pct}%* simp 😂`, { mentions: [t] });
    }

    // ===== 15. RATE =====
    if (cmd === "rate") {
      const t = getTarget();
      const pct = rand(1, 10);
      return reply(`⭐ *RATE*\n\n@${t.split("@")[0]} is *${pct}/10* ${pct >= 8 ? "🔥" : pct >= 5 ? "👍" : "😂"}`, { mentions: [t] });
    }

    return reply(`❌ Unknown fun cmd: ${cmd}\nType .fun menu`);
  }
};
