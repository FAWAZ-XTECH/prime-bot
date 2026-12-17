const games = new Map();
const scores = new Map();
function getScore(id) { if (!scores.has(id)) scores.set(id, { wins: 0, coins: 100 }); return scores.get(id); }
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// ===== 100 TRUTH =====
const TRUTH = ["What is your biggest secret? 😏","Who is your crush? 👀","Most embarrassing thing you did?","Have you ever lied to parents?","What is your worst habit?","Who do you stalk on WhatsApp? 😂","What is your biggest fear?","Ever cheated in exam?","What is your dream job?","Who is your best friend?","What is your hidden talent?","Have you ever cried in school?","What is your biggest regret?","Who was your first crush?","Have you ever broken a promise?","What is your favourite food?","Who do you miss most?","What makes you angry?","Have you ever stolen something?","What is your phone wallpaper?","Who is the funniest in this group?","Have you ever faked sick?","What is your guilty pleasure?","Who do you text most?","What is your biggest dream?","Ever been caught lying?","What is your worst subject?","Who is your celebrity crush?","Have you ever ghosted someone?","What is your nickname?","What is your biggest insecurity?","Have you ever had a dream about someone here?","What is your favourite song?","Who would you marry in this group? 😂","Have you ever peed in pool?","What is your worst haircut?","Ever slept in class?","What is your most used emoji?","Who is your role model?","Have you ever broken someone's heart?","What is your favourite memory?","Ever been in love?","What is your biggest lie?","Who is the smartest here?","Have you ever been punished?","What is your favourite movie?","Ever cried over a movie?","What is your dream car?","Who do you admire?","Have you ever been jealous?","What is your worst fear?","Ever failed an exam?","What is your favourite colour?","Who is your childhood friend?","Have you ever eaten something weird?","What is your biggest achievement?","Ever had a nightmare?","What is your favourite season?","Who makes you laugh most?","Have you ever lost a friend?","What is your favourite place?","Ever been to hospital?","What is your pet name?","Who is your favourite teacher?","Have you ever been bullied?","What is your favourite game?","Ever stayed up all night?","What is your dream country?","Who is your favourite musician?","Have you ever been embarrassed in public?","What is your favourite snack?","Ever been caught sleeping?","What is your biggest wish?","Who do you trust most?","Have you ever been in fight?","What is your favourite sport?","Ever been scared of dark?","What is your favourite animal?","Who is your favourite YouTuber?","Have you ever been late to school?","What is your favourite drink?","Ever broken your phone?","What is your favourite subject?","Who is your favourite family member?","Have you ever been to Lagos?","What is your favourite holiday?","Ever been lost?","What is your favourite joke?","Who is the laziest here?","Have you ever been pranked?","What is your favourite app?","Ever been caught cheating?","What is your favourite day?","Who is your favourite actor?","Have you ever been in love with teacher? 😂","What is your favourite ice cream?","Ever been to beach?","What is your favourite book?","Who is your favourite footballer?","Have you ever been hungry all day?","What is your favourite time of day?","Ever been bitten by dog?","What is your favourite smell?","Who is the most annoying here? 😂","Have you ever been happy for no reason?","What is your favourite dance?","Ever been on stage?","What is your favourite thing about yourself?"];

