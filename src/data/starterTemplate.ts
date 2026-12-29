import { DEFAULT_SLASH_COMMANDS } from './defaultCommands';
import { createId, type EpisodeRecord, type Story } from '../types/story';

export interface StarterTemplateBundle {
  key: string;
  name: string;
  tagline: string;
  genre: string;
  badge: string;
  create: () => { story: Story; episodes: EpisodeRecord[] };
}

function cloneDefaultCommands() {
  return DEFAULT_SLASH_COMMANDS.map((cmd) => ({ ...cmd }));
}

export function createSovereignOfTheVoid(): { story: Story; episodes: EpisodeRecord[] } {
  const now = new Date().toISOString();
  const storyId = createId('story');

  const story: Story = {
    id: storyId,
    blueprint: {
      title: 'Sovereign of the Void',
      genre: 'Isekai / High Fantasy Light Novel / Cosmic RPG',
      tone: 'Cinematic, mythic-yet-witty light novel pacing with sharp emotional beats, high-stakes mysteries, and earned power fantasy',
      visualStyle:
        'Bright, luminous Japanese light-novel & high-budget anime aesthetic (A-1 Pictures / ufotable / Makoto Shinkai daylight palette), crisp alabaster and sky-gold lighting, clean cel-shaded linework, expressive anime eyes, radiant atmospheric bloom—never muddy or overly dark.',
      premise:
        'Awakening inside an endless alabaster plane known as the White Void after an impossible death, you are offered an unprecedented contract by the Architect of Intervals: inherit five MAX-Tier Authorities that rewrite causality itself, and descend into the fractured floating realm of Aethelgard where seven divine thrones have fallen silent.',
      powerSystem:
        'Authority & Resonance System: Mortals wield Tier I–IX Aura or Mana Arts, while Sovereign Authorities bypass standard mana cost entirely by enforcing conceptual laws—yet every exertion ripples through World Causality, attracting Apostles, Fate-Weavers, and ancient Sovereigns.',
      openingIntro: `Pure, weightless luminescence stretches to every horizon—an infinite expanse of alabaster stillness where neither gravity nor time dares to make a sound. Beneath your boots, faint silver ripples spread across a mirror-smooth floor like raindrops on glass.\n\nBefore you stands a single floating dais bathed in soft morning gold. Hovering above it are five crystalline sigils, each humming with a chord that resonates directly inside your ribs—the five MAX-Tier Authorities offered only once in an era.\n\nA serene, amused voice echoes from nowhere and everywhere at once:\n"Welcome to the White Void, Irregular. The realm of Aethelgard has seven empty thrones and far too many liars claiming them. Choose your first step carefully—your descent begins the moment you touch the gate."`,
      outputLanguage: 'English',
      narrativePov: '2nd Person ("You")',
      responseLength: 'Balanced Light Novel (3–5 vivid paragraphs + dialogue)',
      customSystemRules:
        'Never speak or make major decisions for the protagonist. Track subtle causality ripples whenever a MAX-Tier Authority is used openly. Keep the tone bright, kinetic, and emotionally grounded like a prestige anime adaptation.',
      bgmPreset: 'white-void',
    },
    currentEpisode: 1,
    sceneTitle: 'Episode 1: The White Void & Five Crowns',
    location: 'The White Void — Threshold of Descent',
    threatLevel: 'Calm (Sanctuary)',
    protagonist: {
      name: 'Ren Arclight',
      title: 'Sovereign-Elect of the White Void',
      level: 1,
      appearance:
        'Slender silver-flecked dark hair, calm indigo eyes that catch faint gold light when invoking an Authority, wearing an immaculate alabaster-and-slate coat woven from void-silk.',
      stats: {
        STR: 14,
        DEX: 16,
        CON: 14,
        INT: 18,
        WIS: 16,
        CHA: 17,
        LCK: 15,
      },
      abilities: [
        {
          id: createId('ab'),
          name: 'Axiom of Absolute Null',
          tier: 'MAX-Tier Authority',
          description:
            'Erase any targeted spell, projectile, curse, or hostile law within sight by declaring its premise void.',
          cost: '0 MP (Causality Ripple: Low)',
        },
        {
          id: createId('ab'),
          name: 'Sovereign’s Gaze of Causality',
          tier: 'MAX-Tier Authority',
          description:
            'Perceive hidden affinities, true names, weak points, and 3-second future intent threads as golden filaments.',
          cost: 'Passive / Focus',
        },
        {
          id: createId('ab'),
          name: 'Chrono-Stasis Dominion',
          tier: 'MAX-Tier Authority',
          description:
            'Suspend localized time within a 30-meter luminous sphere or rewind a single object/wound by up to 60 seconds.',
          cost: '1 Void Pulse',
        },
        {
          id: createId('ab'),
          name: 'Astral Forge of Genesis',
          tier: 'MAX-Tier Authority',
          description:
            'Manifest pristine conceptual armaments, sanctuaries, or light-forged artifacts straight from pure memory and blueprint.',
          cost: 'Variable Resonance',
        },
        {
          id: createId('ab'),
          name: 'Crown of Silent Dominion',
          tier: 'MAX-Tier Authority',
          description:
            'Project an unmistakable sovereign presence that pacifies rampaging entities, exposes falsehoods, or grants unbreakable protection to sworn allies.',
          cost: 'Toggle Aura',
        },
      ],
      passiveTraits: [
        'Irregular Soul (Immune to Mind Control & Fate-Lock)',
        'White Void Equilibrium (Instant recovery outside combat)',
        'Multilingual Resonance (Understands all mortal & ancient tongues)',
      ],
      hud: {
        hp: 120,
        maxHp: 120,
        energyLabel: 'Void Resonance',
        energyValue: '100 / 100 (∞ Sovereign Core)',
        mood: 'Ethereal & Expectant',
        weather: 'Weightless Alabaster Light',
        timeOfDay: 'Timeless Interval',
      },
      inventory: [
        {
          id: createId('inv'),
          name: 'Key of the White Interval',
          quantity: 1,
          category: 'Relic',
          description: 'A crystalline silver key that opens a private return doorway to the White Void once per day.',
          equipped: true,
        },
        {
          id: createId('inv'),
          name: 'Alabaster Sovereign Coat',
          quantity: 1,
          category: 'Apparel',
          description: 'Self-cleaning light-novel traveler coat; passively deflects mundane blades and weather.',
          equipped: true,
        },
        {
          id: createId('inv'),
          name: 'Aethelgard Astral Compass',
          quantity: 1,
          category: 'Tool',
          description: 'Points toward the nearest Resonant Spire or hidden Throne fragment.',
          equipped: false,
        },
      ],
    },
    characters: [
      {
        id: createId('char'),
        name: 'Lyra of the Interval',
        role: 'Architect’s Emissary & Guide',
        faction: 'Keepers of the White Void',
        affinity: 45,
        status: 'Present (Voice / Astral Projection)',
        archetype: 'Playful Celestial Mentor',
        speechStyle: 'Crisp, teasing, slightly poetic with occasional deadpan humor.',
        secret: 'She personally bent the rules of the Interval to grant all five MAX-Tier Authorities instead of one.',
        notes: 'Appears as a luminous silhouette with golden starlight ribbons. Deeply invested in seeing whether Ren rules with mercy or awe.',
        memories: [
          'Chose Ren from millions of drifting souls because he refused to surrender his curiosity even at the end.',
        ],
      },
      {
        id: createId('char'),
        name: 'Seraphina Valen',
        role: 'Exiled First Princess & Dawnblade Duelist',
        faction: 'Order of the Silver Dawn',
        affinity: 15,
        status: 'Awaiting in Aethelgard (Skyport Valen)',
        archetype: 'Proud Tsundere Knight-Princess',
        speechStyle: 'Formal and sharp when guarded, disarmingly sincere once trust is earned.',
        secret: 'Her royal crest is cracked and slowly draining her aura unless stabilized by a Sovereign.',
        notes: 'Rumored to be searching for an Irregular at the Skyport Spire.',
        memories: [
          'Heard a prophecy that a silver-eyed stranger would fall from a cloudless sky.',
        ],
      },
    ],
    factions: [
      {
        id: createId('fac'),
        name: 'Keepers of the White Void',
        reputation: 60,
        stance: 'Sponsoring / Watchful',
        notes: 'Enigmatic caretakers between worlds who granted the five Authorities.',
      },
      {
        id: createId('fac'),
        name: 'Order of the Silver Dawn',
        reputation: 10,
        stance: 'Curious / Hopeful',
        notes: 'Chivalric sky-knights protecting free floating cities from the Eclipse Syndicate.',
      },
      {
        id: createId('fac'),
        name: 'The Eclipse Syndicate',
        reputation: -25,
        stance: 'Suspicious / Opportunistic',
        notes: 'Secret cabal hunting Throne fragments to force an artificial godhood.',
      },
    ],
    codex: [
      {
        id: createId('codex'),
        category: 'Location',
        title: 'The White Void',
        summary:
          'A luminous, timeless plane situated between dying worlds and ascending realms. Serves as Ren’s sanctuary and origin point for his five Authorities.',
        keywords: ['White Void', 'Interval', 'Sanctuary', 'Key'],
        pinned: true,
      },
      {
        id: createId('codex'),
        category: 'Lore',
        title: 'The Seven Silent Thrones of Aethelgard',
        summary:
          'Seven celestial seats of authority suspended above Aethelgard’s sky-continents. Their rulers vanished three centuries ago, leaving mortal empires scrambling for fragments.',
        keywords: ['Throne', 'Aethelgard', 'Seven', 'Sovereign'],
        pinned: true,
      },
      {
        id: createId('codex'),
        category: 'Rule',
        title: 'Causality Ripples',
        summary:
          'Using a MAX-Tier Authority openly bends local physics with bright prismatic light—drawing the attention of Fate-Weavers and high-rank Apostles if unchecked.',
        keywords: ['Causality', 'Authority', 'Ripple', 'Apostle'],
        pinned: false,
      },
    ],
    worldMemories: [
      {
        id: createId('mem'),
        title: 'Pact of the Five Crowns',
        choice: 'Accepted all five MAX-Tier Authorities in the White Void.',
        consequence:
          'Ren descends to Aethelgard as a true Sovereign-Elect, making him a living anomaly to the Seven Thrones.',
        episode: 1,
        pinned: true,
      },
    ],
    slashCommands: cloneDefaultCommands(),
    createdAt: now,
    updatedAt: now,
  };

  const episodes: EpisodeRecord[] = [
    {
      id: createId('ep'),
      episodeNumber: 1,
      title: 'The White Void & Five Crowns',
      summary:
        'Ren awakened in the luminous White Void, met Lyra of the Interval, and bound the five MAX-Tier Authorities before preparing to step through the descent gate to Aethelgard.',
      keyChoices: ['Bound all five MAX-Tier Authorities', 'Prepared for descent to Aethelgard'],
      cliffhanger:
        'The crystalline gate to Skyport Valen hums open, revealing sunlit clouds—and a distant alarm bell ringing across the floating citadel.',
      activeThreads: [
        'Descend into Aethelgard and investigate the alarm at Skyport Valen',
        'Uncover why Lyra bent the rules to grant five Authorities',
        'Discover the truth behind the Seven Silent Thrones',
      ],
      savedExcerpts: [],
      bgmMood: 'white-void',
      createdAt: now,
      updatedAt: now,
    },
  ];

  return { story, episodes };
}

