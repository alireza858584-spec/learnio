// Full collectible gift catalog, grouped by category and franchise.
// Every gift has a detailed hand-drawn SVG illustration and a themed backdrop.
const { artFor, bgFor } = require('./giftArt');
const svg = inner => `<svg viewBox="0 0 120 80" width="104" height="70" role="img" aria-hidden="true" focusable="false">${inner}</svg>`;
const emojiArt = emoji => svg(`<circle cx="60" cy="40" r="34" fill="#ffffff17"/><text x="60" y="55" font-size="44" text-anchor="middle">${emoji}</text>`);

const MOVIES = 'Movies & TV';
const GAMES = 'Video games';
const ANIME = 'Anime & animation';

const oneRingArt = svg(`<defs><radialGradient id="orG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff6a00" stop-opacity=".45"/><stop offset="1" stop-color="#ff6a00" stop-opacity="0"/></radialGradient><linearGradient id="orBand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".5" stop-color="#facc15"/><stop offset="1" stop-color="#a16207"/></linearGradient></defs><circle cx="60" cy="42" r="36" fill="url(#orG)"/><ellipse cx="60" cy="44" rx="28" ry="22" fill="none" stroke="url(#orBand)" stroke-width="10" transform="rotate(-18 60 44)"/><ellipse cx="60" cy="44" rx="28" ry="22" fill="none" stroke="#7c2d12" stroke-width="1.5" transform="rotate(-18 60 44)"/><path d="M36 37 q5 -4 10 0 M48 31 q5 4 10 0 M62 29 q5 -4 10 1 M76 33 q4 4 8 2" stroke="#fffbeb" stroke-width="1.6" fill="none" opacity=".85"/><path d="M42 53 q5 4 10 0 M56 58 q5 -4 10 0 M70 54 q5 4 9 -1" stroke="#fffbeb" stroke-width="1.6" fill="none" opacity=".85"/><path d="M18 14 q10 8 8 20 M102 66 q-10 -8 -8 -20" stroke="#fb923c" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/>`);
const erdtreeArt = svg(`<defs><linearGradient id="etG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef3c7"/><stop offset=".5" stop-color="#f59e0b"/><stop offset="1" stop-color="#78350f"/></linearGradient></defs><circle cx="60" cy="36" r="34" fill="#f59e0b" opacity=".14"/><path d="M60 74 V36" stroke="url(#etG)" stroke-width="7" stroke-linecap="round"/><path d="M60 46 L42 30 M60 42 L78 26 M60 54 L36 44 M60 52 L84 42 M60 34 L48 16 M60 32 L72 14" stroke="url(#etG)" stroke-width="4" stroke-linecap="round" fill="none"/><g fill="#fbbf24" opacity=".9"><circle cx="44" cy="24" r="5"/><circle cx="74" cy="18" r="5"/><circle cx="34" cy="42" r="4"/><circle cx="86" cy="38" r="4"/><circle cx="60" cy="12" r="5"/><circle cx="56" cy="30" r="4"/></g><path d="M44 74 H76" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>`);
const goldenRunesArt = svg(`<defs><radialGradient id="grG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fef08a"/><stop offset="1" stop-color="#b45309"/></radialGradient></defs><circle cx="60" cy="42" r="28" fill="#fbbf24" opacity=".15"/><g fill="url(#grG)" stroke="#fde68a" stroke-width="1.5"><circle cx="42" cy="34" r="9"/><circle cx="68" cy="28" r="7"/><circle cx="78" cy="48" r="10"/><circle cx="52" cy="56" r="8"/><circle cx="32" cy="52" r="5"/></g><g stroke="#78350f" stroke-width="2" fill="none" stroke-linecap="round"><path d="M38 34 h8 M42 30 v8"/><path d="M64 26 l4 4 l4 -4"/><path d="M73 48 h10 M78 43 v10"/><path d="M48 56 l4 -4 l4 4"/></g><g fill="#fef9c3"><path d="M96 16 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z"/><path d="M22 20 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 z"/><path d="M56 8 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 z"/></g>`);

const item = (id, name, category, franchise, emoji, animation, priceXp, description) => {
    const id2 = 'gift-' + id;
    return { id: id2, name, category, franchise, emoji, animation, priceXp, description, art: artFor({ id: id2 }), bg: bgFor(franchise) };
};

