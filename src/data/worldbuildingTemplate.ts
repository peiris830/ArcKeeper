import {
  createId,
  type CodexCategory,
  type CodexEntry,
  type FactionReputation,
  type Story,
} from '../types/story';

export interface WorldbuildingPillar {
  id: string;
  title: string;
  category: CodexCategory;
  recommendedPinned: boolean;
  shortDesc: string;
  promptRequirement: string;
  scaffoldTitle: string;
  scaffoldSummary: string;
  scaffoldKeywords: string[];
}

export const ALL_CODEX_CATEGORIES: CodexCategory[] = [
  'Rule',
  'Economy',
  'Location',
  'Politics',
  'Culture',
  'History',
  'Bestiary',
  'Artifact',
  'Technique',
  'Clue',
  'Lore',
];

export const WORLDBUILDING_PILLARS: WorldbuildingPillar[] = [
  {
    id: 'power-laws',
    title: 'Core Power System & World Laws',
    category: 'Rule',
    recommendedPinned: true,
    shortDesc: 'Tiers, resource costs, hard limits, and why the protagonist’s path breaks the norm.',
    promptRequirement:
      'Core Power System / World Laws (`[Rule]`, Pinned): Define exact power ranks/tiers, energy costs, casting/combat drawbacks, social regulations, and precisely what makes the protagonist’s Authority/ability irregular or game-changing.',
    scaffoldTitle: 'Core Power System & World Laws',
    scaffoldSummary:
      'Tiers/Ranks: [Tier I–IX or F–S]. Energy & Costs: [Mana/Qi/Aura rules]. Hard Limits & Taboos: [What cannot normally be done]. Protagonist Exception: [Why your Authority breaks normal rules].',
    scaffoldKeywords: ['power', 'tiers', 'magic', 'authority', 'laws', 'rules'],
  },
  {
    id: 'economy-currency',
    title: 'Economy, Currency, Price Anchors & Loot Tiers',
    category: 'Economy',
    recommendedPinned: true,
    shortDesc: 'Denominations, exact exchange rates, everyday prices, and loot/appraisal rarities.',
    promptRequirement:
      'Economy, Currency & Loot (`[Economy]`, Pinned): Define exact world denominations and conversion rates (e.g., 100 Copper = 1 Silver = 1/100 Gold, or dual mortal + System currencies), concrete everyday price anchors (street meal, inn night, healing potion, starter weapon, rare relic, noble bounty), major trade hubs/black markets, and loot rarity & appraisal tiers (Common → Uncommon → Rare → Epic → Mythic / Sovereign).',
    scaffoldTitle: 'Economy, Currency & Loot Appraisal',
    scaffoldSummary:
      'Denominations & Exchange Rates: [e.g., 100 Copper = 1 Silver; 100 Silver = 1 Gold; 10 Gold = 1 Platinum]. Everyday Price Anchors: Street meal [5 Copper], Inn night [1 Silver], Standard blade [15 Silver], High potion [5 Gold], Noble bounty [50+ Gold]. Loot & Appraisal Tiers: Common (White) → Uncommon (Green) → Rare (Blue) → Epic (Violet) → Mythic/Sovereign (Gold).',
    scaffoldKeywords: ['economy', 'currency', 'coin', 'gold', 'price', 'shop', 'market', 'loot', 'appraisal'],
  },
  {
    id: 'locations-sensory',
    title: '3–4 Key Locations (Sensory & Lived-In)',
    category: 'Location',
    recommendedPinned: true,
    shortDesc: 'Starting scene + nearby hub/guild/academy + local market/tavern + first frontier/dungeon.',
    promptRequirement:
      '3–4 Key Locations (`[Location]`, Starting Hub Pinned): Create 3–4 separate `[Location]` Codex cards covering (1) the exact starting scene, (2) the nearest major city/academy/guild hub, (3) a memorable market, café, or tavern where rumors flow, and (4) the first starter dungeon, ruin, borderland, or anomaly zone—each rich with concrete sensory details (lighting, architecture, scents, ambient sounds, notable landmarks, and local hazards).',
    scaffoldTitle: 'Key Hub — Sensory Landmark & District',
    scaffoldSummary:
      'Visuals & Architecture: [Skyline, materials, lighting]. Sounds & Scents: [Market bells, street spices, ozone/sea breeze]. Key Spots: [Guild Hall, Tavern, Blacksmith, Black Market]. Local Risks & Opportunities: [Who watches outsiders here].',
    scaffoldKeywords: ['location', 'hub', 'city', 'market', 'tavern', 'dungeon', 'district'],
  },
  {
    id: 'politics-powers',
    title: 'Political Landscape, Borders & Laws',
    category: 'Politics',
    recommendedPinned: true,
    shortDesc: 'Ruling crowns/councils, cold wars, noble/guild rivalries, and who polices power users.',
    promptRequirement:
      'Political Landscape & Laws (`[Politics]`, Pinned): Detail ruling thrones/councils/corporations, current cold wars or border tensions, legal rights of adventurers/outsiders, taxation or guild registration laws, and the enforcement bodies hunting rogue powers.',
    scaffoldTitle: 'Political Landscape & Enforcement Laws',
    scaffoldSummary:
      'Ruling Powers: [Empires, Councils, Syndicates]. Active Cold War / Tension: [Contested regions or succession crisis]. Laws & Taboos: [Registration rules, forbidden magic, bounty jurisdiction].',
    scaffoldKeywords: ['politics', 'kingdom', 'empire', 'council', 'law', 'noble', 'border', 'war'],
  },
  {
    id: 'culture-daily',
    title: 'Culture, Cuisine, Calendar & Daily Life',
    category: 'Culture',
    recommendedPinned: false,
    shortDesc: 'Greetings, festivals, signature foods/drinks, etiquette, transit, and calendar/moons.',
    promptRequirement:
      'Culture, Calendar & Everyday Life (`[Culture]`): Paint how ordinary people live—signature street foods and drinks, social greetings and taboos, fashion markers of rank, major seasonal festivals, transit/communication tech (airships, carriages, crystal comms), and calendar/moons.',
    scaffoldTitle: 'Everyday Culture, Cuisine & Calendar',
    scaffoldSummary:
      'Food & Drink: [Signature local dishes & tavern drinks]. Etiquette & Fashion: [Greetings, rank insignia, social taboos]. Festivals & Calendar: [Moons, seasons, upcoming celebration]. Transit & Comms: [How messages and travelers move].',
    scaffoldKeywords: ['culture', 'food', 'festival', 'calendar', 'etiquette', 'transit', 'fashion'],
  },
  {
    id: 'history-myth',
    title: 'History, Creation Myth & Cataclysms',
    category: 'History',
    recommendedPinned: false,
    shortDesc: 'Ancient golden age, shattered era, legends whispered today, and ties to Episode 1.',
    promptRequirement:
      'History & Turning-Point Eras (`[History]`): Summarize the world’s founding myth, the major past cataclysm or war that shaped modern borders, famous legendary heroes/villains still quoted today, and one historical blank spot tied to the protagonist.',
    scaffoldTitle: 'History, Ancient Era & Lost Cataclysm',
    scaffoldSummary:
      'Founding Myth: [How the realm began]. The Turning-Point Cataclysm: [What fell or changed 100–1,000 years ago]. Echoes Today: [Ruins, bloodlines, or prophecies still affecting Episode 1].',
    scaffoldKeywords: ['history', 'ancient', 'myth', 'cataclysm', 'prophecy', 'era', 'ruins'],
  },
  {
    id: 'bestiary-threats',
    title: 'Bestiary, Threat Ranks & Hazard Zones',
    category: 'Bestiary',
    recommendedPinned: false,
    shortDesc: 'Monster/anomaly rank ladder (F→S), weaknesses, habitats, and valuable drops.',
    promptRequirement:
      'Threats, Bestiary & Hazard Tiers (`[Bestiary]`): Establish a concrete threat ladder (e.g., Rank F to Rank S / Calamity-Class), 3–4 iconic creatures or anomalies native to the starting region, their telltale warning signs, weaknesses, and harvestable materials/bounty values.',
    scaffoldTitle: 'Regional Bestiary & Threat Rank Ladder',
    scaffoldSummary:
      'Threat Ladder: [Rank F–D (nuisance/pack), Rank C–B (elite/veteran party), Rank A–S (city-level calamity)]. Iconic Local Threats: [3–4 species/anomalies, warning signs, elemental weaknesses, harvestable cores/loot].',
    scaffoldKeywords: ['bestiary', 'monster', 'beast', 'anomaly', 'threat', 'rank', 'boss', 'drops'],
  },
  {
    id: 'artifacts-crafting',
    title: 'Relics, Artifacts & Upgrade/Crafting Rules',
    category: 'Artifact',
    recommendedPinned: false,
    shortDesc: 'Signature relics, cursed items, blacksmith/alchemy crafting, and enchantment rules.',
    promptRequirement:
      'Relics, Artifacts & Crafting (`[Artifact]`): Describe famous legendary artifacts, everyday magic gear, crafting/enchanting materials (monster cores, astral ore, spirit chips), appraisal shops, and risks of cursed or over-tuned equipment.',
    scaffoldTitle: 'Artifacts, Relics & Crafting Economy',
    scaffoldSummary:
      'Legendary Relics: [1–2 storied relics]. Crafting & Enchanting: [Materials, guildsmith/alchemist process, upgrade slots]. Cursed / Illegal Gear: [Risks and black-market trade].',
    scaffoldKeywords: ['artifact', 'relic', 'weapon', 'crafting', 'alchemy', 'enchant', 'cursed'],
  },
  {
    id: 'techniques-schools',
    title: 'Techniques, Fighting Schools & Guild Exams',
    category: 'Technique',
    recommendedPinned: false,
    shortDesc: 'Famous combat/magic styles, academy curricula, guild promotion trials, and forbidden arts.',
    promptRequirement:
      'Techniques, Schools & Guild Advancement (`[Technique]`): Outline 2–3 famous martial/magic traditions or academy styles, how characters officially rank up (guild exams, duels, certifications), and one whispered forbidden technique.',
    scaffoldTitle: 'Martial & Arcane Schools / Guild Trials',
    scaffoldSummary:
      'Major Styles: [2–3 recognizable techniques or academies]. Advancement Trials: [How adventurers/students earn higher rank]. Forbidden Arts: [Feared methods and why they were banned].',
    scaffoldKeywords: ['technique', 'school', 'guild', 'exam', 'style', 'sword', 'spell', 'forbidden'],
  },
  {
    id: 'rumors-clues',
    title: 'Active Rumors, Bounties & Unsolved Mysteries',
    category: 'Clue',
    recommendedPinned: false,
    shortDesc: 'Tavern whispers, guild-board jobs, disappearances, and immediate Episode 1 hooks.',
    promptRequirement:
      'Active Rumors, Bounties & Clues (`[Clue]`): Provide 3–4 concrete immediate plot hooks—a tavern whisper, a lucrative guild-board bounty, a strange disappearance or omen, and a clue subtly linked to the main overarching mystery.',
    scaffoldTitle: 'Current Street Rumors & Guild-Board Hooks',
    scaffoldSummary:
      '1) Tavern Whisper: [Local intrigue]. 2) High-Pay Bounty: [Target + reward in local currency]. 3) Strange Omen: [Unexplained event tied to the main plot].',
    scaffoldKeywords: ['rumor', 'clue', 'bounty', 'quest', 'mystery', 'whisper', 'hook'],
  },
];

