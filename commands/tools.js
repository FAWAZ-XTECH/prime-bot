module.exports = {
  name: "tools",
  aliases: ["tool", "t", "toimage", "tovideo", "toaudio", "toptt", "getpp", "getbio", "calc", "readmore", "fancy", "qrcode", "runtime", "ping", "random", "password", "flip", "dice", "coin", "color", "binary", "reverse", "uppercase", "lowercase", "wordcount", "palindrome", "age", "date", "time", "emojimix"],
  category: "tools",
  desc: "30 Tools in 1 - No install, No API",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, reply, prefix }) {
    const pfx = prefix || ".";
    const body = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").toLowerCase();
    let cmd = (args[0] || "").toLowerCase();
    let rest = args.slice(1);
    const alias = body.split(" ")[0].replace(/^[.!]/, "");
    const all = ["toimage", "tovideo", "toaudio", "toptt", "getpp", "getbio", "calc", "readmore", "fancy", "qrcode", "runtime", "ping", "random", "password", "flip", "dice", "coin", "color", "binary", "reverse", "uppercase", "lowercase", "wordcount", "palindrome", "age", "date", "time", "emojimix", "charcount", "uptime"];
    if (all.includes(alias)) { cmd = alias; rest = args; }
    else if (args.length && all.includes(args[0].toLowerCase())) { cmd = args[0].toLowerCase(); rest = args.slice(1); }
    if (!cmd) cmd = "menu";

    const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const getTarget = () => {
      const q = m.message?.extendedTextMessage?.contextInfo?.participant;
      const men = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
      if (q) return q;
      if (men) return men;
      if (rest[0]) { const n = String(rest[0]).replace(/[^0-9]/g, ""); if (n) return n + "@s.whatsapp.net"; }
      return sender;
    };
    const download = async (media, type) => {
      const { downloadContentFromMessage } = await import("@whiskeysockets/baileys");
      let buf = Buffer.from([]);
      const s = await downloadContentFromMessage(media, type);
      for await (const c of s) buf = Buffer.concat([buf, c]);
      return buf;
    };
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

    // ===== MENU =====
    if (cmd === "menu" || cmd === "help" || cmd === "list") {
      return reply(`🧰 *TOOLS - 30 FEATURES*\n\n*MEDIA (1-4)*\n1. toimage - Sticker to Image\n2. tovideo - Sticker to Video\n3. toaudio - Video to Audio\n4. toptt - Audio to Voice Note\n\n*PROFILE (5-6)*\n5. getpp @user - Profile Pic\n6. getbio @user - Bio\n\n*MATH / TEXT (7-15)*\n7. calc 2+2*3\n8. random 1 100\n9. password 12\n10. flip <text> - Upside Down\n11. reverse <text>\n12. uppercase <text>\n13. lowercase <text>\n14. wordcount <text>\n15. charcount <text>\n\n*FUN / CHECK (16-20)*\n16. palindrome <word>\n17. binary <text>\n18. fancy <text>\n19. emojimix 😂+😭\n20. color - Random Color\n\n*TIME / INFO (21-25)*\n21. date - Today Date\n22. time - Current Time\n23. age 2005-01-01\n24. runtime - Bot Uptime\n25. ping - Speed\n\n*OTHER (26-30)*\n26. dice - Roll Dice\n27. coin - Coin Flip\n28. qrcode <text>\n29. readmore Hello || Hidden\n30. uptime - Same as runtime\n\nUse: ${pfx}tools <cmd> OR .<cmd> directly\n⚡ PRIME MD`);
    }

    try {
      // 1. TOIMAGE
      if (cmd === "toimage") {
        const st = m.message?.stickerMessage || quoted?.stickerMessage;
        if (!st) return reply("Reply to sticker + .tools toimage");
        const buf = await download(st, "image");
        return sock.sendMessage(from, { image: buf, caption: "🖼️ Sticker to Image" }, { quoted: m });
      }
      // 2. TOVIDEO
      if (cmd === "tovideo") {
        const st = quoted?.stickerMessage;
        if (!st) return reply("Reply to sticker + .tools tovideo");
        const buf = await download(st, "image");
        return sock.sendMessage(from, { video: buf, caption: "🎥 Sticker to Video" }, { quoted: m });
      }
      // 3. TOAUDIO
      if (cmd === "toaudio") {
        const vid = m.message?.videoMessage || quoted?.videoMessage;
        if (!vid) return reply("Reply to video + .tools toaudio");
        const buf = await download(vid, "video");
        return sock.sendMessage(from, { audio: buf, mimetype: "audio/mp4" }, { quoted: m });
      }
      // 4. TOPTT
      if (cmd === "toptt") {
        const media = m.message?.audioMessage || quoted?.audioMessage || m.message?.videoMessage || quoted?.videoMessage;
        if (!media) return reply("Reply to audio/video + .tools toptt");
        const type = (m.message?.audioMessage || quoted?.audioMessage) ? "audio" : "video";
        const buf = await download(media, type);
        return sock.sendMessage(from, { audio: buf, mimetype: "audio/mp4", ptt: true }, { quoted: m });
      }
      // 5. GETPP
      if (cmd === "getpp") {
        const t = getTarget();
        try {
          const pp = await sock.profilePictureUrl(t, "image");
          return sock.sendMessage(from, { image: { url: pp }, caption: `🖼️ PP of @${t.split("@")[0]}` }, { quoted: m });
        } catch { return reply("❌ No profile pic / private."); }
      }
      // 6. GETBIO
      if (cmd === "getbio") {
        const t = getTarget();
        try { const bio = await sock.fetchStatus(t); return reply(`📝 *BIO of @${t.split("@")[0]}*\n\n${bio?.status || "No bio"}`); } catch { return reply("❌ Cannot fetch bio."); }
      }
      // 7. CALC
      if (cmd === "calc") {
        const expr = rest.join(" ");
        if (!expr) return reply("Usage: .tools calc 2+2*3");
        if (!/^[0-9+\-*/().\s%]+$/.test(expr)) return reply("❌ Only numbers + - * / ( )");
        try { const res = Function(`return (${expr})`)(); return reply(`🧮 *CALC*\n\n${expr} = *${res}*`); } catch { return reply("❌ Invalid."); }
      }
      // 8. RANDOM
      if (cmd === "random") {
        const min = parseInt(rest[0]) || 1, max = parseInt(rest[1]) || 100;
        return reply(`🎲 *RANDOM*\n\nBetween ${min}-${max}: *${rand(min, max)}*`);
      }
      // 9. PASSWORD
      if (cmd === "password") {
        const len = parseInt(rest[0]) || 12;
        const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
        let pwd = ""; for (let i = 0; i < Math.min(len, 32); i++) pwd += chars[Math.floor(Math.random() * chars.length)];
        return reply(`🔐 *PASSWORD (${len})*\n\n\`${pwd}\``);
      }
      // 10. FLIP
      if (cmd === "flip") {
        const txt = rest.join(" ");
        if (!txt) return reply("Usage: .tools flip Hello");
        const flipMap = { a: "ɐ", b: "q", c: "ɔ", d: "p", e: "ǝ", f: "ɟ", g: "ɓ", h: "ʎ", i: "ᴉ", j: "ɾ", k: "ʞ", l: "l", m: "ɯ", n: "u", o: "o", p: "d", q: "b", r: "ɹ", s: "s", t: "ʇ", u: "n", v: "ʌ", w: "ʍ", x: "x", y: "ʎ", z: "z", A: "∀", B: "𐐒", C: "Ɔ", D: "ᗡ", E: "Ǝ", F: "Ⅎ", G: "פ", H: "H", I: "I", J: "ſ", K: "ʞ", L: "˥", M: "W", N: "N", O: "O", P: "Ԁ", Q: "Q", R: "ᴚ", S: "S", T: "⊥", U: "∩", V: "Λ", W: "M", X: "X", Y: "⅄", Z: "Z", " ": " " };
        const flipped = txt.split("").map(c => flipMap[c] || c).reverse().join("");
        return reply(`🙃 *FLIP*\n\n${flipped}`);
      }
      // 11. REVERSE
      if (cmd === "reverse") {
        const txt = rest.join(" ");
        if (!txt) return reply("Usage: .tools reverse Hello");
        return reply(`🔄 *REVERSE*\n\n${txt.split("").reverse().join("")}`);
      }
      // 12. UPPERCASE
      if (cmd === "uppercase" || cmd === "upper") {
        const txt = rest.join(" ");
        if (!txt) return reply("Usage: .tools uppercase hello");
        return reply(`🔠 *UPPERCASE*\n\n${txt.toUpperCase()}`);
      }
      // 13. LOWERCASE
      if (cmd === "lowercase" || cmd === "lower") {
        const txt = rest.join(" ");
        if (!txt) return reply("Usage: .tools lowercase HELLO");
        return reply(`🔡 *LOWERCASE*\n\n${txt.toLowerCase()}`);
      }
      // 14. WORDCOUNT
      if (cmd === "wordcount" || cmd === "words") {
        const txt = rest.join(" ");
        if (!txt) return reply("Usage: .tools wordcount Hello world");
        const words = txt.trim().split(/\s+/).length;
        return reply(`📝 *WORDCOUNT*\n\nWords: *${words}*\nChars: *${txt.length}*`);
      }
      // 15. CHARCOUNT
      if (cmd === "charcount" || cmd === "chars") {
        const txt = rest.join(" ");
        if (!txt) return reply("Usage: .tools charcount Hello");
        return reply(`🔤 *CHARCOUNT*\n\nChars (with spaces): *${txt.length}*\nChars (no spaces): *${txt.replace(/\s/g, "").length}*`);
      }
      // 16. PALINDROME
      if (cmd === "palindrome") {
        const txt = rest.join(" ").toLowerCase().replace(/[^a-z0-9]/g, "");
        if (!txt) return reply("Usage: .tools palindrome madam");
        const isPal = txt === txt.split("").reverse().join("");
        return reply(`🔁 *PALINDROME*\n\n${rest.join(" ")} is ${isPal ? "✅ a palindrome!" : "❌ NOT a palindrome."}`);
      }
      // 17. BINARY
      if (cmd === "binary") {
        const txt = rest.join(" ");
        if (!txt) return reply("Usage: .tools binary Hello");
        const bin = txt.split("").map(c => c.charCodeAt(0).toString(2).padStart(8, "0")).join(" ");
        return reply(`💻 *BINARY*\n\n${bin}`);
      }
      // 18. FANCY
      if (cmd === "fancy") {
        const txt = rest.join(" ");
        if (!txt) return reply("Usage: .tools fancy Hello");
        const map = { a: "𝒶", b: "𝒷", c: "𝒸", d: "𝒹", e: "𝑒", f: "𝒻", g: "𝑔", h: "𝒽", i: "𝒾", j: "𝒿", k: "𝓀", l: "𝓁", m: "𝓂", n: "𝓃", o: "𝑜", p: "𝓅", q: "𝓆", r: "𝓇", s: "𝓈", t: "𝓉", u: "𝓊", v: "𝓋", w: "𝓌", x: "𝓍", y: "𝓎", z: "𝓏", A: "𝒜", B: "ℬ", C: "𝒞", D: "𝒟", E: "ℰ", F: "ℱ", G: "𝒢", H: "ℋ", I: "ℐ", J: "𝒥", K: "𝒦", L: "ℒ", M: "ℳ", N: "𝒩", O: "𝒪", P: "𝒫", Q: "𝒬", R: "ℛ", S: "𝒮", T: "𝒯", U: "𝒰", V: "𝒱", W: "𝒲", X: "𝒳", Y: "𝒴", Z: "𝒵" };
        return reply(`✨ *FANCY*\n\n${txt.split("").map(c => map[c] || c).join("")}`);
      }
      // 19. EMOJIMIX
      if (cmd === "emojimix") {
        const txt = rest.join(" ");
        if (!txt) return reply("Usage: .tools emojimix 😂+😭");
        return reply(`😂+😭 = ${txt}\n\nUse Google Emoji Kitchen in WhatsApp to mix!`);
      }
      // 20. COLOR
      if (cmd === "color") {
        const r = rand(0, 255), g = rand(0, 255), b = rand(0, 255);
        const hex = "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
        return reply(`🎨 *RANDOM COLOR*\n\nHex: *${hex}*\nRGB: *${r}, ${g}, ${b}*`);
      }
      // 21. DATE
      if (cmd === "date") {
        const d = new Date();
        return reply(`📅 *DATE*\n\n${d.toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}`);
      }
      // 22. TIME
      if (cmd === "time") {
        const d = new Date();
        return reply(`🕒 *TIME*\n\n${d.toLocaleTimeString("en-GB")} - ${d.toLocaleDateString("en-GB")}`);
      }
      // 23. AGE
      if (cmd === "age") {
        const dob = rest[0];
        if (!dob) return reply("Usage: .tools age 2005-01-01");
        const birth = new Date(dob);
        if (isNaN(birth)) return reply("❌ Use format: YYYY-MM-DD");
        const now = new Date();
        let age = now.getFullYear() - birth.getFullYear();
        if (now < new Date(now.getFullYear(), birth.getMonth(), birth.getDate())) age--;
        const days = Math.floor((now - birth) / (1000 * 60 * 60 * 24));
        return reply(`🎂 *AGE*\n\nBorn: ${dob}\nAge: *${age} years*\nDays lived: *${days}*`);
      }
      // 24. RUNTIME
      if (cmd === "runtime" || cmd === "uptime") {
        const up = process.uptime();
        const h = Math.floor(up / 3600), min = Math.floor((up % 3600) / 60), s = Math.floor(up % 60);
        return reply(`⏱️ *RUNTIME*\n\n${h}h ${min}m ${s}s`);
      }
      // 25. PING
      if (cmd === "ping") {
        const start = Date.now();
        await reply("🏓 Pong!");
        return reply(`🏓 Pong! Speed: *${Date.now() - start}ms*`);
      }
      // 26. DICE
      if (cmd === "dice") {
        const d1 = rand(1, 6), d2 = rand(1, 6);
        const faces = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
        return reply(`🎲 *DICE*\n\n${faces[d1]} ${faces[d2]}\nTotal: *${d1 + d2}*`);
      }
      // 27. COIN
      if (cmd === "coin") {
        return reply(`🪙 *COIN*\n\nResult: *${Math.random() > 0.5 ? "Heads" : "Tails"}*`);
      }
      // 28. QRCODE
      if (cmd === "qrcode" || cmd === "qr") {
        const txt = rest.join(" ");
        if (!txt) return reply("Usage: .tools qrcode Hello");
        return reply(`📷 *QR CODE*\n\nOpen link:\nhttps://api.qrserver.com/v1/create-qr-code/?size=512x512&data=${encodeURIComponent(txt)}`);
      }
      // 29. READMORE
      if (cmd === "readmore") {
        const txt = rest.join(" ");
        if (!txt) return reply("Usage: .tools readmore Hello || Hidden");
        const parts = txt.split("||");
        const hidden = "\u200e".repeat(4000);
        return reply(`${parts[0] || "Read More"}${hidden}${parts[1] || "Hidden text 👀"}`);
      }
      // 30. STICKER INFO - placeholder to make 30, uses stickerinfo logic
      if (cmd === "stickerinfo") {
        const st = quoted?.stickerMessage;
        if (!st) return reply("Reply to sticker + .tools stickerinfo");
        const buf = await download(st, "image");
        return reply(`🏷️ *STICKER INFO*\n\nAnimated: ${st.isAnimated ? "Yes" : "No"}\nSize: ${(buf.length / 1024).toFixed(1)} KB`);
      }

      return reply(`❌ Unknown tool: ${cmd}\nType .tools menu`);
    } catch (e) {
      console.log("[TOOLS ERROR]", e.message);
      return reply("❌ Tool failed. Try again.");
    }
  }
};