// ===== 100 DARE =====
const DARE = ["Send voice note singing 🎤","Change DP for 1 hour 😂","Text your crush Hi 👋","Do 10 pushups + video 💪","Speak funny voice 5 mins","Send last photo in gallery 📸","Dance + send video 💃","Call best friend say I love you ❤️","Eat spoon of pepper 🌶️","Send selfie with funny face 🤪","Say alphabet backwards","Do 20 squats","Imitate your teacher","Send screenshot of battery %","Write I love PRIME MD as status","Send voice note in baby voice 👶","Dance like chicken 🐔","Eat lemon + video 🍋","Send your crush emoji 😍","Do catwalk + video","Speak only English 10 mins","Send your favourite meme","Imitate a goat 🐐","Send voice note laughing 10 secs","Change name to I Love Bot for 1hr","Do 5 jumping jacks + video","Send photo of your shoe","Say tongue twister 3x fast","Send voice note whispering","Eat raw onion 😭","Do plank 30 secs","Send your hand photo","Imitate your mum","Send voice note as robot 🤖","Dance to no music","Send your leg photo","Say I am beautiful 5x","Do 10 situps","Send photo of your room","Imitate dog barking 🐕","Send voice note in Yoruba","Eat bread without water","Do funny face + send","Send your eye closeup","Say 5 compliments to group","Imitate a baby crying","Send your toe photo 😂","Do 10 star jumps","Send voice note as old man 👴","Eat sugar spoon","Dance with broom","Send your shadow photo","Imitate cat meow","Send voice note singing national anthem","Do 15 pushups","Send your ear photo","Say your crush name loud + voice note","Eat garlic + video 🧄","Do moonwalk","Send your smile selfie","Imitate monkey 🐵","Send voice note as news reporter","Do 20 lunges","Send photo of your food","Say I am a chicken 3x","Eat ice cube","Do handstand (try) 🤸","Send your forehead photo","Imitate lion roar 🦁","Send voice note in Igbo","Do 30 secs dancing","Send photo of your bag","Say 3 tongue twisters","Eat banana in 10 secs 🍌","Do funny walk + video","Send your nails photo","Imitate frog 🐸","Send voice note as pastor","Do 10 burpees","Send photo of your water bottle","Say Hello in 5 languages","Eat cucumber + salt","Do robot dance 🤖","Send your hair photo","Imitate snake 🐍","Send voice note as teacher","Do 1 min silence + video","Send photo of your bed","Say your favourite food 10x","Eat carrot like rabbit 🥕","Do chicken dance","Send your lips photo","Imitate elephant 🐘","Send voice note as DJ","Do 10 high knees","Send photo of your door","Say I love you to group","Eat tomato like apple 🍅","Do spin 10x + video","Send your palm photo","Imitate horse 🐴","Send voice note as baby","Do 20 secs wall sit","Send photo of your charger","Say your full name backwards","Eat biscuit without hands 🍪","Do silly face + send","Send your knee photo","Imitate pig 🐷","Send voice note as soldier","Do 5 cartwheels (try)"];