export interface DeepWorldPack {
  codex: CodexEntry[];
  factions: FactionReputation[];
}

function makeCard(
  category: CodexCategory,
  title: string,
  summary: string,
  keywords: string[],
  pinned = false
): CodexEntry {
  return {
    id: createId('codex'),
    category,
    title,
    summary,
    keywords,
    pinned,
  };
}

function makeFaction(
  name: string,
  reputation: number,
  stance: string,
  notes: string
): FactionReputation {
  return {
    id: createId('fac'),
    name,
    reputation,
    stance,
    notes,
  };
}

/**
 * Generates 12 rich, genre-tailored Codex cards + 3 deep Factions for any of the 6 Story Wizard vibes.
 */
export function buildDeepWorldPackForVibe(
  vibeId: string,
  startingLocation: string,
  signatureSkill: string,
  protagonistName: string
): DeepWorldPack {
  const loc = startingLocation.trim() || 'The Arrival Plaza';
  const skill = signatureSkill.trim() || 'Sovereign Authority';
  const hero = protagonistName.trim() || 'the protagonist';

  if (vibeId === 'arcane-academy') {
    return {
      factions: [
        makeFaction(
          'Student Council of the Golden Bell',
          10,
          'Watchful',
          'Elite Crown-Tier seniors enforcing duel etiquette and guarding the Vault of First Spells; secretly divided over admitting unranked Irregulars.'
        ),
        makeFaction(
          'House Velour Aristocrats',
          -15,
          'Condescending',
          'Old-blood mage dynasties who monopolize top Crest-forging tutors and treat scholarship or unranked transfers as threats to their prestige.'
        ),
        makeFaction(
          'Nocturne Library Society',
          20,
          'Intrigued',
          'Underground student researchers trading banned Lost Crest blueprints and smuggling rare reagent notes past the headmaster’s wards.'
        ),
      ],
      codex: [
        makeCard(
          'Rule',
          'Crest-Weave Magic & Duel Laws',
          `Students engrave geometric mana circuits onto their Soul Crest from Rank VI (Copper) up to Rank I (Crown-Tier). Overcasting fractures circuit lines, causing Mana Burn. Formal duels occur inside warded rings with lethal spells strictly prohibited—yet ${hero}’s "${skill}" bypasses standard circuit syntax altogether, alarming instructors.`,
          ['crest', 'mana', 'duel', 'rank', 'magic', 'rules'],
          true
        ),
        makeCard(
          'Economy',
          'Academy Economy, Stipends & Loot Tiers',
          'Dual Currency: Imperial Marks (100 Bits = 1 Silver Mark; 50 Silver Marks = 1 Gold Sovereign) plus Merit Credits earned via duels, research, and labyrinth trials (100 Merit = 1 Gold Sovereign on campus). Everyday Prices: Cafeteria honey-toast set (6 Bits), textbook grimoire (4 Silver), precision wand core (18 Silver), high-grade Mana Tonic (2 Gold), private tutoring from a Crown senior (150 Merit). Artifact Appraisal Tiers: Standard → Inscribed → Masterwork → Heirloom → Lost Relic.',
          ['economy', 'marks', 'merit', 'currency', 'price', 'stipend', 'shop', 'loot'],
          true
        ),
        makeCard(
          'Location',
          `${loc} (Starting Hub)`,
          'Sun-drenched white marble flagstones bordered by drifting sakura blossoms, arched glass cloisters reflecting morning sky-gold, and the bronze chimes of the Eastern Belltower marking every class period. Freshly baked cinnamon rolls drift from the arcade while dueling sparks crackle faintly from the training courtyard.',
          ['academy', 'courtyard', 'belltower', 'campus', 'location'],
          true
        ),
        makeCard(
          'Location',
          'Grand Spire Market & Alchemist Row',
          'A bustling cobbled bridge linking campus to the capital’s mage quarter, lined with stained-glass reagent boutiques, clockwork quill booths, and floating lantern cafés. Smells of toasted espresso, ozone, and dried star-mint; apprentices haggle over salvaged spell-scrolls under watchful city golems.',
          ['market', 'alchemist', 'shops', 'bridge', 'café'],
          false
        ),
        makeCard(
          'Location',
          'The Sunken Conservatory (Starter Trial Zone)',
          'An overgrown crystalline greenhouse sealed beneath the academy’s old wing, choked with bioluminescent vines and rogue training automata. Rainwater echoes through shattered prism domes while Grade-D to Grade-B mana-beasts guard abandoned pre-reform grimoires.',
          ['conservatory', 'dungeon', 'ruins', 'trial', 'greenhouse'],
          false
        ),
        makeCard(
          'Location',
          'Velvet Teahouse "Fourth Chime"',
          'A sunlit second-floor salon overlooking the canal where rival heirs exchange barbed compliments over rosehip tea and lemon tarts—and where whispered tips about tomorrow’s duel pairings change hands for 50 Merit.',
          ['teahouse', 'tavern', 'rumors', 'canal', 'salon'],
          false
        ),
        makeCard(
          'Politics',
          'Crown Tournament & Imperial Patronage',
          'The Empire’s seven Archdukes sponsor rival Academy Houses; whichever House wins the annual Crown Tournament secures ministerial seats and first claim on newly discovered mana veins. Unranked Irregulars are legally permitted to compete—if they survive three sanctioned challenge bouts first.',
          ['politics', 'tournament', 'archduke', 'houses', 'empire'],
          true
        ),
        makeCard(
          'Culture',
          'Academy Etiquette, Uniforms & Seasonal Festivals',
          'Uniform cuff braid signals Crest Rank (silver for Top 10, crimson for Disciplinary Prefects). Challenging someone to a duel is done by tapping their teacup with a gloved finger. The Midsummer Lantern Promenade pairs duel winners with dance partners beneath drifting illusion fireworks.',
          ['culture', 'uniform', 'festival', 'etiquette', 'food'],
          false
        ),
        makeCard(
          'History',
          'The Erasure of Class Zero',
          'Forty years ago, an experimental seventh House known as Class Zero mastered Lost Crests before vanishing overnight during a sealed eclipse incident. Their dormitory tower still stands locked on the northern bluff, untouched by snow or dust.',
          ['history', 'class zero', 'eclipse', 'lost crest', 'mystery'],
          false
        ),
        makeCard(
          'Bestiary',
          'Campus Anomalies & Familiar Hazard Tiers',
          'Threat Scale: Class-D (Ink Sprites, Glass Moths—drop Luminous Dust worth 15 Bits), Class-C (Clockwork Duelist Puppets—drop Brass Mana Cores worth 3 Silver), Class-B (Mirror Stalkers lurking in old hallways), Class-A (Unbound Grimoire Wraiths—require a synchronized squad or Lost Crest counter).',
          ['bestiary', 'monster', 'familiar', 'automata', 'wraith', 'drops'],
          false
        ),
        makeCard(
          'Artifact',
          'Heirloom Focuses & Contraband Spell-Plates',
          'Every sanctioned wand or rapier carries an Inspector Seal so duel wards can dampen lethal output. Unsealed "Blank Plates" circulate quietly in Nocturne Society auctions, letting casters store one instant high-tier spell at the risk of expulsion.',
          ['artifact', 'wand', 'focus', 'contraband', 'relic'],
          false
        ),
        makeCard(
          'Clue',
          'Campus Rumors & Bulletin Bounties',
          '1) Someone erased three pages from the Enrollment Registry the night before your arrival. 2) Bounty: 300 Merit for recovering a stolen Silver Astrolabe from the Sunken Conservatory. 3) Whispers claim the Headmaster’s sealed bell rang by itself at 3:00 AM.',
          ['rumor', 'clue', 'bounty', 'registry', 'astrolabe'],
          false
        ),
      ],
    };
  }

  if (vibeId === 'cyber-spirit') {
    return {
      factions: [
        makeFaction(
          'Metropolitan Anomaly Bureau (MAB-7)',
          10,
          'Cautious',
          'Government exorcist-hackers in crisp charcoal trenchcoats who clean up Phantom breaches quietly and issue licensed Spirit-Code bounties.'
        ),
        makeFaction(
          'Neon Shrine Guild',
          25,
          'Friendly',
          'Independent shrine maidens, street-tech mechanics, and rogue exorcists keeping Ward 9 safe when Bureau red tape moves too slowly.'
        ),
        makeFaction(
          'Phantom Syndicate "Zero-Hz"',
          -35,
          'Hostile',
          'Underground data-occultists harvesting corrupted urban legends to sell overclocked curseware on dark-mesh auctions.'
        ),
      ],
      codex: [
        makeCard(
          'Rule',
          'Spirit-Code Resonance & Overclock Limits',
          `Exorcists sync ancestral spirit talismans through neural AR visors across Sync Tiers I–V. Pushing past 100% Sync triggers Static Burn (nosebleeds, temporary AR blindness). ${hero}’s "${skill}" executes cleanly at zero static feedback—a signature normally impossible without a Forbidden Shrine Core.`,
          ['spirit-code', 'overclock', 'sync', 'rules', 'visor'],
          true
        ),
        makeCard(
          'Economy',
          'Dual Street Economy, Yen, Spirit Shards & Loot Tiers',
          'Dual Currency: Japanese Yen (¥) for everyday life + Spirit Shards (100 Fragments = 1 Clear Shard ≈ ¥10,000; 10 Clear Shards = 1 Crimson Core) traded at occult pawnshops and Bureau terminals. Price Anchors: Late-night ramen bowl (¥950), capsule hotel night (¥4,200), standard talisman pack (¥8,000 or 1 Shard), custom visor firmware tune-up (4 Shards), Grade-B Phantom extermination bounty (¥250,000 + 8 Shards). Gear Tiers: Street-Mod → Licensed → Prototype → Shrine-Forged → Anomaly-Class.',
          ['economy', 'yen', 'shards', 'currency', 'price', 'bounty', 'loot', 'shop'],
          true
        ),
        makeCard(
          'Location',
          `${loc} (Starting Hub)`,
          'Rain-slicked concrete glowing with cyan and coral holo-billboards over humming monorail tracks. The scent of grilled yakitori and wet asphalt rises from the alleyway below while faint static ripples along utility wires whenever a Phantom drifts nearby.',
          ['shinjuku', 'rooftop', 'monorail', 'ward 9', 'location'],
          true
        ),
        makeCard(
          'Location',
          'Kitsune Alley & Underground Tech-Shrine',
          'A hidden vermilion torii gate wedged between two vending-machine arcades, opening onto a lantern-lit courtyard where shrine-mechanics solder copper talismans onto carbon blades and serve hot matcha over humming server racks.',
          ['shrine', 'market', 'alley', 'tech', 'hub'],
          false
        ),
        makeCard(
          'Location',
          'Abandoned Line-13 Subway Platform (Starter Anomaly Zone)',
          'A sealed 1990s commuter station frozen in flickering fluorescent amber. Ticket turnstiles click rhythmically on their own and ghost-train announcements echo through puddles infested with Class-D to Class-B Signal Phantoms.',
          ['subway', 'dungeon', 'anomaly', 'platform', 'station'],
          false
        ),
        makeCard(
          'Location',
          '24-Hour Diner "Blue Signal"',
          'Chrome booths, sizzling ginger pork, and low lo-fi radio where off-duty Bureau detectives and freelance hackers trade encrypted flash drives under laminated menus.',
          ['diner', 'café', 'rumors', 'hangout'],
          false
        ),
        makeCard(
          'Politics',
          'The Masquerade Protocol & Ward Jurisdiction',
          'By cabinet decree, Phantom incidents are publicly billed as "grid surges" or "gas leaks." Unlicensed exorcists caught slicing anomalies on civilian livestream face visor confiscation unless backed by a registered shrine or Bureau handler.',
          ['politics', 'bureau', 'law', 'masquerade', 'license'],
          true
        ),
        makeCard(
          'Culture',
          'Night-Shift Tokyo, AR Charms & Urban Etiquette',
          'Teenagers wear miniature digital omamori charms on phone straps that actually flicker violet near spirit interference. Exorcists bow once toward any street shrine before unsheathing a Spirit-Code blade; midnight konbini melonpan is the universal post-hunt celebration.',
          ['culture', 'omamori', 'food', 'konbini', 'etiquette'],
          false
        ),
        makeCard(
          'History',
          'The 2019 Blackout Resonance',
          'Seven years ago, a 14-minute citywide blackout fused Tokyo’s fiber-optic grid with ancient ley-lines, giving birth to modern Spirit-Code—and leaving behind a mysterious ghost frequency at 00:00 that no tower claims to transmit.',
          ['history', 'blackout', 'ley-lines', 'frequency'],
          false
        ),
        makeCard(
          'Bestiary',
          'Phantom Classes & Harvestable Core Drops',
          'Class-D: Static Gremlins & Payphone Echoes (drop 10–25 Fragments). Class-C: Umbrella Wraiths & Neon Hounds (drop 1 Clear Shard). Class-B: Express-Train Dullahan (weak to grounding salt-wire; drops 5 Shards). Class-A/S: Urban Legend Calamities requiring a coordinated Barrier Seal.',
          ['bestiary', 'phantom', 'monster', 'drops', 'class'],
          false
        ),
        makeCard(
          'Artifact',
          'Shrine-Forged Blades & Curseware Chips',
          'Legitimate Spirit-Code gear pairs folded steel with quartz oscillator inlays. Black-market "Zero-Hz" chips double output at the cost of whispering intrusive Phantom memories into the user’s ear.',
          ['artifact', 'blade', 'chip', 'curseware', 'gear'],
          false
        ),
        makeCard(
          'Clue',
          'Encrypted Street Bounties & Midnight Whispers',
          '1) Every vending machine in Ward 9 printed the same cryptic 6-digit coordinate at midnight. 2) Bounty: ¥180,000 for clearing a repeating ghost-train loop on Line-13. 3) A Bureau insider is quietly leaking exorcist visor IDs to Zero-Hz.',
          ['clue', 'rumor', 'bounty', 'coordinate', 'mystery'],
          false
        ),
      ],
    };
  }

  if (vibeId === 'cozy-romance') {
    return {
      factions: [
        makeFaction(
          'Harborview Merchants’ Association',
          30,
          'Warm & Supportive',
          'Cheerful local bakers, florists, and fishermen who look out for your grandmother’s café and rally every summer for the Lantern Pier Festival.'
        ),
        makeFaction(
          'Coastal Rail & Heritage Board',
          5,
          'Formal',
          'Town council planners debating whether to preserve the historic hillside promenade or sell the waterfront parcel to a luxury resort developer.'
        ),
        makeFaction(
          'Seaside High Film & Photography Club',
          20,
          'Enthusiastic',
          'Energetic local regulars who treat your bookshop terrace as their unofficial clubhouse and love capturing golden-hour memories.'
        ),
      ],
      codex: [
        makeCard(
          'Rule',
          'Heartfelt Moments, Craft & Seasonal Milestones',
          `Progress flows through genuine empathy, creative craft, and timing rather than combat. Remembering a regular’s favorite tea, nailing a festival deadline, or catching an unspoken hesitation with "${skill}" unlocks deep Bond Events and rare Keepsake Memories.`,
          ['bonds', 'craft', 'romance', 'rules', 'milestones'],
          true
        ),
        makeCard(
          'Economy',
          'Town Economy, Café Ledger & Everyday Prices',
          'Currency: Coastal Yen / Crowns (100 Sen = 1 Crown; or everyday Yen ¥). Everyday Price Anchors: Pour-over house coffee (¥480), sea-salt caramel tart (¥550), secondhand paperback (¥600), fresh flower bouquet from the pier (¥1,500), festival stall permit (¥8,000), vintage espresso machine overhaul (¥45,000). Quality Tiers: Homemade → Beloved Local → Artisanal → Town Legend → Priceless Keepsake.',
          ['economy', 'currency', 'café', 'price', 'ledger', 'shop', 'keepsake'],
          true
        ),
        makeCard(
          'Location',
          `${loc} (Starting Hub)`,
          'Warm cedar bookshelves smelling of roasted coffee beans, vanilla, and salt air drifting through propped-open French windows. A brass bell chimes over the doorway, wind-chimes tinkle on the sunlit veranda, and turquoise waves sparkle far below the tiled rooftops.',
          ['café', 'bookshop', 'harborview', 'veranda', 'location'],
          true
        ),
        makeCard(
          'Location',
          'Platform Four & The Sea-Breeze Station',
          'An open-air wooden train stop perched right above the surf where the 5:15 PM crimson commuter train pauses for two golden minutes—famous among locals as the best place in town for confessions and farewells.',
          ['station', 'platform', 'train', 'sunset', 'location'],
          false
        ),
        makeCard(
          'Location',
          'Morning Pier Fish & Flower Market',
          'Canvas awnings flapping in the coastal breeze, crates of glistening citrus and hydrangeas, warm taiyaki steaming on cast-iron griddles, and laughing vendors who always slip an extra peach into your basket.',
          ['market', 'pier', 'flowers', 'food', 'morning'],
          false
        ),
        makeCard(
          'Location',
          'Old Lighthouse Overlook & Pine Trail',
          'A quiet winding boardwalk smelling of warm pine needles and wild chamomile, leading to a whitewashed lighthouse where fireflies gather after dusk and you can see every lantern floating across the bay.',
          ['lighthouse', 'overlook', 'trail', 'fireflies', 'date'],
          false
        ),
        makeCard(
          'Politics',
          'The Waterfront Revitalization Vote',
          'A polite yet heartfelt town debate: a sleek Tokyo resort firm wants to modernize the lower pier before autumn, while longtime residents hope a thriving Lantern Festival will prove the town’s heritage draws visitors on its own.',
          ['politics', 'council', 'resort', 'heritage', 'vote'],
          true
        ),
        makeCard(
          'Culture',
          'Coastal Seasons, Local Dishes & Festival Traditions',
          'Locals greet newcomers with chilled barley tea and honey-lemon slices. Signature specialties include Sea-Salt Cream Pan, grilled mackerel bentos, and grandmother’s secret lavender-amber roast. At the Lantern Pier Festival, pairs write wishes on folded paper boats.',
          ['culture', 'food', 'festival', 'lantern', 'seasons'],
          false
        ),
        makeCard(
          'History',
          'Grandmother’s Unfinished Recipe Notebook',
          'Thirty years ago, your grandmother’s café was the town’s beloved matchmaking haven—and tucked inside the attic ledger are three pressed-flower letters she never got to deliver.',
          ['history', 'notebook', 'letters', 'grandmother', 'keepsake'],
          false
        ),
        makeCard(
          'Bestiary',
          'Everyday Hazards & Cozy Challenges',
          'No monsters here—instead, sudden summer squalls, runaway bakery deliveries, misprinted festival posters, shy stray cats adopting the veranda, and heart-racing rainstorms that trap two people under one small umbrella.',
          ['weather', 'cat', 'rain', 'challenges', 'cozy'],
          false
        ),
        makeCard(
          'Artifact',
          'Heirloom Café Keepsakes & Rare Editions',
          'From the hand-hammered copper pour-over kettle to out-of-print coastal poetry books with margin notes left by past townsfolk, every cherished item carries a story waiting to be uncovered.',
          ['artifact', 'keepsake', 'kettle', 'books', 'heirloom'],
          false
        ),
        makeCard(
          'Clue',
          'Town Whispers & Summer Wishes',
          '1) Someone leaves an unsigned sketch of the harbor on the café windowsill every Tuesday morning. 2) The Festival Committee needs a headliner booth idea before Friday. 3) An old key taped inside the recipe book matches a locker at Platform Four.',
          ['clue', 'rumor', 'sketch', 'key', 'mystery'],
          false
        ),
      ],
    };
  }

  if (vibeId === 'dark-ascension') {
    return {
      factions: [
        makeFaction(
          'Azure Cloud Sword Sect',
          -20,
          'Dismissive',
          'An orthodox peak-mountain sect ruled by rigid elders who cast out disciples with flawed meridians—unaware of what you discovered in the cliff shrine.'
        ),
        makeFaction(
          'Pavilion of Ten Thousand Treasures',
          10,
          'Transactional',
          'Neutral merchant-cultivators running auction halls across the Nine Realms; they respect Spirit Stones above bloodline and appraise rare relics fairly.'
        ),
        makeFaction(
          'Crimson Lotus Hidden Court',
          0,
          'Enigmatic',
          'Unorthodox rogue cultivators and exiled geniuses who prize forbidden Dao manuals and recruit promising outcasts before the major sects notice them.'
        ),
      ],
      codex: [
        makeCard(
          'Rule',
          'Nine-Realm Qi Cultivation & Heavenly Tribulations',
          `Cultivators ascend through Mortal Tempering → Qi Condensation → Foundation Establishment → Core Formation → Nascent Soul → Immortal Sovereign. Major breakthroughs call down Heavenly Lightning Tribulations. "${skill}" draws directly from starlight rather than polluted mortal Qi, allowing breakthroughs that shatter orthodox bottlenecks.`,
          ['qi', 'cultivation', 'realms', 'dao', 'tribulation', 'rules'],
          true
        ),
        makeCard(
          'Economy',
          'Spirit Stone Currency, Price Anchors & Treasure Tiers',
          'Denominations: 100 Mortal Silver Taels = 1 Low-Grade Spirit Stone; 100 Low-Grade = 1 Mid-Grade Spirit Stone; 100 Mid-Grade = 1 High-Grade Spirit Stone; 100 High-Grade = 1 Immortal Jade Crystal. Price Anchors: Inn bowl of spirit-rice & tea (5 Taels), Qi-Recovery Pill (3 Low Stones), forged iron spirit-sword (25 Low Stones), Foundation Establishment Pill (15 Mid Stones), private auction booth (50 Mid Stones). Grade Ladder: Mortal → Spirit → Earth → Heaven → Immortal / Sovereign.',
          ['economy', 'spirit stones', 'taels', 'currency', 'pills', 'auction', 'loot'],
          true
        ),
        makeCard(
          'Location',
          `${loc} (Starting Hub)`,
          'Jagged granite cliffs swimming in luminous silver mist, pine roots clinging above an endless sea of clouds. Faint bell-chimes drift from the inner peak while cold mountain wind carries the scent of wet slate, incense ash, and ancient star-iron.',
          ['ridge', 'cliff', 'sect', 'mountain', 'location'],
          true
        ),
        makeCard(
          'Location',
          'Jade-Lantern Foothill Market Town',
          'A lively terraced bazaar hugging the mountain base where outer disciples, wandering swordsmiths, and veiled alchemists haggle over glowing spirit herbs, talisman paper, and roasted spirit-pheasant skewers under paper lanterns.',
          ['market', 'town', 'bazaar', 'alchemist', 'hub'],
          false
        ),
        makeCard(
          'Location',
          'The Sunken Star-Grotto (Starter Secret Realm)',
          'A moss-veiled fissure behind the waterfall where gravity feels feather-light and ancient sword-marks glow blue across obsidian walls. Home to Rank-1 to Rank-3 Spirit Beasts guarding century-old Star-Lotus blossoms.',
          ['grotto', 'dungeon', 'secret realm', 'ruin', 'herbs'],
          false
        ),
        makeCard(
          'Location',
          'Drunken Crane Pavilion (Teahouse & Intel Hub)',
          'A three-story lacquer inn perched over a roaring gorge where rogue cultivators drink plum spirit-wine and whisper about sect elders’ scandals and upcoming ruin openings.',
          ['pavilion', 'tavern', 'wine', 'rumors'],
          false
        ),
        makeCard(
          'Politics',
          'The Five Orthodox Sects & Ruin Quotas',
          'Five Great Sects divide the province’s Spirit Veins by treaty, competing every decade in the Grand Meridian Assembly to claim entry tokens into the Sealed Immortal Ruin. Sect law forbids inner elders from openly slaughtering outer juniors—forcing schemes into duels and secret realms.',
          ['politics', 'sects', 'treaty', 'assembly', 'tokens'],
          true
        ),
        makeCard(
          'Culture',
          'Sect Etiquette, Cupped-Fist Salutes & Pill Alchemy',
          'Juniors greet elders with a cupped-fist bow; challenging an equal is signaled by tossing a jade duel-slip. Tea brewed from frost-peak leaves calms Qi deviations, and an alchemist’s stove-rank commands almost as much respect as a swordmaster.',
          ['culture', 'etiquette', 'tea', 'alchemy', 'salute'],
          false
        ),
        makeCard(
          'History',
          'The Fall of the Star-Forging Dynasty',
          'Three thousand years ago, a celestial sword dynasty vanished in a single night of falling stars, leaving fragmented manuals and nine sealed Jade Towers scattered across the Nine Realms.',
          ['history', 'dynasty', 'stars', 'towers', 'ancient'],
          false
        ),
        makeCard(
          'Bestiary',
          'Spirit Beast Ranks & Harvestable Materials',
          'Tier 1 (Qi Condensation): Mist-Horn Wolves & Jade Vipers (beast cores worth 5–12 Low Spirit Stones). Tier 2 (Foundation): Thunder-Winged Cranes & Iron-Scale Boars (cores worth 1–3 Mid Stones). Tier 3 (Core Formation): Abyssal Flood-Dragons guarding ancient herb valleys.',
          ['bestiary', 'spirit beast', 'monster', 'cores', 'drops'],
          false
        ),
        makeCard(
          'Artifact',
          'Soul-Bound Blades, Storage Rings & Spirit Pills',
          'High-grade Storage Rings warp spatial pockets to carry mountains of herbs and weapons. Soul-bound swords grow alongside their master’s Dao comprehension—while cracked relics can be reforged if fed Star-Iron.',
          ['artifact', 'storage ring', 'sword', 'relic', 'pill'],
          false
        ),
        makeCard(
          'Clue',
          'Sect Whispers & Secret-Realm Bounties',
          '1) The Elder who crippled your meridian secretly met a masked emissary at midnight. 2) Pavilion Bounty: 40 Low Spirit Stones for three intact Star-Lotus petals from the Sunken Grotto. 3) A star-shaped jade key is rumored to surface at next week’s Foothill Auction.',
          ['clue', 'rumor', 'bounty', 'auction', 'betrayal'],
          false
        ),
      ],
    };
  }

  if (vibeId === 'starfarer-opera') {
    return {
      factions: [
        makeFaction(
          'Halcyon Free Navigators’ Guild',
          25,
          'Allied',
          'Independent captains, asteroid-dock engineers, and hyperlane cartographers who keep frontier stations supplied and fiercely defend open jump-gates.'
        ),
        makeFaction(
          'Aurelian Star-Empire Fleet',
          -20,
          'Suspicious',
          'Gleaming white-and-gold dreadnought armadas policing Sector Nine for unauthorized Precursor relics and rogue Orbital Frames.'
        ),
        makeFaction(
          'Valkyrie Syndicate & Salvage Corsairs',
          5,
          'Opportunistic',
          'Daring zero-G mercenaries and salvage crews who respect bold flying and pay top credit for unmapped star-charts.'
        ),
      ],
      codex: [
        makeCard(
          'Rule',
          'Psionic Frame Sync & Hyperlane Jump Physics',
          `Pilots link neural wavelengths with Orbital Frames from Class-C (Utility) to Class-S (Valkyrie Relic). Exceeding neural bandwidth causes Feedback Drift; jumping without a Beacon Lock risks stranding a ship in Slipspace. ${hero}’s "${skill}" reads micro-gravity threads intuitively, enabling blind jumps no fleet computer dares compute.`,
          ['psionics', 'frame', 'hyperlane', 'jump', 'rules', 'mecha'],
          true
        ),
        makeCard(
          'Economy',
          'Galactic Credits, Fuel Units & Salvage Appraisal Tiers',
          'Currency: Star Credits (100 Centi = 1 Credit; 1,000 Credits = 1 Kilobit) plus Rare Isotope Bars (1 Bar = 2,500 Credits on frontier stations). Price Anchors: Docking-bay noodle bowl & synth-citrus (18 Credits), station berth night (120 Credits), standard plasma sidearm (850 Credits), corvette jump-fuel refill (1,400 Credits), escort contract payout (15,000 Credits), Precursor Nav-Core (Priceless / 250,000+ Credits). Salvage Grades: Scrap → Mil-Spec → Custom Ace → Prototype → Precursor Relic.',
          ['economy', 'credits', 'currency', 'fuel', 'price', 'salvage', 'loot'],
          true
        ),
        makeCard(
          'Location',
          `${loc} (Starting Hub)`,
          'Gleaming white gantry catwalks suspended inside a domed orbital bay overlooking a pastel violet nebula. Welding arcs flash blue along corvette hulls, cooling vents hiss ozone and warm hydraulic oil, and holographic departure boards chime across the concourse.',
          ['halcyon', 'station', 'docking bay', 'orbital', 'location'],
          true
        ),
        makeCard(
          'Location',
          'Starlight Promenade & Zero-G Bazaar',
          'A spinning ring-deck lined with chrome noodle bars, bespoke Frame cockpit outfitters, and salvage appraisers displaying glowing asteroid minerals beneath artificial daylight panels.',
          ['promenade', 'bazaar', 'market', 'shops', 'hub'],
          false
        ),
        makeCard(
          'Location',
          'The Drift-Hulk Graveyard (Starter Salvage Sector)',
          'A silent ring of sunlit, shattered colony ships orbiting a pale ice moon. Magnetic debris storms whip between intact vaults guarded by rogue defense drones and unmapped Precursor beacon fragments.',
          ['graveyard', 'salvage', 'dungeon', 'sector', 'derelict'],
          false
        ),
        makeCard(
          'Location',
          'Cantina "Horizon Glass"',
          'A panoramic observation lounge curving around the station’s upper rim where ace pilots trade star-chart rumors over chilled nebula-gin and spiced comet-skewers.',
          ['cantina', 'lounge', 'tavern', 'rumors'],
          false
        ),
        makeCard(
          'Politics',
          'Sector Nine Charter & Imperial Relic Edicts',
          'Halcyon operates under a fragile Free-Port Charter, but Imperial Customs cruisers patrol every outer jump-buoy under the Relic Reclamation Act—giving them legal cover to board any vessel emitting Precursor signatures.',
          ['politics', 'empire', 'charter', 'customs', 'fleet'],
          true
        ),
        makeCard(
          'Culture',
          'Spacer Superstitions, Ship-Day Clocks & Crew Bonds',
          'Spacers tap the airlock bulkhead twice before undocking for luck and share hot spiced broth after every long jump. Stations run on 24-hour Standard Lumina cycles that shift concourse ceiling light from crisp morning white to warm amber evening.',
          ['culture', 'spacers', 'food', 'tradition', 'etiquette'],
          false
        ),
        makeCard(
          'History',
          'The Vanishing of the First Starfarers',
          'Three centuries ago, the builders of the Hyperlane Network sealed their capital behind the Silent Hyperlane and disappeared, leaving behind seven Relic-Class corvettes whose AI cores only awaken for resonant captains.',
          ['history', 'precursors', 'starfarers', 'silent hyperlane'],
          false
        ),
        makeCard(
          'Bestiary',
          'Deep-Space Hazards & Autonomous Threats',
          'Threat Scale: Grade-I (Salvage Scavenger Drones—drop alloy parts worth 400 Credits), Grade-II (Corsair Interceptor Squads & Void-Jellyfish swarms), Grade-III (Imperial Valkyrie Aces), Grade-IV (Awakened Precursor Leviathan Sentinels).',
          ['bestiary', 'drones', 'leviathan', 'threats', 'drops'],
          false
        ),
        makeCard(
          'Artifact',
          'Orbital Frame Cores & Star-Chart Keys',
          'Precursor Star-Chart Keys unlock hidden jump coordinates invisible to imperial nav-grids, while modular Frame Cores let pilots swap thruster wings, rail-lances, or psionic shields between sorties.',
          ['artifact', 'frame', 'relic', 'star-chart', 'weapon'],
          false
        ),
        makeCard(
          'Clue',
          'Dock-Board Contracts & Subspace Whispers',
          '1) An Imperial cruiser just logged a sealed warrant scanning for your corvette’s transponder class. 2) Contract: 12,000 Credits to recover a black-box recorder from the Drift-Hulk Graveyard. 3) Your ship’s AI just decoded a live distress ping coming from inside the "impossible" Silent Hyperlane.',
          ['clue', 'contract', 'rumor', 'distress', 'warrant'],
          false
        ),
      ],
    };
  }

  // Default: isekai-sovereign (High Fantasy / Isekai Light Novel)
  return {
    factions: [
      makeFaction(
        'Skyport Adventurers’ & Cartographers’ Guild',
        20,
        'Welcoming',
        'A sunlit guild of sky-mariners, appraisers, and monster hunters governing contracts across the floating archipelagos; always eager to test promising Irregulars.'
      ),
      makeFaction(
        'Concordat of the Four Remaining Thrones',
        -5,
        'Wary',
        'The surviving divine kingdoms policing the skies via Silver-Winged Arbiters; terrified that an unaligned Sovereign Irregular will claim one of the three empty thrones.'
      ),
      makeFaction(
        'Gilded Compass Merchant Consortium',
        15,
        'Cordial',
        'Skyship trading houses controlling crystal-airship lanes, relic auctions, and currency exchange between upper citadels and lower cloud-towns.'
      ),
    ],
    codex: [
      makeCard(
        'Rule',
        'Authority vs. Mortal Mana & Causality Ripples',
        `Mortals channel Tier I–IX Mana or Aura Arts that obey strict elemental cost and casting chants. Sovereign Authorities—like ${hero}’s "${skill}"—bypass normal mana rules by enforcing conceptual laws, but open displays emit golden Causality Ripples detectable by Throne Arbiters and ancient Fate-Weavers.`,
        ['authority', 'mana', 'tiers', 'causality', 'power', 'rules'],
        true
      ),
      makeCard(
        'Economy',
        'Realm Currency, Exchange Rates & Loot Appraisal Tiers',
        'Denominations & Conversion: 100 Copper Bits = 1 Silver Sol; 100 Silver Sols = 1 Gold Crown; 10 Gold Crowns = 1 Astral Platinum Sovereign. Everyday Price Anchors: Sky-skewer & spiced cider (8 Copper), warm inn room & bath (1 Silver), enchanted steel sword (25 Silver), instant High-Heal Elixir (4 Gold), Class-B wyvern bounty (40 Gold), private airship charter (120 Gold). Loot & Appraisal Tiers: Common (Slate) → Uncommon (Emerald) → Rare (Azure) → Epic (Amethyst) → Mythic / Sovereign (Radiant Gold).',
        ['economy', 'currency', 'copper', 'silver', 'gold', 'price', 'shop', 'loot', 'appraisal'],
        true
      ),
      makeCard(
        'Location',
        `${loc} (Starting Hub)`,
        'A gleaming white-stone sky-terrace rimmed with fluttering azure pennants and moored crystal-sail airships bobbing gently against sunlit clouds. The crisp breeze carries sea-salt, toasted honey-almond pastries, and the distant brass bell of the Guild Dispatch Tower.',
        ['skyport', 'plaza', 'airship', 'starting', 'location'],
        true
      ),
      makeCard(
        'Location',
        'Sun-Arch Bazaar & Appraiser’s Row',
        'Tiered marble arcades draped in pastel silk awnings where smiths hammer luminous sky-iron, potion-brewers showcase iridescent vials, and Guild Appraisers weigh monster cores on enchanted brass scales.',
        ['bazaar', 'market', 'appraiser', 'blacksmith', 'shops'],
        false
      ),
      makeCard(
        'Location',
        'The Sunken Cloud-Spire (Starter Dungeon / Ruin)',
        'A half-collapsed alabaster lighthouse drifting two leagues below Skyport Valen, reachable by rope-skiff. Sunbeams pierce shattered stained glass onto mossy spiral halls patrolled by Rank-E to Rank-C Astral Constructs guarding pre-Shattering relics.',
        ['spire', 'dungeon', 'ruin', 'constructs', 'frontier'],
        false
      ),
      makeCard(
        'Location',
        'Tavern "The Seventh Anchor"',
        'A lively timber-and-glass sky-tavern cantilevered over the cloud edge, smelling of rosemary roast, citrus ale, and warm hearthfire—where airship crews pin rumor slips to the oak pillar and toast survivors of the lower ruins.',
        ['tavern', 'inn', 'rumors', 'food', 'drinks'],
        false
      ),
      makeCard(
        'Politics',
        'The Seven Sky-Thrones & Irregular Laws',
        'Three of the realm’s seven ancient floating thrones sit empty, sparking a velvet cold war among the remaining four kingdoms. Under the Concordat Decree, unregistered Irregulars wielding Tier-VIII+ phenomena must declare allegiance or face Arbitration.',
        ['politics', 'thrones', 'concordat', 'arbiters', 'law'],
        true
      ),
      makeCard(
        'Culture',
        'Sky-Realm Customs, Cuisine & Twin-Moon Calendar',
        'Travelers salute by touching heart to brow ("Clear skies to your sails"). Local favorites include cloud-berry tarts, sky-perch skewers, and sparkling starlight tea. Two silver moons govern the 12-month calendar, with the Equinox Wind-Festival opening free skyship races.',
        ['culture', 'food', 'moons', 'calendar', 'festival', 'etiquette'],
        false
      ),
      makeCard(
        'History',
        'The Silent Evening & Fall of the Three Crowns',
        'Two hundred years ago, three Sovereign Thrones fell silent during a cloudless twilight known as the Silent Evening, fracturing the lower continents into floating archipelagos and scattering sealed Authority shards across ancient ruins.',
        ['history', 'silent evening', 'crowns', 'ancient', 'shattering'],
        false
      ),
      makeCard(
        'Bestiary',
        'Sky-Realm Threat Ladder & Harvestable Drops',
        'Rank F–E: Cloud Slimes & Gale Imps (drop Mana Dew worth 15–40 Copper). Rank D–C: Feather-Scale Drakes & Ruin Sentinels (drop Sky-Iron Cores worth 4–12 Silver). Rank B–A: Storm Wyverns & Void Phantoms (worth 30–150 Gold). Rank S / Calamity: Fallen Throne Apostles.',
        ['bestiary', 'monster', 'wyvern', 'rank', 'drops', 'bounty'],
        false
      ),
      makeCard(
        'Artifact',
        'Astral Relics, Sky-Iron Gear & Enchantment Rules',
        'Guildsmiths forge weapons by tempering Sky-Iron with harvested monster cores; every item carries an Appraisal Rune verifying authenticity. Sovereign-class artifacts resist standard appraisal entirely, flashing pure white light on guild scales.',
        ['artifact', 'relic', 'sky-iron', 'crafting', 'appraisal'],
        false
      ),
      makeCard(
        'Clue',
        'Guild-Board Bounties & Skyport Rumors',
        '1) Bounty: 18 Silver Sols to map the newly unsealed third chamber of the Sunken Cloud-Spire. 2) Airship captains swear a golden pillar of light flared briefly over the empty Fourth Throne last night. 3) A Concordat Arbiter just docked in Valen asking quietly about a newly arrived Irregular.',
        ['clue', 'rumor', 'bounty', 'arbiter', 'throne', 'quest'],
        false
      ),
    ],
  };
}