export function createAcademyOfShatteredCrowns(): { story: Story; episodes: EpisodeRecord[] } {
  const now = new Date().toISOString();
  const storyId = createId('story');

  const story: Story = {
    id: storyId,
    blueprint: {
      title: 'Academy of Shattered Crowns',
      genre: 'Magic Academy Isekai / Mystery / Romance-Comedy',
      tone: 'Witty, sunlit school-life intrigue mixed with high-stakes tournament duels and hidden royal conspiracies',
      visualStyle:
        'Crisp sunlit anime academy aesthetic (Kyoto Animation / CloverWorks daylight palette), pastel sky-blues, marble courtyards, fluttering ribbons, golden afternoon lens flare.',
      premise:
        'Reincarnated as the supposedly magicless seventh heir of a fallen ducal house, you enroll at Celestia Grand Academy—only to discover your "broken" crest is actually an unindexed Null-Code capable of rewriting any spell circle you witness.',
      powerSystem:
        'Crest Resonance (Ranks F to EX): Students channel elemental formulas through geometric mana crests. Your Null-Code intercepts and re-compiles enemy spell geometry in midair.',
      openingIntro: `Cherry-white mana petals drift across the sun-drenched marble plaza of Celestia Grand Academy. Around you, hundreds of noble freshmen adjust their silver-trimmed blazers while their floating familiar crystals chime in unison.\n\nAt the center of the courtyard, the Appraisal Obelisk flashes blinding crimson—not with an EX-rank triumph, but with a jarring, silent zero as your palm touches the stone. The crowd gasps, and a lavender-haired student council vice president narrows her eyes—because for half a heartbeat, she saw the Obelisk's ancient runes rearrange themselves to bow to you.`,
      outputLanguage: 'English',
      narrativePov: '2nd Person ("You")',
      responseLength: 'Balanced Light Novel (3–5 vivid paragraphs + dialogue)',
      bgmPreset: 'tranquil-academy',
    },
    currentEpisode: 1,
    sceneTitle: 'Episode 1: The Zero That Bowed',
    location: 'Celestia Grand Academy — Sunlit Appraisal Plaza',
    threatLevel: 'Low (Social Intrigue)',
    protagonist: {
      name: 'Kaito Vance',
      title: 'Rank-Zero Transfer Student',
      level: 1,
      stats: { STR: 11, DEX: 14, CON: 12, INT: 18, WIS: 15, CHA: 14, LCK: 16 },
      abilities: [
        {
          id: createId('ab'),
          name: 'Null-Code Rewrite',
          tier: 'Unique EX-Hidden',
          description: 'Deconstruct and alter the parameters of any active spell circle within 15 meters.',
          cost: '15 Mana',
        },
        {
          id: createId('ab'),
          name: 'Scholar’s Photographic Eye',
          tier: 'Rank A',
          description: 'Instantly memorize complex runes, sword stances, and micro-expressions.',
          cost: 'Passive',
        },
      ],
      passiveTraits: ['Unreadable Mana Signature', 'Noble Etiquette (Improvised)'],
      hud: {
        hp: 85,
        maxHp: 85,
        energyLabel: 'Arcane Mana',
        energyValue: '90 / 90',
        mood: 'Bright & Mischievous',
        weather: 'Clear Spring Breeze',
        timeOfDay: 'Morning Ceremony',
      },
      inventory: [
        {
          id: createId('inv'),
          name: 'Celestia Student Crest Pin',
          quantity: 1,
          category: 'Accessory',
          description: 'Displays Rank "0" on the outside; hums softly in response to hidden magic.',
          equipped: true,
        },
        {
          id: createId('inv'),
          name: 'Silver Fountain Stylus',
          quantity: 1,
          category: 'Focus',
          description: 'Used to sketch airborne spell edits.',
          equipped: true,
        },
      ],
    },
    characters: [
      {
        id: createId('char'),
        name: 'Celeste Aurelia',
        role: 'Student Council Vice President',
        faction: 'Celestia Student Council',
        affinity: 20,
        status: 'Watching from the dais',
        archetype: 'Sharp Perfectionist Strategist',
        speechStyle: 'Measured, articulate, hides surprise behind clipped politeness.',
        secret: 'She is secretly investigating why three previous top scorers vanished during the Starlight Trials.',
        notes: 'The only person who noticed the Appraisal Obelisk momentarily bow to Kaito.',
        memories: ['Witnessed the ancient runes flicker into an unknown script when Kaito touched the stone.'],
      },
    ],
    factions: [
      {
        id: createId('fac'),
        name: 'Celestia Student Council',
        reputation: 15,
        stance: 'Intrigued',
        notes: 'Governs academy duels, dorm budgets, and restricted archive access.',
      },
      {
        id: createId('fac'),
        name: 'Golden Lion Dormitory',
        reputation: -10,
        stance: 'Dismissive',
        notes: 'High-ranking noble heirs who scoff at Kaito’s zero appraisal.',
      },
    ],
    codex: [
      {
        id: createId('codex'),
        category: 'Technique',
        title: 'Null-Code Geometry',
        summary: 'An undocumented form of meta-magic that edits existing spell arrays rather than generating raw elemental force.',
        keywords: ['Null-Code', 'Crest', 'Obelisk', 'Rune'],
        pinned: true,
      },
    ],
    worldMemories: [
      {
        id: createId('mem'),
        title: 'The Appraisal Anomaly',
        choice: 'Touched the Obelisk in front of the entire freshman assembly.',
        consequence: 'Labeled "Rank Zero" by the crowd, while catching the private attention of Celeste Aurelia.',
        episode: 1,
        pinned: true,
      },
    ],
    slashCommands: cloneDefaultCommands(),
    createdAt: now,
    updatedAt: now,
  };

  const episodes: EpisodeRecord[] = [
    {
      id: createId('ep'),
      episodeNumber: 1,
      title: 'The Zero That Bowed',
      summary: 'Entrance ceremony at Celestia Grand Academy; Kaito registers as Rank Zero while secretly triggering an ancient resonance in the Appraisal Obelisk.',
      keyChoices: ['Concealed the Null-Code resonance during appraisal'],
      cliffhanger: 'Celeste Aurelia steps down from the dais holding a sealed silver summons envelope with Kaito’s name on it.',
      activeThreads: ['Meet Celeste after the ceremony', 'Survive dorm placement and first duel'],
      savedExcerpts: [],
      bgmMood: 'tranquil-academy',
      createdAt: now,
      updatedAt: now,
    },
  ];

  return { story, episodes };
}