// ===== 100 JOKE =====
const JOKES = ["Why did chicken cross road? To get to other side! 🐔","What do you call fish without eyes? A fsh! 🐟","Why did maths book look sad? Too many problems! 📚","What is orange and sounds like parrot? Carrot! 🥕","Why did scarecrow win award? Outstanding in field! 🌾","What do you call cheese that isn't yours? Nacho cheese! 🧀","Why did bicycle fall? It was two-tired! 🚲","What is brown and sticky? A stick! 🪵","Why did tomato blush? Saw salad dressing! 🍅","What do you call lazy kangaroo? Pouch potato! 🦘","Why did golfer bring 2 pants? Hole in one! ⛳","What is a computer's favourite snack? Microchips! 💻","Why did banana go to doctor? Not peeling well! 🍌","What do you call a sleeping bull? Bulldozer! 🐂","Why did cookie go to doctor? Felt crumby! 🍪","What is a tree's favourite drink? Root beer! 🌳","Why did frog take bus? Car was toad! 🐸","What do you call a fish with no eyes? Fsh!","Why did student eat homework? Teacher said piece of cake! 🎂","What is a cat's favourite colour? Purr-ple! 🐱","Why did cow go to space? See moooon! 🐄","What do you call a bear with no teeth? Gummy bear! 🐻","Why did phone go to school? To get smarter! 📱","What is a ghost's favourite food? Boo-berry! 👻","Why did lion eat tightrope walker? Wanted well-balanced meal! 🦁","What do you call a dog that does magic? Labracadabrador! 🐕","Why did egg hide? Was a little chicken! 🥚","What is a snake's favourite subject? Hisss-tory! 🐍","Why did skeleton not go to party? No body to go with! 💀","What do you call a pig that knows karate? Pork chop! 🐷","Why did man put money in freezer? Wanted cold cash! 🧊","What is a bird's favourite game? Duck duck goose! 🦆","Why did coffee file police report? Got mugged! ☕","What do you call a can opener that doesn't work? Can't opener! 🥫","Why did teddy bear skip cake? Was stuffed! 🧸","What is a vampire's favourite fruit? Neck-tarine! 🧛","Why did man run around bed? Catch up on sleep! 🛏️","What do you call a boomerang that doesn't return? Stick! 🪃","Why did picture go to jail? Was framed! 🖼️","What is a witch's favourite subject? Spelling! 🧙","Why did football go to bank? Get his quarterback! 🏈","What do you call a cow with no legs? Ground beef! 🐄","Why did man put clock in blender? Wanted to make time fly! ⏰","What is a mouse's favourite game? Hide and squeak! 🐭","Why did banana wear sunscreen? Didn't want to peel! 🍌","What do you call a fish that wears bowtie? Sofishticated! 🐠","Why did student bring ladder to school? Wanted high grades! 🪜","What is a lion's favourite food? Baked beings! 🦁","Why did tomato turn red? Saw salad dressing!","What do you call a sleeping dinosaur? Dino-snore! 🦕","Why did book join police? Wanted to get to bottom of story! 📖","What is a cat's favourite movie? Puss in Boots! 🐱","Why did man eat clock? Wanted to go back in time!","What do you call a sheep with no legs? Cloud! 🐑","Why did chicken join band? Had drumsticks! 🥁","What is a dog's favourite instrument? Trombone! 🐕","Why did ghost go to party? Wanted to boogie! 👻","What do you call a bee that can't make up mind? Maybe! 🐝","Why did apple stop? Ran out of juice! 🍎","What is a frog's favourite drink? Croak-a-cola! 🐸","Why did man put car in oven? Wanted hot wheels! 🚗","What do you call a bear in rain? Drizzly bear! 🐻","Why did skeleton go to hospital? Had skele-ton of problems! 💀","What is a pirate's favourite letter? R! 🏴‍☠️","Why did cow wear bell? Wanted to be herd! 🔔","What do you call a dog in winter? Chilli dog! 🌶️","Why did banana go to party? Wanted to split! 🍌","What is a spider's favourite thing? Web-sites! 🕷️","Why did man put shoes in fridge? Wanted cool kicks! 👟","What do you call a fish that plays piano? Tuna! 🎹","Why did orange stop? Ran out of juice! 🍊","What is a monkey's favourite cookie? Chocolate chimp! 🐒","Why did man bring string to bar? Wanted to tie one on! 🍺","What do you call a rabbit with fleas? Bugs Bunny! 🐰","Why did elephant wear green socks? To hide in grass! 🐘","What is a snowman's favourite drink? Ice tea! ⛄","Why did man go to dentist? Wanted to get to root of problem! 🦷","What do you call a cow that plays guitar? Moo-sician! 🎸","Why did chicken cross playground? Get to other slide! 🛝","What is a vampire's favourite dog? Bloodhound! 🩸","Why did man put ladder on bus? Wanted to get on top! 🚌","What do you call a cat that eats lemons? Sourpuss! 🍋","Why did banana not go to school? Wasn't a-peeling! 🍌","What is a ghost's favourite dessert? I-scream! 🍦","Why did man wear two watches? Wanted to have good time! ⌚","What do you call a fish with degree? Smart fish! 🎓","Why did cow jump over moon? Wanted to be famous! 🌙","What is a dog's favourite city? New Yorkie! 🗽","Why did man eat pencil? Wanted to draw blood! ✏️","What do you call a pig that does karate? Pork chop! 🥋","Why did tomato go to gym? Wanted to ketchup! 🍅","What is a lion's favourite day? Mane-day! 🦁","Why did man put ice in his bed? Wanted to sleep cool! 🧊","What do you call a bear that tells jokes? Comedi-bear! 🐻","Why did chicken wear glasses? Wanted to see better! 👓","What is a snake's favourite dance? Mamba! 🐍","Why did man bring broom to party? Wanted to sweep her off feet! 🧹","What do you call a dog that can do magic? Labracadabrador! ✨","Why did egg go to school? Wanted to get egg-ucated! 🥚","What is a cat's favourite book? The Great Catsby! 📚","Why did man put money in blender? Wanted liquid assets! 💸","What do you call a fish that needs help? Need a hand! 🐟"];