/**
 * Checks which of the 10 core worldbuilding pillars are already represented in a Story's Codex.
 */
export function evaluateWorldbuildingCoverage(story: Story): {
  coveredIds: Set<string>;
  locationCount: number;
  factionCount: number;
  codexCount: number;
} {
  const coveredIds = new Set<string>();
  const locationCount = story.codex.filter((c) => c.category === 'Location').length;

  for (const pillar of WORLDBUILDING_PILLARS) {
    if (pillar.id === 'locations-sensory') {
      if (locationCount >= 3) coveredIds.add(pillar.id);
    } else if (story.codex.some((c) => c.category === pillar.category)) {
      coveredIds.add(pillar.id);
    }
  }

  return {
    coveredIds,
    locationCount,
    factionCount: story.factions.length,
    codexCount: story.codex.length,
  };
}

/**
 * Creates starter Codex cards for any selected pillar not yet covered in the current story.
 */
export function createScaffoldCardsForMissingPillars(
  story: Story,
  selectedPillarIds: string[]
): CodexEntry[] {
  const { coveredIds, locationCount } = evaluateWorldbuildingCoverage(story);
  const created: CodexEntry[] = [];

  for (const pillar of WORLDBUILDING_PILLARS) {
    if (!selectedPillarIds.includes(pillar.id)) continue;
    if (pillar.id === 'locations-sensory') {
      const needed = Math.max(0, 3 - locationCount);
      const templates = [
        {
          title: `${story.location} (Starting Scene)`,
          summary:
            'Sensory Details (Sight/Sound/Scent): [Describe lighting, architecture, crowd atmosphere]. Immediate Points of Interest: [2–3 notable landmarks or NPCs].',
          pinned: true,
        },
        {
          title: 'Nearby Hub — Market / Guild / Tavern',
          summary:
            'Atmosphere & Architecture: [Where supplies, rumors, and quests flow]. Key Vendors & Regulars: [Appraiser, innkeeper, guild clerk].',
          pinned: false,
        },
        {
          title: 'First Frontier — Starter Dungeon / Anomaly Zone',
          summary:
            'Environment & Hazards: [Atmospheric danger zone near the starting hub]. Local Threats & Rewards: [Enemy tiers, rare herbs/relics, hidden secrets].',
          pinned: false,
        },
      ];
      for (let i = 0; i < needed; i++) {
        const t = templates[i] ?? templates[templates.length - 1];
        created.push(
          makeCard('Location', t.title, t.summary, [...pillar.scaffoldKeywords], t.pinned)
        );
      }
      continue;
    }

    if (!coveredIds.has(pillar.id)) {
      created.push(
        makeCard(
          pillar.category,
          pillar.scaffoldTitle,
          pillar.scaffoldSummary,
          [...pillar.scaffoldKeywords],
          pillar.recommendedPinned
        )
      );
    }
  }

  return created;
}