const catalog = [
    // 1. Movies and TV
    item('golden-snitch', 'Golden Snitch', MOVIES, 'Harry Potter', '🪙', 'fly', 90, 'A tiny golden ball with silver wings that ends a Quidditch match.'),
    item('hogwarts-letter', 'Hogwarts Acceptance Letter', MOVIES, 'Harry Potter', '✉️', 'float', 110, 'The letter that invites young witches and wizards to Hogwarts.'),
    item('sorting-hat', 'Sorting Hat', MOVIES, 'Harry Potter', '🎩', 'bounce', 130, 'A talking hat that reads your mind and places you in a Hogwarts house.'),
    item('elder-wand', 'Elder Wand', MOVIES, 'Harry Potter', '🪄', 'glow', 180, 'The most powerful wand in the wizarding world, made of elder wood.'),
    item('chocolate-frog', 'Chocolate Frog', MOVIES, 'Harry Potter', '🐸', 'bounce', 70, 'A sweet chocolate frog that hops out of its box before you can eat it.'),

    item('iron-throne', 'Iron Throne', MOVIES, 'Game of Thrones', '👑', 'float', 160, 'A throne forged from a thousand swords for the ruler of the Seven Kingdoms.'),
    item('dragon-egg', 'Dragon Egg', MOVIES, 'Game of Thrones', '🐉', 'pulse', 180, 'A warm egg from the age of dragons.'),
    item('hand-of-the-king-pin', 'Hand of the King Pin', MOVIES, 'Game of Thrones', '📌', 'glow', 100, 'The pin worn by the King’s Hand, the second most powerful person in the realm.'),
    item('direwolf-emblem', 'Direwolf Emblem', MOVIES, 'Game of Thrones', '🐺', 'pulse', 80, 'The sigil of House Stark: a grey direwolf on a white field.'),
    item('kings-crown', "King's Crown", MOVIES, 'Game of Thrones', '👑', 'glow', 150, 'A gold crown set with jewels, worn by the ruler of the Seven Kingdoms.'),

    item('heisenberg-hat', 'Heisenberg Hat', MOVIES, 'Breaking Bad', '🎩', 'float', 90, 'Walter White’s black pork pie hat, the mark of Heisenberg.'),
    item('blue-crystal', 'Blue Crystal', MOVIES, 'Breaking Bad', '💎', 'glow', 120, 'Crystal blue meth, the pure product that built an empire.'),
    item('rv-van', 'RV Van', MOVIES, 'Breaking Bad', '🚐', 'bounce', 130, 'The beat-up recreational vehicle used as a mobile meth lab.'),
    item('los-pollos-hermanos', 'Los Pollos Hermanos', MOVIES, 'Breaking Bad', '🍗', 'bounce', 80, 'Gus Fring’s fast-food chicken chain that hides his drug network.'),
    item('pink-teddy-bear', 'Pink Teddy Bear', MOVIES, 'Breaking Bad', '🧸', 'float', 70, 'The pink teddy bear from the plane crash, a dark omen in the series.'),

    item('orange-couch', 'Orange Couch', MOVIES, 'Friends', '🛋️', 'float', 100, 'The famous orange sofa at Central Perk where the friends always sit.'),
    item('central-perk-coffee', 'Central Perk Coffee', MOVIES, 'Friends', '☕', 'pulse', 70, 'A cup of coffee from the gang’s favorite café.'),
    item('purple-door-frame', 'Purple Door Frame', MOVIES, 'Friends', '🚪', 'float', 90, 'The purple door frame of Monica and Rachel’s apartment.'),
    item('yellow-peephole-frame', 'Yellow Peephole Frame', MOVIES, 'Friends', '🟡', 'glow', 80, 'The yellow frame around the peephole on Monica’s apartment door.'),
    item('hugsy-penguin', 'Hugsy Penguin', MOVIES, 'Friends', '🐧', 'bounce', 70, 'Joey’s stuffed penguin friend, his bedtime companion.'),

    item('eggo-waffles', 'Eggo Waffles', MOVIES, 'Stranger Things', '🧇', 'bounce', 60, 'Eleven’s favorite frozen waffles, eaten with her hands.'),
    item('christmas-lights', 'Christmas Lights', MOVIES, 'Stranger Things', '💡', 'glow', 80, 'The colored lights Joyce uses to talk to Will from the Upside Down.'),
    item('hellfire-club-badge', 'Hellfire Club Badge', MOVIES, 'Stranger Things', '🎲', 'spin', 100, 'The badge of Hawkins High’s Dungeons & Dragons club.'),
    item('demogorgon', 'Demogorgon', MOVIES, 'Stranger Things', '👹', 'shake', 160, 'The flower-faced monster from the Upside Down.'),
    item('walkie-talkie', 'Walkie-Talkie', MOVIES, 'Stranger Things', '📻', 'pulse', 70, 'The handheld radio the kids use to stay in touch.'),

    item('shelby-cap', 'Shelby Cap', MOVIES, 'Peaky Blinders', '🧢', 'float', 80, 'The flat cap worn by the Shelby family and their gang.'),
    item('pocket-watch', 'Pocket Watch', MOVIES, 'Peaky Blinders', '⌚', 'pulse', 100, 'A brass pocket watch for keeping time in Small Heath.'),
    item('razor-blade', 'Razor Blade', MOVIES, 'Peaky Blinders', '🔪', 'glow', 90, 'A razor blade sewn into the peak of a cap, the gang’s signature weapon.'),
    item('shelby-company-emblem', 'Shelby Company Emblem', MOVIES, 'Peaky Blinders', '⚜️', 'float', 120, 'The crest of the Shelby Company Limited.'),
    item('whiskey-glass', 'Whiskey Glass', MOVIES, 'Peaky Blinders', '🥃', 'pulse', 70, 'A glass of whiskey for business talks with the Peaky Blinders.'),

    item('one-ring', 'One Ring', MOVIES, 'The Lord of the Rings', '💍', 'spin', 200, 'One ring to rule the gift collection.', oneRingArt),
    item('sting-sword', 'Sting Sword', MOVIES, 'The Lord of the Rings', '⚔️', 'glow', 130, 'Bilbo and Frodo’s elven short sword that glows blue near orcs.'),
    item('evenstar-pendant', 'Evenstar Pendant', MOVIES, 'The Lord of the Rings', '📿', 'glow', 120, 'Arwen’s silver pendant, a symbol of her love for Aragorn.'),
    item('palantir', 'Palantír', MOVIES, 'The Lord of the Rings', '🔮', 'glow', 150, 'A seeing-stone that shows distant places, but can corrupt the viewer.'),
    item('crown-of-gondor', 'Crown of Gondor', MOVIES, 'The Lord of the Rings', '👑', 'glow', 160, 'The winged crown worn by the King of Gondor.'),

    item('infinity-gauntlet', 'Infinity Gauntlet', MOVIES, 'Marvel / Avengers', '🧤', 'glow', 250, 'Thanos’s golden gauntlet that holds all six Infinity Stones.'),
    item('captain-america-shield', 'Captain America Shield', MOVIES, 'Marvel / Avengers', '🛡️', 'glow', 150, 'The round vibranium shield with red, white and blue rings.'),
    item('mjolnir', 'Mjölnir', MOVIES, 'Marvel / Avengers', '🔨', 'glow', 170, 'Thor’s hammer, a magical weapon only the worthy can lift.'),
    item('arc-reactor', 'Arc Reactor', MOVIES, 'Marvel / Avengers', '⚛️', 'pulse', 140, 'The glowing device in Tony Stark’s chest that powers his armor.'),
    item('black-panther-necklace', 'Black Panther Necklace', MOVIES, 'Marvel / Avengers', '📿', 'pulse', 130, 'A vibranium claw necklace worn by the King of Wakanda.'),

    item('batarang', 'Batarang', MOVIES, 'Batman / DC', '🦇', 'fly', 100, 'The bat-shaped throwing weapon used by Batman.'),
    item('bat-signal', 'Bat Signal', MOVIES, 'Batman / DC', '🔆', 'glow', 110, 'The spotlight that projects the Bat symbol onto the Gotham sky.'),
    item('joker-card', 'Joker Card', MOVIES, 'Batman / DC', '🃏', 'spin', 90, 'The Joker’s playing card, a calling card left at crime scenes.'),
    item('wonder-woman-lasso', 'Wonder Woman Lasso', MOVIES, 'Batman / DC', '🪢', 'spin', 120, 'The Lasso of Truth, a glowing rope that forces anyone to tell the truth.'),
    item('kryptonite-crystal', 'Kryptonite Crystal', MOVIES, 'Batman / DC', '💎', 'glow', 150, 'A glowing green crystal that weakens Superman.'),

    item('guard-mask', 'Guard Mask', MOVIES, 'Squid Game', '🎭', 'pulse', 100, 'The black mask marked with a white circle, triangle or square.'),
    item('red-tracksuit', 'Red Tracksuit', MOVIES, 'Squid Game', '🥋', 'float', 70, 'The red hooded tracksuit worn by the masked guards.'),
    item('dalgona-candy', 'Dalgona Candy', MOVIES, 'Squid Game', '🍪', 'bounce', 80, 'A honeycomb candy stamped with a shape that must be cut out without breaking.'),
    item('pink-soldier-badge', 'Pink Soldier Badge', MOVIES, 'Squid Game', '🎖️', 'glow', 90, 'The badge on the guards’ uniforms, marked with a geometric symbol.'),
    item('piggy-bank', 'Piggy Bank', MOVIES, 'Squid Game', '🐷', 'shake', 110, 'The giant piggy bank that holds the winners’ prize money.'),

    item('lightsaber', 'Lightsaber', MOVIES, 'Star Wars', '⚔️', 'glow', 160, 'A glowing blade for defenders of the galaxy.'),
    item('darth-vader-mask', 'Darth Vader Mask', MOVIES, 'Star Wars', '🪖', 'pulse', 180, 'The black helmet and mask that keep Darth Vader alive.'),
    item('death-star', 'Death Star', MOVIES, 'Star Wars', '🛰️', 'glow', 220, 'The moon-sized space station with a superlaser that destroys planets.'),
    item('millennium-falcon', 'Millennium Falcon', MOVIES, 'Star Wars', '🚀', 'fly', 200, 'The fastest ship in the fleet. Never tell her the odds.'),
    item('grogu', 'Baby Yoda (Grogu)', MOVIES, 'Star Wars', '👽', 'bounce', 220, 'A small friend with a big connection to the Force.'),

    item('thing', 'Thing', MOVIES, 'Wednesday', '🖐️', 'shake', 100, 'A disembodied hand that helps Wednesday at Nevermore.'),
    item('wednesday-umbrella', "Wednesday's Umbrella", MOVIES, 'Wednesday', '☂️', 'float', 90, 'The black umbrella Wednesday carries, full of hidden tricks.'),
    item('black-raven', 'Black Raven', MOVIES, 'Wednesday', '🐦', 'fly', 110, 'A black raven that watches over Wednesday.'),
    item('nevermore-badge', 'Nevermore Academy Badge', MOVIES, 'Wednesday', '🎓', 'spin', 100, 'The crest of Nevermore Academy, the school for outcasts.'),
    item('wednesday-cello', "Wednesday's Cello", MOVIES, 'Wednesday', '🎻', 'float', 120, 'The cello Wednesday plays with intense focus.'),

    item('best-boss-mug', "World's Best Boss Mug", MOVIES, 'The Office', '☕', 'pulse', 70, 'The mug Michael Scott gave himself as a birthday gift.'),
    item('dundie-award', 'Dundie Award', MOVIES, 'The Office', '🏆', 'glow', 100, 'The Dundies, Dunder Mifflin’s awards hosted by Michael Scott.'),
    item('schrute-beet', 'Schrute Farms Beet', MOVIES, 'The Office', '🌱', 'float', 60, 'A beet from Dwight Schrute’s family farm.'),
    item('dunder-mifflin-logo', 'Dunder Mifflin Logo', MOVIES, 'The Office', '📄', 'spin', 80, 'The paper company logo of Dunder Mifflin, Scranton branch.'),
    item('kevins-chili-pot', "Kevin's Chili Pot", MOVIES, 'The Office', '🍲', 'shake', 90, 'Kevin’s giant pot of chili brought to the office picnic.'),

    item('homer-donut', 'Homer Donut', MOVIES, 'The Simpsons', '🍩', 'bounce', 60, 'A pink frosted donut with sprinkles, Homer’s favorite food.'),
    item('duff-beer-can', 'Duff Beer Can', MOVIES, 'The Simpsons', '🍺', 'pulse', 80, 'Springfield’s favorite beer, often in Homer’s hand.'),
    item('barts-skateboard', "Bart's Skateboard", MOVIES, 'The Simpsons', '🛹', 'fly', 90, 'Bart’s skateboard, used for tricks and trouble.'),
    item('maggies-pacifier', "Maggie's Pacifier", MOVIES, 'The Simpsons', '🍼', 'bounce', 70, 'Maggie Simpson’s pacifier.'),
    item('burns-money-bag', "Mr. Burns' Money Bag", MOVIES, 'The Simpsons', '💰', 'glow', 130, 'A bag of money from Mr. Burns, the richest man in Springfield.'),

    item('portal-gun', 'Portal Gun', MOVIES, 'Rick and Morty', '🌀', 'spin', 200, 'Rick’s gun that opens green portals to other dimensions.'),
    item('pickle-rick', 'Pickle Rick', MOVIES, 'Rick and Morty', '🥒', 'bounce', 140, 'Rick turned himself into a pickle to avoid therapy.'),
    item('meeseeks-box', 'Meeseeks Box', MOVIES, 'Rick and Morty', '📦', 'shake', 120, 'A box that summons blue Mr. Meeseeks to complete a task.'),
    item('mortys-portal', "Morty's Portal", MOVIES, 'Rick and Morty', '🟢', 'spin', 100, 'A swirling green portal that pulls Morty into an adventure.'),
    item('butter-robot', 'Butter Robot', MOVIES, 'Rick and Morty', '🧈', 'pulse', 80, 'A tiny robot obsessed with its purpose: passing the butter.'),

    // 2. Video games
    item('diamond-sword', 'Diamond Sword', GAMES, 'Minecraft', '⚔️', 'glow', 140, 'A sword crafted from diamonds, one of the strongest weapons in the game.'),
    item('creeper-head', 'Creeper Head', GAMES, 'Minecraft', '🟩', 'pulse', 90, 'The green face of a Creeper, a silent exploding mob.'),
    item('ender-pearl', 'Ender Pearl', GAMES, 'Minecraft', '🔮', 'spin', 100, 'A dark green pearl that teleports you to where it lands.'),
    item('golden-apple', 'Golden Apple', GAMES, 'Minecraft', '🍎', 'glow', 120, 'A golden apple that heals you and grants absorption.'),
    item('diamond-pickaxe', 'Diamond Pickaxe', GAMES, 'Minecraft', '⛏️', 'pulse', 130, 'A durable pickaxe that mines obsidian and other hard blocks fast.'),

    item('leviathan-axe', 'Leviathan Axe', GAMES, 'God of War', '🪓', 'glow', 160, 'Kratos’s frost axe, bound to return to his hand when thrown.'),
    item('blades-of-chaos', 'Blades of Chaos', GAMES, 'God of War', '🗡️', 'glow', 180, 'The chained fire blades Kratos carries from his past.'),
    item('spartan-rage', 'Spartan Rage', GAMES, 'God of War', '💢', 'pulse', 140, 'Kratos’s rage mode that boosts his attacks.'),
    item('atreus-bow', 'Atreus Bow', GAMES, 'God of War', '🏹', 'fly', 110, 'The bow Atreus uses to fight alongside his father.'),
    item('draupnir-spear', 'Draupnir Spear', GAMES, 'God of War', '🔱', 'glow', 150, 'A spear forged from Draupnir’s ring that can be duplicated.'),

    item('triforce', 'Triforce', GAMES, 'The Legend of Zelda', '🔺', 'glow', 200, 'The sacred golden triangle with one triangle missing, a symbol of the gods.'),
    item('master-sword', 'Master Sword', GAMES, 'The Legend of Zelda', '⚔️', 'glow', 180, 'The legendary blade that seals the darkness.'),
    item('hylian-shield', 'Hylian Shield', GAMES, 'The Legend of Zelda', '🛡️', 'glow', 130, 'The shield of the Hylian royal family, strong against most attacks.'),
    item('green-rupee', 'Green Rupee', GAMES, 'The Legend of Zelda', '💎', 'pulse', 60, 'A green gem used as currency in Hyrule.'),
    item('ocarina', 'Ocarina of Time', GAMES, 'The Legend of Zelda', '🎵', 'float', 140, 'The blue ocarina that lets Link travel through time.'),

    item('grove-street-emblem', 'Grove Street Emblem', GAMES, 'Grand Theft Auto', '🟢', 'spin', 90, 'The green emblem of Grove Street Families.'),
    item('vice-city-neon', 'Vice City Neon', GAMES, 'Grand Theft Auto', '🌴', 'glow', 120, 'Neon palm trees and pink sunsets from 1980s Vice City.'),
    item('wanted-stars', 'Wanted Stars', GAMES, 'Grand Theft Auto', '⭐', 'pulse', 130, 'The stars that appear when the police are after you.'),
    item('money-stack', 'Money Stack', GAMES, 'Grand Theft Auto', '💵', 'float', 100, 'A stack of cash for jobs, cars and businesses in Los Santos.'),
    item('los-santos-sign', 'Los Santos Sign', GAMES, 'Grand Theft Auto', '🏙️', 'glow', 110, 'The city sign of Los Santos, the main setting of GTA V.'),

    item('samurai-emblem', 'Samurai Emblem', GAMES, 'Cyberpunk 2077', '⚡', 'glow', 150, 'The logo of Samurai, Johnny Silverhand’s rock band.'),
    item('johnnys-dog-tags', "Johnny's Dog Tags", GAMES, 'Cyberpunk 2077', '📛', 'glow', 110, 'Metal dog tags that belonged to Johnny Silverhand.'),
    item('night-city-jacket', 'Night City Jacket', GAMES, 'Cyberpunk 2077', '🧥', 'float', 130, 'A jacket with a glowing collar, classic Night City style.'),
    item('relic-chip', 'Relic Chip', GAMES, 'Cyberpunk 2077', '💾', 'pulse', 140, 'The experimental biochip that holds Johnny Silverhand’s engram.'),
    item('braindance-headset', 'Braindance Headset', GAMES, 'Cyberpunk 2077', '🎧', 'pulse', 120, 'A headset that lets you experience memories through braindance.'),

    item('elden-ring', 'Erdtree', GAMES, 'Elden Ring', '🌳', 'glow', 250, 'The glowing gold tree that stands over the Lands Between.', erdtreeArt),
    item('flask-crimson-tears', 'Flask of Crimson Tears', GAMES, 'Elden Ring', '🧪', 'pulse', 80, 'A flask that restores your health.'),
    item('rune-arc', 'Rune Arc', GAMES, 'Elden Ring', '💫', 'glow', 130, 'An item that boosts all stats after using a Rune Arc.'),
    item('dark-moon-greatsword', 'Dark Moon Greatsword', GAMES, 'Elden Ring', '🗡️', 'glow', 190, 'The moonlit greatsword gifted by Ranni the Witch.'),
    item('site-of-grace', 'Site of Grace', GAMES, 'Elden Ring', '✨', 'glow', 150, 'A golden glowing point that restores HP and saves progress.'),

    item('super-mushroom', 'Super Mushroom', GAMES, 'Super Mario', '🍄', 'bounce', 70, 'A red mushroom that makes Mario grow bigger.'),
    item('fire-flower', 'Fire Flower', GAMES, 'Super Mario', '🔥', 'pulse', 90, 'A flower that gives Mario fireballs.'),
    item('super-star', 'Super Star', GAMES, 'Super Mario', '⭐', 'spin', 110, 'A star that makes Mario invincible for a short time.'),
    item('mario-cap', 'Mario Cap', GAMES, 'Super Mario', '🧢', 'bounce', 80, 'Mario’s red cap with the letter M.'),
    item('green-pipe', 'Green Pipe', GAMES, 'Super Mario', '🟩', 'pulse', 100, 'The green pipe that warps Mario between levels.'),

    item('red-crewmate', 'Red Crewmate', GAMES, 'Among Us', '🔴', 'bounce', 70, 'The red crewmate from the spaceship.'),
    item('emergency-button', 'Emergency Button', GAMES, 'Among Us', '🚨', 'pulse', 90, 'The button you press to call a meeting and report a body.'),
    item('mini-crewmate', 'Mini Crewmate', GAMES, 'Among Us', '🐣', 'bounce', 60, 'A small crewmate pet that follows you.'),
    item('impostor-mask', 'Impostor Mask', GAMES, 'Among Us', '🎭', 'shake', 100, 'The mask of the Impostor who pretends to be a crewmate.'),
    item('crewmate-backpack', 'Crewmate Backpack', GAMES, 'Among Us', '🎒', 'float', 80, 'The backpack crewmates wear on their backs.'),

    item('poke-ball', 'Poké Ball', GAMES, 'Pokémon', '🔴', 'spin', 80, 'The red and white ball used to catch and store Pokémon.'),
    item('pikachu', 'Pikachu', GAMES, 'Pokémon', '⚡', 'bounce', 130, 'The yellow Electric-type mouse with lightning cheeks.'),
    item('master-ball', 'Master Ball', GAMES, 'Pokémon', '🟪', 'glow', 220, 'The rare purple and white ball that never fails to catch a Pokémon.'),
    item('thunder-stone', 'Thunder Stone', GAMES, 'Pokémon', '🪨', 'pulse', 90, 'A stone that turns certain Pokémon into electric evolutions.'),
    item('rare-candy', 'Rare Candy', GAMES, 'Pokémon', '🍬', 'bounce', 110, 'A candy that raises a Pokémon’s level by one.'),

    item('golden-rings', 'Golden Rings', GAMES, 'Sonic the Hedgehog', '🪙', 'spin', 70, 'The golden rings Sonic collects; they protect him from losing a life.'),
    item('chaos-emerald', 'Chaos Emerald', GAMES, 'Sonic the Hedgehog', '💎', 'glow', 180, 'One of the seven Chaos Emeralds that power Sonic’s Super form.'),
    item('sonic-shoes', 'Sonic Shoes', GAMES, 'Sonic the Hedgehog', '👟', 'fly', 100, 'The red running shoes that give Sonic his speed.'),
    item('tails-twin-tails', "Tails' Twin Tails", GAMES, 'Sonic the Hedgehog', '🦊', 'spin', 90, 'Tails’s two fluffy tails that let him fly.'),
    item('super-sonic', 'Super Sonic', GAMES, 'Sonic the Hedgehog', '🌟', 'glow', 220, 'Sonic’s golden powered-up form after collecting all Chaos Emeralds.'),

    // 3. Anime and animation
    item('straw-hat', 'Straw Hat', ANIME, 'One Piece', '👒', 'float', 130, 'Luffy’s straw hat, his most precious treasure from Shanks.'),
    item('devil-fruit', 'Devil Fruit', ANIME, 'One Piece', '🍈', 'pulse', 150, 'A mysterious fruit that grants a power but makes the eater unable to swim.'),
    item('straw-hat-flag', 'Straw Hat Pirates Flag', ANIME, 'One Piece', '🏴', 'fly', 100, 'The Jolly Roger of the Straw Hat Pirates with a skull in a straw hat.'),
    item('wanted-poster', 'Wanted Poster', ANIME, 'One Piece', '📜', 'float', 90, 'A “Wanted” poster showing a pirate’s face and bounty.'),
    item('going-merry', 'Going Merry', ANIME, 'One Piece', '⛵', 'float', 160, 'The first ship of the Straw Hat Pirates.'),

    item('konoha-headband', 'Konoha Headband', ANIME, 'Naruto', '🏷️', 'spin', 80, 'The forehead protector with the Hidden Leaf Village symbol.'),
    item('kunai', 'Kunai', ANIME, 'Naruto', '🗡️', 'spin', 70, 'A small throwing knife used by ninja.'),
    item('ichiraku-ramen', 'Ichiraku Ramen', ANIME, 'Naruto', '🍜', 'bounce', 80, 'A bowl of ramen from Naruto’s favorite shop, Ichiraku.'),
    item('sharingan', 'Sharingan', ANIME, 'Naruto', '👁️', 'glow', 160, 'The red eye of the Uchiha clan that copies techniques.'),
    item('nine-tails-chakra', 'Nine Tails Chakra', ANIME, 'Naruto', '🦊', 'glow', 200, 'The orange chakra of the Nine-Tailed Fox sealed inside Naruto.'),

    item('four-star-dragon-ball', 'Four-Star Dragon Ball', ANIME, 'Dragon Ball', '🟠', 'spin', 110, 'One of the seven Dragon Balls, with four red stars; Goku’s keepsake.'),
    item('scouter', 'Scouter', ANIME, 'Dragon Ball', '🥽', 'glow', 90, 'A device worn over the eye that measures power levels.'),
    item('senzu-bean', 'Senzu Bean', ANIME, 'Dragon Ball', '🌱', 'bounce', 100, 'A magic bean that fully restores health and strength.'),
    item('capsule-corp-capsule', 'Capsule Corp Capsule', ANIME, 'Dragon Ball', '💊', 'pulse', 120, 'A small capsule that turns into a vehicle or house when thrown.'),
    item('power-pole', 'Power Pole', ANIME, 'Dragon Ball', '🪄', 'spin', 130, 'Goku’s staff that extends as long as he needs.'),

    item('death-note', 'Death Note', ANIME, 'Death Note', '📓', 'float', 170, 'A black notebook that kills anyone whose name is written inside.'),
    item('ryuks-apple', "Ryuk's Apple", ANIME, 'Death Note', '🍎', 'bounce', 70, 'A red apple, Ryuk’s favorite snack.'),
    item('l-detective-emblem', 'L Detective Emblem', ANIME, 'Death Note', '🕵️', 'pulse', 100, 'The letter L that marks the world’s greatest detective.'),
    item('shinigami-eyes', 'Shinigami Eyes', ANIME, 'Death Note', '👁️', 'glow', 180, 'The eyes that let you see a person’s name and lifespan.'),
    item('lights-pen', "Light's Pen", ANIME, 'Death Note', '🖊️', 'spin', 80, 'The pen Light Yagami uses to write names in the Death Note.'),

    item('wings-of-freedom', 'Wings of Freedom', ANIME, 'Attack on Titan', '🕊️', 'fly', 110, 'The emblem of the Survey Corps, a pair of wings.'),
    item('3d-maneuver-gear', '3D Maneuver Gear', ANIME, 'Attack on Titan', '⚙️', 'spin', 150, 'The gear soldiers use to swing through the air and fight Titans.'),
    item('scout-regiment-cloak', 'Scout Regiment Cloak', ANIME, 'Attack on Titan', '🧥', 'float', 100, 'The green cloak with the Wings of Freedom emblem.'),
    item('titan-serum', 'Titan Serum', ANIME, 'Attack on Titan', '💉', 'glow', 170, 'A serum that turns a person into a Titan.'),
    item('basement-key', 'Basement Key', ANIME, 'Attack on Titan', '🔑', 'glow', 130, 'The key to Eren’s family basement, hiding the truth of the world.'),

    item('nichirin-sword', 'Nichirin Sword', ANIME, 'Demon Slayer', '⚔️', 'glow', 150, 'A sword made from special ore that changes color with its user.'),
    item('hanafuda-earrings', 'Hanafuda Earrings', ANIME, 'Demon Slayer', '🎴', 'float', 130, 'The earrings with a rising sun design worn by Tanjiro and his father.'),
    item('nezukos-bamboo', "Nezuko's Bamboo", ANIME, 'Demon Slayer', '🎋', 'pulse', 80, 'The bamboo muzzle Nezuko wears to stop her biting.'),
    item('wisteria-flower', 'Wisteria Flower', ANIME, 'Demon Slayer', '🌸', 'glow', 100, 'Purple wisteria flowers that repel demons.'),
    item('demon-slayer-badge', 'Demon Slayer Corps Badge', ANIME, 'Demon Slayer', '🎖️', 'spin', 110, 'The badge that marks a member of the Demon Slayer Corps.'),

    item('sukunas-finger', "Sukuna's Finger", ANIME, 'Jujutsu Kaisen', '🦴', 'shake', 180, 'A cursed finger of Sukuna, a special-grade cursed object.'),
    item('gojo-blindfold', 'Gojo Blindfold', ANIME, 'Jujutsu Kaisen', '🕶️', 'pulse', 170, 'The blindfold that limits Gojo’s Six Eyes.'),
    item('cursed-energy-orb', 'Cursed Energy Orb', ANIME, 'Jujutsu Kaisen', '🔮', 'glow', 140, 'A ball of cursed energy from negative human emotions.'),
    item('divine-dogs', "Megumi's Divine Dogs", ANIME, 'Jujutsu Kaisen', '🐺', 'fly', 120, 'The twin shikigami dogs summoned by Megumi Fushiguro.'),
    item('tokyo-jujutsu-badge', 'Tokyo Jujutsu High Badge', ANIME, 'Jujutsu Kaisen', '🎓', 'float', 100, 'The emblem of Tokyo Jujutsu High.'),

    item('all-might-symbol', 'All Might Symbol', ANIME, 'My Hero Academia', '💪', 'pulse', 130, 'The symbol of All Might, the Symbol of Peace.'),
    item('dekus-gloves', "Deku's Gloves", ANIME, 'My Hero Academia', '🧤', 'bounce', 90, 'The gloves Izuku Midoriya wears to protect his hands.'),
    item('bakugo-gauntlet', 'Bakugo Grenade Gauntlet', ANIME, 'My Hero Academia', '💥', 'shake', 140, 'Katsuki Bakugo’s grenade-shaped gauntlets that store sweat.'),
    item('one-for-all-energy', 'One For All Energy', ANIME, 'My Hero Academia', '⚡', 'glow', 200, 'The inherited power passed from hero to hero, stockpiling strength.'),
    item('ua-high-badge', 'U.A. High Badge', ANIME, 'My Hero Academia', '🎓', 'spin', 100, 'The crest of U.A. High School for future heroes.'),

    item('aang-glider', "Aang's Air Glider", ANIME, 'Avatar: The Last Airbender', '🪂', 'fly', 130, 'A glider Aang uses to fly with airbending.'),
    item('appa-plush', 'Appa Plush', ANIME, 'Avatar: The Last Airbender', '🦬', 'bounce', 120, 'A soft plush of Appa, Aang’s flying bison.'),
    item('blue-spirit-mask', 'Blue Spirit Mask', ANIME, 'Avatar: The Last Airbender', '🎭', 'glow', 140, 'The blue mask Aang wears as the Blue Spirit.'),
    item('water-tribe-necklace', 'Water Tribe Necklace', ANIME, 'Avatar: The Last Airbender', '📿', 'pulse', 90, 'A betrothal necklace carved by the Water Tribe.'),
    item('four-nations-emblem', 'Four Nations Emblem', ANIME, 'Avatar: The Last Airbender', '🌍', 'spin', 150, 'A symbol of the four nations: Air, Water, Earth and Fire.'),

    item('krabby-patty', 'Krabby Patty', ANIME, 'SpongeBob SquarePants', '🍔', 'bounce', 100, 'The secret recipe burger from the Krusty Krab.'),
    item('patricks-rock', "Patrick's Rock", ANIME, 'SpongeBob SquarePants', '🪨', 'float', 60, 'The rock under which Patrick Star lives.'),
    item('squidwards-clarinet', "Squidward's Clarinet", ANIME, 'SpongeBob SquarePants', '🎵', 'float', 80, 'The clarinet Squidward plays, often badly.'),
    item('gary-snail', 'Gary the Snail', ANIME, 'SpongeBob SquarePants', '🐌', 'pulse', 70, 'SpongeBob’s pet snail, Gary.'),
    item('spongebob-pineapple', "SpongeBob's Pineapple", ANIME, 'SpongeBob SquarePants', '🍍', 'bounce', 110, 'SpongeBob’s pineapple house on Conch Street.'),

    item('shrek-ears', 'Shrek Ears', ANIME, 'Shrek', '👂', 'pulse', 70, 'The trumpet-shaped ears of the ogre Shrek.'),
    item('puss-boots-hat', 'Puss in Boots Hat', ANIME, 'Shrek', '🎩', 'spin', 110, 'The feathered hat of Puss in Boots.'),
    item('donkey-figure', 'Donkey Figure', ANIME, 'Shrek', '🐴', 'bounce', 80, 'A small figure of Donkey, Shrek’s loyal friend.'),
    item('magic-mirror', 'Magic Mirror', ANIME, 'Shrek', '🪞', 'glow', 120, 'The talking mirror that tells Lord Farquaad about the fairest princess.'),
    item('onion', 'Onion', ANIME, 'Shrek', '🧅', 'float', 60, 'An onion, which Shrek says has layers.'),

    item('autobot-badge', 'Autobot Badge', ANIME, 'Transformers', '🔷', 'spin', 110, 'The red and silver face emblem of the Autobots.'),
    item('decepticon-badge', 'Decepticon Badge', ANIME, 'Transformers', '🔶', 'glow', 120, 'The purple face emblem of the Decepticons.'),
    item('optimus-helmet', 'Optimus Prime Helmet', ANIME, 'Transformers', '🤖', 'pulse', 160, 'The blue helmet of Optimus Prime, leader of the Autobots.'),
    item('allspark-cube', 'AllSpark Cube', ANIME, 'Transformers', '🧊', 'glow', 220, 'The cube that gives life to Transformers.'),
    item('bumblebee-emblem', 'Bumblebee Emblem', ANIME, 'Transformers', '🐝', 'fly', 130, 'The yellow and black emblem of Bumblebee.'),

    // Legacy bonus gifts kept for existing collections.
    item('night-king-crown', 'Night King Crown', MOVIES, 'Game of Thrones', '❄️', 'glow', 150, 'Ice that never melts, even in summer.'),
    item('golden-runes', 'Golden Runes', GAMES, 'Elden Ring', '✨', 'float', 90, 'Shining runes to power up your journey.', goldenRunesArt),
    item('mimic-chest', 'Mimic Chest', GAMES, 'Elden Ring', '🧰', 'shake', 110, 'A treasure chest with teeth. Open with care.')
];

module.exports = { catalog, categories: [MOVIES, GAMES, ANIME] };