export function createNeonShinjukuZero(): { story: Story; episodes: EpisodeRecord[] } {
  const now = new Date().toISOString();
  const storyId = createId('story');

  const story: Story = {
    id: storyId,
    blueprint: {
      title: 'Neon Shinjuku Zero',
      genre: 'Solarpunk-Cyberpunk Anime / Urban Psychic RPG',
      tone: 'Stylish, fast-paced anime thriller with heartfelt found-family camaraderie and razor-sharp urban mysteries',
      visualStyle:
        'Clean high-daylight & twilight anime sci-fi (Trigger / Wit Studio crisp palette), glass skybridges, holographic cherry blossoms, cobalt-and-white clean tech aesthetic.',
      premise:
        'In 2089 Tokyo, memories are traded like currency across the Mirage Grid. After a rogue data-angel crashes into your rooftop café, you awaken as a "Zero-Index" diver able to rewrite corrupted memories in real time.',
      powerSystem:
        'Sync-Drive & Mirage Protocols: Divers channel psychic sync ratios (0–100%) to materialize hard-light gear and dive into living memoryscapes.',
      openingIntro: `Sunlight glints off Shinjuku’s stacked glass monorails as holographic koi swim lazily between skyscrapers. On your quiet sixth-floor rooftop café, the espresso machine hisses—right before a streak of cyan light shatters your skylight and lands neatly in a spare booth.\n\nA girl in a pristine white courier jacket looks up, clutching a glowing crystal drive. "You’re the Zero-Index, right? Good. Three corporate Strike Teams are thirty seconds from the elevator—and I just uploaded their boss’s secret into your head."`,
      outputLanguage: 'English',
      narrativePov: '2nd Person ("You")',
      responseLength: 'Balanced Light Novel (3–5 vivid paragraphs + dialogue)',
      bgmPreset: 'battle-tension',
    },
    currentEpisode: 1,
    sceneTitle: 'Episode 1: Espresso & Overclock',
    location: 'Shinjuku Skyward Sector 4 — Rooftop Café "Halcyon"',
    threatLevel: 'Elevated (30 Seconds to Contact)',
    protagonist: {
      name: 'Sora Tachibana',
      title: 'Zero-Index Diver',
      level: 1,
      stats: { STR: 12, DEX: 17, CON: 13, INT: 16, WIS: 14, CHA: 15, LCK: 15 },
      abilities: [
        {
          id: createId('ab'),
          name: 'Mirage Overclock',
          tier: 'Protocol S',
          description: 'Accelerate perception by 4x for 5 seconds and highlight wireless security nodes.',
          cost: '20% Sync',
        },
        {
          id: createId('ab'),
          name: 'Memory Splicer',
          tier: 'Zero-Index Unique',
          description: 'Inspect or gently untangle corrupted neural imprints on contact.',
          cost: '25% Sync',
        },
      ],
      passiveTraits: ['Untraceable Biometric ID', 'Barista’s Steady Hands'],
      hud: {
        hp: 95,
        maxHp: 95,
        energyLabel: 'Sync Charge',
        energyValue: '100%',
        mood: 'Kinetic & Stylish',
        weather: 'Crisp Skylight Sun',
        timeOfDay: 'Late Afternoon',
      },
      inventory: [
        {
          id: createId('inv'),
          name: 'Aegis Prism Drive (Encrypted)',
          quantity: 1,
          category: 'Key Item',
          description: 'Warm cyan crystal containing high-level corporate memory logs.',
          equipped: false,
        },
      ],
    },
    characters: [
      {
        id: createId('char'),
        name: 'Mina "Koi" Hoshino',
        role: 'Rogue Data-Courier',
        faction: 'Free-Net Runners',
        affinity: 35,
        status: 'Catching her breath in Booth 3',
        archetype: 'Chaotic-Good Street Genius',
        speechStyle: 'Fast, upbeat, peppers sentences with runner slang.',
        secret: 'She actually recognized Sora from an erased childhood memory.',
        notes: 'Brought corporate heat straight to the café—and a way to change Tokyo forever.',
        memories: ['Trusted Sora with the Aegis Prism Drive without hesitation.'],
      },
    ],
    factions: [
      {
        id: createId('fac'),
        name: 'Free-Net Runners',
        reputation: 30,
        stance: 'Allied',
        notes: 'Underground couriers fighting memory monopolies.',
      },
      {
        id: createId('fac'),
        name: 'Helios Megacorp Security',
        reputation: -40,
        stance: 'Hunting',
        notes: 'Elite private strike teams currently riding the elevator up.',
      },
    ],
    codex: [
      {
        id: createId('codex'),
        category: 'Lore',
        title: 'The Mirage Grid',
        summary: 'Tokyo’s luminous AR-neural backbone where citizens store skills, art, and memories.',
        keywords: ['Mirage', 'Grid', 'Sync', 'Drive'],
        pinned: true,
      },
    ],
    worldMemories: [
      {
        id: createId('mem'),
        title: 'Skylight Crash-Landing',
        choice: 'Sheltered Mina Hoshino when she crashed into Café Halcyon.',
        consequence: 'Helios Strike Teams have flagged the rooftop; Mina owes you a massive favor.',
        episode: 1,
        pinned: true,
      },
    ],
    slashCommands: cloneDefaultCommands(),
    createdAt: now,
    updatedAt: now,
  };

  const episodes: EpisodeRecord[] = [
    {
      id: createId('ep'),
      episodeNumber: 1,
      title: 'Espresso & Overclock',
      summary: 'Rogue courier Mina crashes into Sora’s rooftop café carrying an encrypted Helios memory drive with strike teams seconds away.',
      keyChoices: ['Received the Aegis Prism Drive'],
      cliffhanger: 'The elevator chime dings on Floor 6 as three white-armored visors flare to life.',
      activeThreads: ['Escape or outsmart the Helios Strike Team', 'Decrypt the memory uploaded into Sora’s mind'],
      savedExcerpts: [],
      bgmMood: 'battle-tension',
      createdAt: now,
      updatedAt: now,
    },
  ];

  return { story, episodes };
}