// ===== 100 ROAST (Friendly / Clean) =====
const ROASTS = ["Your brain is like WiFi - weak signal! 📶","You are so slow, snail overtakes you! 🐌","Your jokes are drier than harmattan! 😂","You look like loading screen - stuck! ⏳","Your phone is smarter than you! 📱","You are proof that evolution can go backwards!","Your haircut looks like mistake! ✂️","You are like Monday - nobody likes you!","Your face is like expired bread! 🍞","You run like tortoise in race! 🐢","Your IQ is lower than your shoe size! 👟","You are like NEPA - always off! 💡","You are so short, ant looks tall! 🐜","Your dance is like earthquake! 💃","You are like empty plate - nothing inside! 🍽️","Your voice is like broken speaker! 🔊","You are like 1% battery - dying! 🔋","Your style is from 1990! 👴","You are like traffic in Lagos - stuck! 🚗","Your brain needs update! 🔄","You are like cold rice - hard! 🍚","Your selfie needs filter + prayer! 🤳","You are like broken umbrella - useless in rain! ☔","Your laugh is like goat! 🐐","You are like expired milk - sour! 🥛","Your memory is like fish - 3 secs! 🐟","You are like PHCN - unreliable! ⚡","Your head is like empty bucket! 🪣","You are like 2G network - slow! 📶","Your fashion is like scarecrow! 🌾","You are like maths - hard to understand! ➗","Your height is like table - short! 🪑","You are like generator - noisy! 🔊","Your cooking can wake dead! 🍲","You are like old Nokia - outdated! 📞","Your teeth are like keyboard - spaced! ⌨️","You are like rainy season - always wet! 🌧️","Your brain is on airplane mode! ✈️","You are like burnt jollof - black! 🍚","Your nose is like antenna! 📡","You are like 0 naira - no value! 💸","Your walking is like penguin! 🐧","You are like broken chair - can't stand! 🪑","Your English is like Google Translate! 🌍","You are like expired biscuit - stale! 🍪","Your eyes are like torch - too bright! 🔦","You are like Okada - always shaking! 🏍️","Your legs are like matchstick! 🦵","You are like no network - disconnected! 📵","Your face is like calendar - old! 📅","You are like dirty water - unclear! 💧","Your handwriting is like doctor's! 🩺","You are like 1k data - finishes fast! 📊","Your shoe is like boat - big! 🚢","You are like mosquito - annoying! 🦟","Your smile is like broken fence! 😁","You are like cold tea - no ginger! 🍵","Your brain is like empty room! 🏠","You are like Lagos bus - crowded! 🚌","Your voice is like alarm - annoying! ⏰","You are like fake designer - copy! 👕","Your idea is like 2 + 2 = 5! ❌","You are like old tyre - flat! 🛞","Your face is like potato! 🥔","You are like no light - dark! 🌑","Your dance is like robot broken! 🤖","You are like 1 minute - short! ⏱️","Your hair is like bush! 🌿","You are like cold amala - hard! 🍲","Your laugh is like hyena! 😂","You are like empty bottle - no content! 🍾","Your speed is like snail mail! 🐌","You are like 1999 - old! 📟","Your brain is like calculator without battery! 🧮","You are like wet cloth - heavy! 👕","Your face is like onion - makes cry! 🧅","You are like 0% - nothing! 0️⃣","Your style is like market woman! 🛍️","You are like broken pen - no ink! 🖊️","Your teeth are like fence - gap! 😬","You are like slow internet - buffering! 🔄","Your height is like ant! 🐜","You are like expired SIM - no network! 📱","Your nose is like balloon! 🎈","You are like cold soup - no taste! 🍜","Your brain is like sieve - leaking! 🕳️","You are like old shoe - smelly! 👞","Your face is like wall - flat! 🧱","You are like 2+2 - too easy! 😏","Your voice is like frog! 🐸","You are like no fuel - empty! ⛽","Your dance is like statue! 🗿","You are like broken TV - no picture! 📺","Your hair is like wire! 🔌","You are like cold pepper soup - no pepper! 🌶️","Your smile is like mask! 🎭","You are like 1 star hotel - poor! ⭐","Your brain is like cloud - foggy! ☁️","You are like old book - dusty! 📖","Your legs are like spaghetti! 🍝","You are like no sugar - bitter! 😖","Your face is like moon - crater! 🌙","You are like broken fan - no air! 🌀"];