export type WorldbuildingPromptMode = 'expand-save-json' | 'new-world-blueprint';

export function compileWorldbuildingPrompt(
  story: Story,
  options: {
    mode: WorldbuildingPromptMode;
    selectedPillarIds: string[];
    customNotes?: string;
  }
): string {
  const chosenPillars = WORLDBUILDING_PILLARS.filter((p) =>
    options.selectedPillarIds.includes(p.id)
  );
  const customBlock = options.customNotes?.trim()
    ? `\n### Author’s Custom Worldbuilding Preferences\n${options.customNotes.trim()}\n`
    : '';

  const pillarChecklist = chosenPillars
    .map((p, idx) => `${idx + 1}. **${p.promptRequirement}**`)
    .join('\n');

  if (options.mode === 'expand-save-json') {
    const existingCodexTitles =
      story.codex.length > 0
        ? story.codex.map((c) => `- [${c.category}] ${c.title}`).join('\n')
        : '- (None yet)';
    const existingFactions =
      story.factions.length > 0
        ? story.factions.map((f) => `- ${f.name} (${f.stance})`).join('\n')
        : '- (None yet)';

    return `# ARCKEEPER — DEEP WORLDBUILDING & EXTENSIVE CODEX EXPANSION PROMPT

> **Goal:** Make **"${story.blueprint.title}"** feel as vivid, lived-in, and sensory-rich as a prestige anime / light-novel world. Generate **10–14+ detailed Codex entries** and **3–5 Factions** matching the blueprint below, then output a strictly valid ArcKeeper \`/save\` JSON block so I can import everything in 1 click!

## Current Story Context
- **Title:** ${story.blueprint.title}
- **Genre:** ${story.blueprint.genre}
- **Tone:** ${story.blueprint.tone}
- **Visual Style:** ${story.blueprint.visualStyle}
- **Premise:** ${story.blueprint.premise}
- **Power System:** ${story.blueprint.powerSystem}
- **Protagonist:** ${story.protagonist.name} (${story.protagonist.title})
- **Current Episode & Location:** Ep. ${story.currentEpisode} — ${story.location}
${customBlock}
### Already in Codex (Keep & Expand Without Contradicting)
${existingCodexTitles}

### Already in Factions
${existingFactions}

## Required Worldbuilding & Codex Depth (Generate Every Checked Pillar)
${pillarChecklist}

### Additional Vividity Requirements
- Every \`Location\` card MUST include concrete **sensory details** (lighting, architecture, scents, ambient sounds, hazards).
- The \`Economy\` card MUST list **exact currency denominations, exchange rates, 5+ everyday price anchors, and loot rarity/appraisal tiers**.
- Every Codex card should include 3–6 sharp \`keywords\` for smart keyword-triggered prompt injection.
- Include **3–5 distinct Factions** (with clear stances and hidden agendas) and optionally 1–2 vivid new NPCs who naturally inhabit these locations.
- **Pro Proofreading & Imaginative Craft Standard:** Write with crisp senior-editor prose, zero clichés, zero typos, and bold original worldbuilding detail.

## Output Format (Strictly Valid \`/save\` JSON for 1-Click Import!)
Reply with **ONLY** a single \`\`\`json ... \`\`\` block matching the ArcKeeper \`/save\` schema below (keep my existing episode ${story.currentEpisode}, stats, HP, abilities, and inventory intact while populating the rich \`codex\` and \`factions\` arrays):

\`\`\`json
{
  "episode": ${story.currentEpisode},
  "sceneTitle": ${JSON.stringify(story.sceneTitle)},
  "location": ${JSON.stringify(story.location)},
  "threatLevel": ${JSON.stringify(story.threatLevel)},
  "hud": {
    "hp": ${story.protagonist.hud.hp},
    "maxHp": ${story.protagonist.hud.maxHp},
    "energyLabel": ${JSON.stringify(story.protagonist.hud.energyLabel)},
    "energyValue": ${JSON.stringify(story.protagonist.hud.energyValue)}
  },
  "stats": ${JSON.stringify(story.protagonist.stats)},
  "abilities": [],
  "inventory": ${JSON.stringify(
    story.protagonist.inventory.map((i) => ({
      name: i.name,
      quantity: i.quantity,
      category: i.category ?? 'Item',
      description: i.description ?? '',
      equipped: Boolean(i.equipped),
    }))
  )},
  "characters": [],
  "factions": [
    {
      "name": "Faction Name",
      "reputation": 10,
      "stance": "Friendly | Neutral | Wary | Hostile",
      "notes": "Public role, territory, and hidden agenda"
    }
  ],
  "codex": [
    {
      "category": "Rule | Economy | Location | Politics | Culture | History | Bestiary | Artifact | Technique | Clue | Lore",
      "title": "Vivid Entry Title",
      "summary": "Rich, concrete, sensory worldbuilding details",
      "keywords": ["Keyword1", "Keyword2", "Keyword3"]
    }
  ],
  "episodeRecap": {
    "episodeNumber": ${story.currentEpisode},
    "title": ${JSON.stringify(story.sceneTitle)},
    "summary": "Worldbuilding Codex expanded with deep lore, economy, locations, and factions.",
    "cliffhanger": "Ready to explore the newly fleshed-out world.",
    "activeThreads": ["Explore the newly charted locations and rumors"]
  }
}
\`\`\``;
  }

  // Mode: Reusable New World Master Specification (great for MCP create_story OR fresh chats!)
  return `# ARCKEEPER — REQUIRED WORLDBUILDING & EXTENSIVE CODEX DEPTH TEMPLATE

> Use this specification whenever creating a new ArcKeeper story (via the \`create_story\` MCP tool or in chat) so the world launches vivid, sensory, and deeply playable from Turn 1.

## Required Worldbuilding & Codex Depth (Per New Story)
Instead of barebones starter lore, EVERY newly created story must auto-generate **10–14+ extensive Codex entries**, **3–5 distinct Factions**, and **3–5 vivid starting NPCs** covering all of the pillars below:

${pillarChecklist}
${customBlock}
## Vivid Storytelling Standards (Always Active)
- **Sensory Grounding:** Every location, meal, market, weapon, and monster must evoke concrete sights, sounds, textures, and scents—never generic fantasy/sci-fi filler.
- **Economic Realism:** Always price tavern stays, street meals, gear upgrades, and guild bounties using the exact denominations and exchange rates established in the \`[Economy]\` Codex card.
- **Living Cast & Factions:** Give every faction a public goal AND a hidden tension, and give every major NPC a distinctive speech style plus a GM-only hidden secret.
- **Pro Proofreading & Imaginative Craft:** Crisp prose, varied sentence cadence, zero typos, zero crutch-word repetition, and bold creative invention.
- **Valid Codex Categories:** \`Rule\`, \`Economy\`, \`Location\`, \`Politics\`, \`Culture\`, \`History\`, \`Bestiary\`, \`Artifact\`, \`Technique\`, \`Clue\`, \`Lore\`. (Pin \`Rule\`, \`Economy\`, starting \`Location\`, and \`Politics\` so they stay active in smart-filtered prompts!)`;
}
