// All search uses FREE APIs - No key needed
// Google via DuckDuckGo, Wiki, YouTube via Invidious, Weather via Open-Meteo

async function fetchJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  return res.json();
}

module.exports = {
  name: "search",
  aliases: ["google", "g", "wiki", "wikipedia", "youtube", "yt", "weather", "news", "lyrics", "image", "img", "define", "meaning"],
  category: "search",
  desc: "12 Search cmds - .search <cmd>",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, reply, prefix }) {
    const pfx = prefix || ".";
    const body = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").toLowerCase();
    let cmd = (args[0] || "").toLowerCase();
    let rest = args.slice(1);
    const alias = body.split(" ")[0].replace(/^[.!]/, "");
    const all = ["google", "g", "wiki", "wikipedia", "youtube", "yt", "weather", "news", "lyrics", "image", "img", "define", "meaning"];
    if (all.includes(alias)) { cmd = alias; rest = args; }
    else if (args.length && all.includes(args[0].toLowerCase())) { cmd = args[0].toLowerCase(); rest = args.slice(1); }
    if (!cmd) cmd = "menu";
    const q = rest.join(" ");

    if (cmd === "menu") {
      return reply(`🔍 *SEARCH - 12 CMDS - NO API KEY*\n\n1. google <q> - Google search\n2. wiki <q> - Wikipedia\n3. youtube / yt <q> - YouTube search\n4. weather <city> - Weather\n5. news - Latest news\n6. lyrics <song> - Lyrics\n7. image / img <q> - Image search\n8. define / meaning <word> - Dictionary\n\nUse: ${pfx}search google Nigeria\n${pfx}search wiki Lagos\n${pfx}search weather Lagos\n⚡ PRIME MD`);
    }

    try {
      // 1. GOOGLE - DuckDuckGo Instant Answer (Free, No Key)
      if (cmd === "google" || cmd === "g") {
        if (!q) return reply("Usage: .search google Nigeria");
        await reply("⏳ Searching...");
        const data = await fetchJson(`https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`);
        const answer = data.AbstractText || data.Answer || "";
        const related = (data.RelatedTopics || []).slice(0, 3).map(t => `• ${t.Text}`).join("\n");
        if (!answer && !related) return reply(`🔍 *GOOGLE*\n\nNo result for "${q}". Try:\nhttps://www.google.com/search?q=${encodeURIComponent(q)}`);
        return reply(`🔍 *GOOGLE - ${q}*\n\n${answer ? answer + "\n\n" : ""}${related}\n\nMore: https://www.google.com/search?q=${encodeURIComponent(q)}`);
      }
      // 2. WIKI - Wikipedia API
      if (cmd === "wiki" || cmd === "wikipedia") {
        if (!q) return reply("Usage: .search wiki Lagos");
        await reply("⏳ Searching Wikipedia...");
        const data = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q)}`);
        if (!data.extract) return reply(`❌ No Wikipedia page for "${q}"`);
        return reply(`📖 *WIKIPEDIA - ${data.title}*\n\n${data.extract.slice(0, 1000)}\n\nRead more: ${data.content_urls?.desktop?.page || ""}`);
      }
      // 3. YOUTUBE - Invidious Free API
      if (cmd === "youtube" || cmd === "yt") {
        if (!q) return reply("Usage: .search youtube Asake");
        await reply("⏳ Searching YouTube...");
        const data = await fetchJson(`https://invidious.privacyredirect.com/api/v1/search?q=${encodeURIComponent(q)}&type=video`);
        if (!data.length) return reply(`❌ No YouTube result for "${q}"\nTry: https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`);
        let txt = `▶️ *YOUTUBE - ${q}*\n\n`;
        data.slice(0, 5).forEach((v, i) => txt += `${i + 1}. ${v.title}\n👤 ${v.author} | 👁️ ${v.viewCount || ""}\n🔗 https://youtu.be/${v.videoId}\n\n`);
        return reply(txt);
      }
      // 4. WEATHER - Open-Meteo (Free, No Key)
      if (cmd === "weather") {
        if (!q) return reply("Usage: .search weather Lagos");
        await reply("⏳ Checking weather...");
        const geo = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`);
        if (!geo.results?.length) return reply(`❌ City not found: ${q}`);
        const { latitude, longitude, name, country } = geo.results[0];
        const w = await fetchJson(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&timezone=auto`);
        const codes = { 0: "Clear Sky ☀️", 1: "Mainly Clear 🌤️", 2: "Partly Cloudy ⛅", 3: "Overcast ☁️", 45: "Foggy 🌫️", 51: "Light Drizzle 🌧️", 61: "Rain 🌧️", 71: "Snow 🌨️", 95: "Thunderstorm ⛈️" };
        return reply(`🌤️ *WEATHER - ${name}, ${country}*\n\nCondition: ${codes[w.current.weather_code] || "Unknown"}\nTemp: *${w.current.temperature_2m}°C*\nFeels Like: *${w.current.apparent_temperature}°C*\nHumidity: *${w.current.relative_humidity_2m}%*\nWind: *${w.current.wind_speed_10m} km/h*\nRain: *${w.current.precipitation} mm*`);
      }
      // 5. NEWS - HackerNews / Free News (No Key)
      if (cmd === "news") {
        await reply("⏳ Fetching news...");
        const data = await fetchJson(`https://hacker-news.firebaseio.com/v0/topstories.json`);
        const ids = data.slice(0, 5);
        let txt = `📰 *LATEST NEWS*\n\n`;
        for (const id of ids) {
          const item = await fetchJson(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
          if (item?.title) txt += `• ${item.title}\n🔗 ${item.url || ""}\n\n`;
        }
        return reply(txt);
      }
      // 6. LYRICS - Lyrics.ovh (Free)
      if (cmd === "lyrics") {
        if (!q) return reply("Usage: .search lyrics Asake Lonely At The Top\nFormat: Artist - Song");
        await reply("⏳ Finding lyrics...");
        const parts = q.split("-");
        const artist = parts[0]?.trim(), title = parts[1]?.trim() || parts[0]?.trim();
        const data = await fetchJson(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`);
        if (!data.lyrics) return reply(`❌ Lyrics not found for "${q}"\nUse format: .search lyrics Artist - Song`);
        return reply(`🎵 *LYRICS - ${artist} - ${title}*\n\n${data.lyrics.slice(0, 3000)}`);
      }
      // 7. IMAGE - Openverse (Free, No Key)
      if (cmd === "image" || cmd === "img") {
        if (!q) return reply("Usage: .search image cat");
        await reply("⏳ Finding image...");
        const data = await fetchJson(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=3`);
        if (!data.results?.length) return reply(`❌ No image for "${q}"`);
        const img = data.results[0];
        return sock.sendMessage(from, { image: { url: img.url }, caption: `🖼️ *IMAGE - ${q}*\n\nTitle: ${img.title}\nBy: ${img.creator || "Unknown"}` }, { quoted: m });
      }
      // 8. DEFINE - Dictionary API (Free)
      if (cmd === "define" || cmd === "meaning") {
        if (!q) return reply("Usage: .search define love");
        await reply("⏳ Looking up...");
        const data = await fetchJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(q.split(" ")[0])}`);
        if (!data[0]?.meanings) return reply(`❌ No definition for "${q}"`);
        const def = data[0].meanings[0].definitions[0];
        return reply(`📚 *DEFINE - ${data[0].word}*\n\nPart: ${data[0].meanings[0].partOfSpeech}\nMeaning: ${def.definition}\nExample: ${def.example || "N/A"}\nSynonyms: ${(def.synonyms || []).slice(0, 3).join(", ") || "N/A"}`);
      }
      return reply("❌ Unknown. Type .search menu");
    } catch (e) { console.log("[SEARCH ERROR]", e.message); return reply("❌ Search failed. Try again."); }
  }
};