export function createBlankStory(title = 'Untitled Light Novel RPG'): {
  story: Story;
  episodes: EpisodeRecord[];
} {
  const now = new Date().toISOString();
  const story: Story = {
    id: createId('story'),
    blueprint: {
      title,
      genre: 'Anime Fantasy / Isekai RPG',
      tone: 'Bright, engaging light-novel pacing with vivid character chemistry',
      visualStyle:
        'Bright, luminous anime light-novel illustration style with warm daylight palettes, clean linework, and expressive characters.',
      premise: 'Describe your core hook, setting, and what makes the protagonist extraordinary.',
      powerSystem: 'Define how magic, skills, authorities, or technology work in this world.',
      openingIntro: 'Write the opening scene that launches Episode 1...',
      outputLanguage: 'English',
      narrativePov: '2nd Person ("You")',
      responseLength: 'Balanced Light Novel (3–5 vivid paragraphs + dialogue)',
      bgmPreset: 'tranquil-academy',
    },
    currentEpisode: 1,
    sceneTitle: 'Episode 1: Opening Scene',
    location: 'Starting Crossroads',
    threatLevel: 'Calm',
    protagonist: {
      name: 'Protagonist',
      title: 'Wanderer',
      level: 1,
      stats: { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10, LCK: 10 },
      abilities: [],
      passiveTraits: [],
      hud: {
        hp: 100,
        maxHp: 100,
        energyLabel: 'Mana',
        energyValue: '100 / 100',
        mood: 'Curious',
        weather: 'Clear',
        timeOfDay: 'Morning',
      },
      inventory: [],
    },
    characters: [],
    factions: [],
    codex: [],
    worldMemories: [],
    slashCommands: cloneDefaultCommands(),
    createdAt: now,
    updatedAt: now,
  };

  return { story, episodes: [] };
}

export const STARTER_TEMPLATES: StarterTemplateBundle[] = [
  {
    key: 'sovereign-of-the-void',
    name: 'Sovereign of the Void',
    tagline: 'White Void awakening + 5 MAX-Tier Authorities in the sky-realm of Aethelgard.',
    genre: 'Cosmic Isekai RPG',
    badge: 'Featured Starter',
    create: createSovereignOfTheVoid,
  },
  {
    key: 'academy-shattered-crowns',
    name: 'Academy of Shattered Crowns',
    tagline: 'Rank-Zero magic academy intrigue, Null-Code spell rewriting, and noble rivals.',
    genre: 'Magic Academy Isekai',
    badge: 'Isekai Zero Style',
    create: createAcademyOfShatteredCrowns,
  },
  {
    key: 'neon-shinjuku-zero',
    name: 'Neon Shinjuku Zero',
    tagline: '2089 solarpunk-cyberpunk Tokyo memory diving and rogue data-couriers.',
    genre: 'Urban Sci-Fi Anime',
    badge: 'OOC Action Style',
    create: createNeonShinjukuZero,
  },
];