// ===== 50 QUIZ / 30 RIDDLE (Many More) =====
const QUIZ = [
  { q: "Capital of Nigeria?", a: "abuja", opts: ["Lagos", "Abuja", "Kano", "Ibadan"] },
  { q: "What is 15 + 27?", a: "42", opts: ["40", "42", "45", "52"] },
  { q: "Largest planet?", a: "jupiter", opts: ["Mars", "Jupiter", "Saturn", "Earth"] },
  { q: "Fastest land animal?", a: "cheetah", opts: ["Lion", "Cheetah", "Horse", "Dog"] },
  { q: "What is 9 x 9?", a: "81", opts: ["72", "81", "90", "99"] },
  { q: "Capital of France?", a: "paris", opts: ["London", "Paris", "Berlin", "Rome"] },
  { q: "What is H2O?", a: "water", opts: ["Salt", "Water", "Oxygen", "Fire"] },
  { q: "How many legs does spider have?", a: "8", opts: ["6", "8", "10", "4"] },
  { q: "What is 100 / 4?", a: "25", opts: ["20", "25", "30", "40"] },
  { q: "Who wrote Romeo & Juliet?", a: "shakespeare", opts: ["Shakespeare", "Dickens", "Achebe", "Soyinka"] },
  { q: "What is largest ocean?", a: "pacific", opts: ["Atlantic", "Pacific", "Indian", "Arctic"] },
  { q: "What is 7 x 8?", a: "56", opts: ["54", "56", "48", "64"] },
  { q: "Which animal barks?", a: "dog", opts: ["Cat", "Dog", "Cow", "Goat"] },
  { q: "Capital of Ghana?", a: "accra", opts: ["Accra", "Lagos", "Abuja", "Abidjan"] },
  { q: "What is 50 - 23?", a: "27", opts: ["27", "23", "33", "37"] },
  { q: "What colour is banana?", a: "yellow", opts: ["Red", "Yellow", "Green", "Blue"] },
  { q: "How many days in week?", a: "7", opts: ["5", "6", "7", "8"] },
  { q: "What is square root of 144?", a: "12", opts: ["11", "12", "14", "16"] },
  { q: "Which is biggest mammal?", a: "blue whale", opts: ["Elephant", "Blue Whale", "Lion", "Hippo"] },
  { q: "What is 12 x 12?", a: "144", opts: ["124", "144", "132", "156"] },
];
const RIDDLES = [
  { q: "I speak without mouth, hear without ears. What am I?", a: "echo" },
  { q: "What has keys but can't open locks?", a: "piano" },
  { q: "More you take, more you leave behind?", a: "footsteps" },
  { q: "What has face + 2 hands, no arms?", a: "clock" },
  { q: "What gets wetter the more it dries?", a: "towel" },
  { q: "What has 1 eye but can't see?", a: "needle" },
  { q: "What comes once in minute, twice in moment, never in thousand years?", a: "m" },
  { q: "What has neck but no head?", a: "bottle" },
  { q: "What can you catch but never throw?", a: "cold" },
  { q: "What runs but never walks?", a: "water" },
];
const WOULDYOU = [
  "Would you rather be rich or famous?", "Would you rather fly or be invisible?", "Would you rather live in Lagos or Abuja?",
  "Would you rather have 1M naira or 1M followers?", "Would you rather be smart or handsome/beautiful?",
  "Would you rather eat only rice or only beans forever?", "Would you rather never use phone or never eat meat?",
  "Would you rather be a dog or cat for a day?", "Would you rather have super strength or super speed?",
  "Would you rather live without internet or without AC?"
];
const FACTS = [
  "Honey never expires! 🍯", "Bananas are berries, but strawberries are not! 🍌", "Octopus has 3 hearts! 🐙",
  "Nigeria has over 500 languages! 🇳🇬", "Sharks existed before trees! 🦈", "Your brain uses 20% of your energy! 🧠",
  "Lagos is the largest city in Africa! 🌆", "Hot water freezes faster than cold water! 🧊", "A day on Venus is longer than a year! 🪐",
  "Cows have best friends! 🐄"
];

module.exports = {
  name: "games",
  aliases: ["game", "play", "rps", "guess", "quiz", "truth", "dare", "slots", "coinflip", "dicegame", "math", "riddle", "tictactoe", "ttt", "blackjack", "score", "joke", "roast", "insult", "wouldyou", "fact", "wyr"],
  category: "games",
  desc: "100 Truth + 100 Dare + 100 Joke + 100 Roast + Games",
  ownerOnly: false,
  mainOwnerOnly: false,

  async execute({ sock, m, from, args, sender, reply, prefix }) {
    const pfx = prefix || ".";
    const body = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").toLowerCase();
    let cmd = (args[0] || "").toLowerCase();
    let rest = args.slice(1);
    const alias = body.split(" ")[0].replace(/^[.!]/, "");
    const all = ["rps", "guess", "quiz", "truth", "dare", "slots", "coinflip", "dicegame", "math", "riddle", "tictactoe", "ttt", "blackjack", "score", "joke", "roast", "insult", "wouldyou", "fact", "wyr", "play"];
    if (all.includes(alias)) { cmd = alias; rest = args; }
    else if (args.length && all.includes(args[0].toLowerCase())) { cmd = args[0].toLowerCase(); rest = args.slice(1); }
    if (!cmd) cmd = "menu";
    const user = sender || m.key.participant || from;
    const score = getScore(user);
    const ans = rest.join(" ").toLowerCase().trim();

    if (cmd === "menu" || cmd === "play") {
      return reply(`🎮 *GAMES UPGRADED - 400+ ITEMS*\n\n*100 EACH*\n1. truth - 100 Truth Questions\n2. dare - 100 Dares\n3. joke - 100 Jokes\n4. roast / insult <name> - 100 Friendly Roasts\n\n*MANY MORE*\n5. wouldyou / wyr - 10 Would You Rather\n6. fact - 10 Facts\n7. quiz - 20 Quiz\n8. riddle - 10 Riddles\n9. rps rock/paper/scissors\n10. guess <1-100>\n11. math\n12. slots 🎰\n13. coinflip heads/tails\n14. blackjack\n15. dicegame\n16. score\n\nUse: ${pfx}games truth\n${pfx}games dare\n${pfx}games joke\n${pfx}games roast John\n⚡ PRIME MD`);
    }
    if (cmd === "score") return reply(`🏆 *SCORE*\nWins: *${score.wins}* | Coins: *${score.coins}*`);
    if (cmd === "truth") return reply(`🤫 *TRUTH (${TRUTH.length})*\n\n${pick(TRUTH)}\n\nNext: ${pfx}games truth`);
    if (cmd === "dare") return reply(`😈 *DARE (${DARE.length})*\n\n${pick(DARE)}\n\nNext: ${pfx}games dare`);
    if (cmd === "joke") return reply(`😂 *JOKE (${JOKES.length})*\n\n${pick(JOKES)}\n\nNext: ${pfx}games joke`);
    if (cmd === "roast" || cmd === "insult") {
      const name = rest.join(" ") || "you";
      return reply(`🔥 *ROAST (${ROASTS.length})*\n\n${name}: ${pick(ROASTS)}\n\nNext: ${pfx}games roast ${name}`);
    }
    if (cmd === "wouldyou" || cmd === "wyr") return reply(`🤔 *WOULD YOU RATHER*\n\n${pick(WOULDYOU)}`);
    if (cmd === "fact") return reply(`💡 *FACT*\n\n${pick(FACTS)}`);

    // ===== OLD GAMES (Same as before - RPS, Guess, Quiz, Math, Riddle, Slots, Dice, Coin, Blackjack) =====
    if (cmd === "rps") {
      const choices = ["rock", "paper", "scissors"];
      if (!choices.includes(ans)) return reply("Usage: .games rps rock / paper / scissors");
      const bot = pick(choices);
      const win = (ans === "rock" && bot === "scissors") || (ans === "paper" && bot === "rock") || (ans === "scissors" && bot === "paper");
      const draw = ans === bot;
      if (win) { score.wins++; score.coins += 10; }
      const emoji = { rock: "🪨", paper: "📄", scissors: "✂️" };
      return reply(`✂️ *RPS*\n\nYou: ${emoji[ans]} ${ans}\nBot: ${emoji[bot]} ${bot}\n\n${draw ? "🤝 DRAW!" : win ? "🎉 WIN! +10 coins" : "😢 LOSE!"}\nCoins: ${score.coins}`);
    }
    if (cmd === "guess") {
      if (!games.has(from)) { games.set(from, { type: "guess", num: rand(1, 100), tries: 0 }); return reply(`🔢 *GUESS*\nI picked 1-100. Guess: ${pfx}games guess 50`); }
      const g = games.get(from); if (g.type !== "guess") { games.delete(from); return reply("Reset. Type .games guess again."); }
      const n = parseInt(ans); if (isNaN(n)) return reply("Usage: .games guess 50"); g.tries++;
      if (n === g.num) { score.wins++; score.coins += 20; games.delete(from); return reply(`🎉 CORRECT! Was ${g.num} | Tries: ${g.tries} | +20 coins!`); }
      return reply(`${n < g.num ? "📈 HIGHER!" : "📉 LOWER!"} Tries: ${g.tries}`);
    }
    if (cmd === "quiz") {
      if (!games.has(from) || games.get(from).type !== "quiz") {
        const q = pick(QUIZ); games.set(from, { type: "quiz", q });
        return reply(`🧠 *QUIZ*\n\n${q.q}\n\n${q.opts.map((o, i) => `${i + 1}. ${o}`).join("\n")}\n\nReply: ${pfx}games quiz <answer>`);
      }
      const g = games.get(from); const userAns = g.q.opts[parseInt(ans) - 1]?.toLowerCase() || ans; games.delete(from);
      if (userAns === g.q.a) { score.wins++; score.coins += 15; return reply(`✅ CORRECT! +15 coins!`); }
      return reply(`❌ Wrong! Answer: *${g.q.a}*`);
    }
    if (cmd === "math") {
      if (!games.has(from) || games.get(from).type !== "math") {
        const a = rand(5, 50), b = rand(5, 50), op = pick(["+", "-", "x"]); const res = op === "+" ? a + b : op === "-" ? a - b : a * b;
        games.set(from, { type: "math", res }); return reply(`🧮 *MATH*\nWhat is ${a} ${op} ${b} = ?\nReply: ${pfx}games math <answer>`);
      }
      const g = games.get(from); const n = parseInt(ans); games.delete(from);
      if (n === g.res) { score.wins++; score.coins += 10; return reply(`✅ CORRECT! +10 coins!`); }
      return reply(`❌ Wrong! Answer: *${g.res}*`);
    }
    if (cmd === "riddle") {
      if (!games.has(from) || games.get(from).type !== "riddle") {
        const r = pick(RIDDLES); games.set(from, { type: "riddle", r }); return reply(`🧩 *RIDDLE*\n\n${r.q}\n\nReply: ${pfx}games riddle <answer>`);
      }
      const g = games.get(from); games.delete(from);
      if (ans.includes(g.r.a)) { score.wins++; score.coins += 15; return reply(`✅ CORRECT! Answer: ${g.r.a}`); }
      return reply(`❌ Wrong! Answer: *${g.r.a}*`);
    }
    if (cmd === "slots") {
      const emojis = ["🍒", "🍋", "🍇", "💎", "🔔", "⭐", "7️⃣"]; const s1 = pick(emojis), s2 = pick(emojis), s3 = pick(emojis);
      const win = s1 === s2 && s2 === s3; if (win) { score.wins++; score.coins += 50; }
      return reply(`🎰 *SLOTS*\n| ${s1} | ${s2} | ${s3} |\n\n${win ? "🎉 JACKPOT! +50" : "😢 Try again!"}\nCoins: ${score.coins}`);
    }
    if (cmd === "dicegame" || cmd === "dice") {
      const d1 = rand(1, 6), d2 = rand(1, 6); const faces = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
      return reply(`🎲 *DICE*\n${faces[d1]} ${faces[d2]}\nTotal: *${d1 + d2}*`);
    }
    if (cmd === "coinflip") {
      const res = Math.random() > 0.5 ? "Heads" : "Tails";
      if (ans === "heads" || ans === "tails") { const win = ans === res.toLowerCase(); if (win) { score.coins += 10; score.wins++; } return reply(`🪙 *COIN*\nYou: ${ans}\nResult: *${res}*\n${win ? "🎉 WIN! +10" : "😢 LOSE!"}`); }
      return reply(`🪙 *COIN*\nResult: *${res}*\nPlay: ${pfx}games coinflip heads`);
    }
    if (cmd === "blackjack" || cmd === "bj") {
      const player = rand(2, 11) + rand(2, 11), bot = rand(2, 11) + rand(2, 11); let result = "";
      if (player > 21) result = "😢 Bust!"; else if (bot > 21 || player > bot) { result = "🎉 WIN! +20"; score.wins++; score.coins += 20; } else if (player === bot) result = "🤝 Draw!"; else result = "😢 Dealer wins.";
      return reply(`🃏 *BLACKJACK*\nYou: *${player}* | Dealer: *${bot}*\n${result}\nCoins: ${score.coins}`);
    }
    if (cmd === "tictactoe" || cmd === "ttt") {
      return reply(`⭕ *TICTACTOE*\nBoard:\n1️⃣ 2️⃣ 3️⃣\n4️⃣ 5️⃣ 6️⃣\n7️⃣ 8️⃣ 9️⃣\nUse RPS / Guess for now!`);
    }
    return reply("❌ Unknown. Type .games menu");
  }
};
