import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Dices,
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  UserPlus,
  Wand2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_SLASH_COMMANDS } from '../../data/defaultCommands';
import { buildDeepWorldPackForVibe } from '../../data/worldbuildingTemplate';
import { compileStoryPrompt } from '../../engine/promptCompiler';
import {
  calcD20Modifier,
  createId,
  formatModifier,
  type CharacterRelation,
  type EpisodeRecord,
  type StatBlock,
  type Story,
} from '../../types/story';

interface WorldVibePreset {
  id: string;
  label: string;
  badge: string;
  genre: string;
  tone: string;
  visualStyle: string;
  powerSystem: string;
  bgmPreset: string;
  defaultLocation: string;
  defaultThreat: string;
  energyLabel: string;
  sampleTitles: string[];
  samplePremise: string;
  sampleSkillName: string;
  sampleSkillTier: string;
  sampleSkillDesc: string;
  sampleItem: string;
  sampleCodexTitle: string;
  sampleCodexSummary: string;
}

const WORLD_VIBES: WorldVibePreset[] = [
  {
    id: 'isekai-sovereign',
    label: 'Isekai Sovereign Fantasy',
    badge: 'High Fantasy',
    genre: 'Isekai / High Fantasy Light Novel / Cosmic RPG',
    tone: 'Cinematic, mythic-yet-witty light novel pacing with sharp emotional beats and earned power fantasy',
    visualStyle:
      'Luminous Japanese light-novel & theatrical anime aesthetic, crisp alabaster and sky-gold daylight palette, clean cel-shaded linework, expressive anime eyes, radiant atmospheric bloom.',
    powerSystem:
      'Authority & Resonance System: Mortals wield Tier I–IX Aura or Mana Arts, while Sovereign Authorities rewrite conceptual laws at the cost of subtle World Causality ripples.',
    bgmPreset: 'white-void',
    defaultLocation: 'Skyport Valen — Sunlit Arrival Plaza',
    defaultThreat: 'Calm (Sanctuary)',
    energyLabel: 'Void Resonance',
    sampleTitles: [
      'Chronicles of the Astral Crown',
      'Heir to the Seventh Horizon',
      'The Quiet Sovereign of Skyfall',
      'Starlight Covenant: Irregular Zero',
    ],
    samplePremise:
      'Summoned across a shimmering celestial rift into a sky-bound realm of floating citadels, you awaken with an impossible Authority that the ancient thrones fear—and must decide who deserves to inherit a fracturing world.',
    sampleSkillName: 'Aegis of Unwritten Law',
    sampleSkillTier: 'MAX-Tier Authority',
    sampleSkillDesc:
      'Temporarily rewrite one local rule of magic or gravity within 25 meters, turning lethal ambushes into dazzling counter-strikes.',
    sampleItem: 'Astral Signet Compass',
    sampleCodexTitle: 'The Seven Sky-Thrones',
    sampleCodexSummary:
      'Ancient floating citadels that govern the mana tides of the realm. Three thrones sit empty, sparking a cold war among noble houses and wandering Irregulars.',
  },
  {
    id: 'arcane-academy',
    label: 'Arcane Academy & Intrigue',
    badge: 'Academy RPG',
    genre: 'Magic Academy / Noble Intrigue / Romance Light Novel',
    tone: 'Witty, brisk academy drama blending spell-duels, sunlit courtyard banter, secret societies, and slow-burn romance',
    visualStyle:
      'Crisp pastel daylight anime academy aesthetic, glass-roofed marble corridors, fluttering uniform ribbons, golden-hour sakura petals, expressive character close-ups.',
    powerSystem:
      'Crest & Duel-Weave Magic: Students rank from Copper to Crown-Tier by engraving geometric spell circuits onto their soul crest; hidden Lost Crests break academy rules.',
    bgmPreset: 'sunlit-academy',
    defaultLocation: 'Aurelia Grand Academy — Eastern Belltower Courtyard',
    defaultThreat: 'Low (Social Intrigue)',
    energyLabel: 'Mana Crest',
    sampleTitles: [
      'The Unranked Duelist of Aurelia Academy',
      'Crown of Glass & Sakura',
      'Velvet Grimoire: Class Zero',
      'Transfer Student of the Forbidden Spire',
    ],
    samplePremise:
      'Enrolled at the empire’s most prestigious arcane academy under a suspiciously blank Crest ranking, you uncover a conspiracy hidden beneath the annual Crown Tournament—while catching the eye of the sharpest rivals on campus.',
    sampleSkillName: 'Zero-Circuit Deconstruction',
    sampleSkillTier: 'Lost Crest Art',
    sampleSkillDesc:
      'Read any incoming spell circle at a glance and unravel or redirect its mana weave in half a heartbeat.',
    sampleItem: 'Unmarked Silver Crest Pin',
    sampleCodexTitle: 'The Crown Tournament',
    sampleCodexSummary:
      'A televised inter-house duel festival where the top seven students win unrestricted access to the Vault of First Spells.',
  },
  {
    id: 'cyber-spirit',
    label: 'Cyber-Spirit Urban Fantasy',
    badge: 'Neon Action',
    genre: 'Urban Fantasy / Cyber-Occult Action / Mystery',
    tone: 'Kinetic, stylish modern anime thriller with neon rain reflections, snappy dialogue, and high-stakes paranormal hunts',
    visualStyle:
      'High-clarity neo-Tokyo anime visual style, vibrant cyan holographic signs against twilight skies, sharp motion lines, crisp streetwear silhouettes, luminous spirit flames.',
    powerSystem:
      'Resonance Overclock & Spirit-Code: Exorcist-hackers channel ancestral spirit contracts through neural visors to slice through urban Phantoms invisible to ordinary citizens.',
    bgmPreset: 'boss-aura',
    defaultLocation: 'Shinjuku Ward 9 — Rooftop Monorail Overlook',
    defaultThreat: 'Elevated (Active Anomaly)',
    energyLabel: 'Sync Charge',
    sampleTitles: [
      'Neon Shrine: Signal Zero',
      'Ghostline Exorcist of Ward 9',
      'Midnight Frequency & Crimson Blades',
      'Overclocked Spirit Protocol',
    ],
    samplePremise:
      'When rogue spirit anomalies begin hijacking Tokyo’s transit grid, you awaken a dormant Spirit-Code blade capable of severing digital curses—putting you directly between the secret Bureau and the underground Phantom Syndicate.',
    sampleSkillName: 'Phantom-Cut Overclock',
    sampleSkillTier: 'S-Rank Protocol',
    sampleSkillDesc:
      'Accelerate perception by 10x for three seconds to sever spirit tethers, bullets, and corrupted AR barriers cleanly.',
    sampleItem: 'Custom Dual-Band Spirit Visor',
    sampleCodexTitle: 'The Midnight Frequency',
    sampleCodexSummary:
      'An unlogged 00:00 radio band that broadcasts right before a high-tier Phantom breach tears open inside a crowded train station.',
  },
  {
    id: 'cozy-romance',
    label: 'Cozy Slice-of-Life & Romance',
    badge: 'Heartwarming',
    genre: 'Slice-of-Life / Slow-Burn Romance / Coastal Light Novel',
    tone: 'Warm, sparkling, emotionally resonant everyday comedy with sunlit seaside scenery, lingering glances, and gentle character growth',
    visualStyle:
      'Soft watercolor-and-cel daylight anime film style, turquoise coastal skies, warm café woodgrain, drifting clouds, sparkling afternoon sunlight.',
    powerSystem:
      'Heart & Craft Resonance: No combat stats required—instead, creative skill, empathy, timing, and heartfelt choices unlock unforgettable memories and festival milestones.',
    bgmPreset: 'twilight-sanctuary',
    defaultLocation: 'Harborview Bookshop & Seaside Café',
    defaultThreat: 'Peaceful (Everyday Life)',
    energyLabel: 'Inspiration',
    sampleTitles: [
      'Summer Letters Above the Sea',
      'The Café Where Tomorrow Waits',
      'Golden Hour on Platform Four',
      'Notes From a Quiet Coastal Town',
    ],
    samplePremise:
      'Inheriting your grandmother’s sunlit hillside café and secondhand bookshop overlooking the bay, you spend an unforgettable season restoring the shop, hosting neighborhood festivals, and untangling the unspoken feelings of the regulars who keep returning.',
    sampleSkillName: 'Heartfelt Intuition',
    sampleSkillTier: 'Signature Charm',
    sampleSkillDesc:
      'Notice the subtle unspoken feeling behind someone’s smile and know the exact gesture, drink, or words that brighten their day.',
    sampleItem: 'Grandmother’s Brass Café Bell',
    sampleCodexTitle: 'The Lantern Pier Festival',
    sampleCodexSummary:
      'A beloved end-of-summer tradition where townsfolk float handwritten wishes across the bay at dusk.',
  },
  {
    id: 'dark-ascension',
    label: 'Dark Ascension & Cultivation',
    badge: 'High Stakes',
    genre: 'Progression Fantasy / Xianxia / Dark Ascension',
    tone: 'Atmospheric, high-stakes progression epic with ruthless sect politics, ancient relics, breathtaking breakthroughs, and fiercely earned loyalty',
    visualStyle:
      'Crisp ink-wash and luminous jade-gold donghua/anime aesthetic, misty mountain peaks, radiant sword-qi ribbons, dramatic cloud-sea horizons.',
    powerSystem:
      'Nine-Realm Qi & Dao Ascension: Cultivators refine meridians from Mortal Foundation through Nascent Sovereign, comprehending Elemental Daos and forging Spirit Weapons.',
    bgmPreset: 'boss-aura',
    defaultLocation: 'Cloud-Split Ridge — Outer Sect Cliffside',
    defaultThreat: 'High (Rival Sects Watching)',
    energyLabel: 'Astral Qi',
    sampleTitles: [
      'Ashes of the Immortal Lotus',
      'Sword of the Broken Meridian',
      'Nine Heavens Against Fate',
      'The Unbound Dao Sovereign',
    ],
    samplePremise:
      'Cast out from a prestigious sword sect with a shattered core, you discover an ancient starlight manual etched inside a forgotten cliff shrine—sparking a meteoric climb that shakes the Nine Realms.',
    sampleSkillName: 'Star-Devouring Sword Intent',
    sampleSkillTier: 'Forbidden Dao Art',
    sampleSkillDesc:
      'Condense ambient starlight and hostile Qi into an unstoppable crescent slash that shatters barrier talismans.',
    sampleItem: 'Cracked Jade Star-Manual',
    sampleCodexTitle: 'The Shattered Meridian Trial',
    sampleCodexSummary:
      'Every century, the sealed Immortal Ruin opens for seven days; outer disciples who survive emerge with priceless relics or vanish forever.',
  },
  {
    id: 'starfarer-opera',
    label: 'Sci-Fi Starfarer Opera',
    badge: 'Space Epic',
    genre: 'Sci-Fi Space Opera / Mecha & Psionics / Adventure',
    tone: 'Sweeping, adventurous anime space-opera energy with starship crew camaraderie, orbital diplomacy, and daring hyperlane leaps',
    visualStyle:
      'Bright retro-futuristic cel anime aesthetic, gleaming white starship hulls, iridescent nebulae, crisp cockpit HUD glow, heroic character framing.',
    powerSystem:
      'Psionic Resonance & Frame Sync: Pilots link neural wavelengths with bespoke Orbital Frames and ancient Star-Relics left by vanished precursors.',
    bgmPreset: 'white-void',
    defaultLocation: 'Orbital Station Halcyon — Docking Bay 7',
    defaultThreat: 'Moderate (Border Patrol Alert)',
    energyLabel: 'Frame Sync',
    sampleTitles: [
      'Starlight Drifters of Sector Nine',
      'Valkyrie Frame: Horizon Zero',
      'The Last Navigator of Halcyon',
      'Crown Beyond the Nebula',
    ],
    samplePremise:
      'As the newly minted captain of a sleek relic-class corvette with a mysterious AI core, you chart uncharted hyperlanes between rival star-kingdoms while outrunning an imperial fleet hunting your ship’s secret.',
    sampleSkillName: 'Quantum Slipstream Drift',
    sampleSkillTier: 'Ace Pilot Art',
    sampleSkillDesc:
      'Predict micro-gravity vectors three seconds ahead to pull off impossible zero-G maneuvers and pinpoint railgun shots.',
    sampleItem: 'Precursor Star-Chart Key',
    sampleCodexTitle: 'The Silent Hyperlane',
    sampleCodexSummary:
      'A forbidden jump corridor charted 300 years ago that leads straight to the lost capital of the First Starfarers.',
  },
];

const STAT_ARCHETYPES: { id: string; label: string; desc: string; stats: StatBlock }[] = [
  {
    id: 'balanced',
    label: 'Balanced Hero',
    desc: 'Versatile all-rounder',
    stats: { STR: 14, DEX: 15, CON: 14, INT: 15, WIS: 14, CHA: 15, LCK: 14 },
  },
  {
    id: 'strategist',
    label: 'Arcane Strategist',
    desc: 'Genius tactician & caster',
    stats: { STR: 10, DEX: 13, CON: 12, INT: 18, WIS: 17, CHA: 15, LCK: 14 },
  },
  {
    id: 'duelist',
    label: 'Shadow Duelist',
    desc: 'Blinding speed & precision',
    stats: { STR: 15, DEX: 18, CON: 14, INT: 13, WIS: 14, CHA: 13, LCK: 15 },
  },
  {
    id: 'sovereign',
    label: 'Charismatic Sovereign',
    desc: 'Commanding aura & diplomacy',
    stats: { STR: 13, DEX: 14, CON: 14, INT: 16, WIS: 15, CHA: 18, LCK: 15 },
  },
  {
    id: 'wildcard',
    label: 'Lucky Wildcard',
    desc: 'Chaos & miracle rolls',
    stats: { STR: 12, DEX: 16, CON: 13, INT: 14, WIS: 13, CHA: 16, LCK: 19 },
  },
];

interface StarterNpcDraft {
  id: string;
  name: string;
  role: string;
  archetype: string;
  faction: string;
  affinity: number;
  speechStyle: string;
  secret: string;
}

const NPC_ARCHETYPE_PRESETS: Omit<StarterNpcDraft, 'id'>[] = [
  {
    name: 'Lyra Vance',
    role: 'Sharptongued Duelist Rival',
    archetype: 'Tsundere Rival',
    faction: 'Vanguard Order',
    affinity: 15,
    speechStyle: 'Crisp, proud, hides genuine concern behind competitive banter',
    secret: 'Secretly saved the protagonist’s dossier from being erased by her superiors.',
  },
  {
    name: 'Seraphina Claire',
    role: 'Oathbound Guardian Knight',
    archetype: 'Loyal Knight',
    faction: 'Silver Crest Guard',
    affinity: 55,
    speechStyle: 'Formal, warm, fiercely earnest in moments of danger',
    secret: 'Her family sword resonates specifically with the protagonist’s hidden power.',
  },
  {
    name: 'Kaelen Thorne',
    role: 'Smiling Information Broker',
    archetype: 'Mysterious Mentor',
    faction: 'Independent',
    affinity: 25,
    speechStyle: 'Playful riddles, calm baritone, always one step ahead',
    secret: 'Knows the true origin of the realm’s crisis from an earlier timeline.',
  },
  {
    name: 'Hana Morita',
    role: 'Warmhearted Childhood Friend',
    archetype: 'Childhood Friend',
    faction: 'Home District',
    affinity: 70,
    speechStyle: 'Bright, teasing, effortlessly observant of your mood',
    secret: 'Has kept a promise from five years ago that she’s waiting for the right night to reveal.',
  },
  {
    name: 'Lord Cassian Vex',
    role: 'Charismatic Scheming Heir',
    archetype: 'Enigmatic Antagonist',
    faction: 'Obsidian Directorate',
    affinity: -35,
    speechStyle: 'Polite, theatrical, razor-sharp compliments laced with subtle threats',
    secret: 'Actually wants to recruit you to overthrow an even darker power above him.',
  },
];

interface StoryWizardModalProps {
  onClose: () => void;
  onCreateStory: (story: Story, episodes: EpisodeRecord[], copyPrompt: boolean) => Promise<void>;
}

export function StoryWizardModal({ onClose, onCreateStory }: StoryWizardModalProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [vibeId, setVibeId] = useState<string>(WORLD_VIBES[0].id);
  const currentVibe = WORLD_VIBES.find((v) => v.id === vibeId) ?? WORLD_VIBES[0];

  // Step 1
  const [title, setTitle] = useState(currentVibe.sampleTitles[0]);
  const [titleIdx, setTitleIdx] = useState(0);
  const [outputLanguage, setOutputLanguage] = useState('English');
  const [narrativePov, setNarrativePov] = useState('2nd Person ("You")');
  const [premise, setPremise] = useState(currentVibe.samplePremise);

  // Step 2
  const [protagName, setProtagName] = useState('Ren Arclight');
  const [protagTitle, setProtagTitle] = useState('Irregular Challenger');
  const [protagAppearance, setProtagAppearance] = useState(
    'Sharp eyes that catch faint starlight, sleek travel coat, calm confident posture'
  );
  const [archetypeId, setArchetypeId] = useState('balanced');
  const [stats, setStats] = useState<StatBlock>({ ...STAT_ARCHETYPES[0].stats });
  const [skillName, setSkillName] = useState(currentVibe.sampleSkillName);
  const [skillTier, setSkillTier] = useState(currentVibe.sampleSkillTier);
  const [skillDesc, setSkillDesc] = useState(currentVibe.sampleSkillDesc);
  const [starterItem, setStarterItem] = useState(currentVibe.sampleItem);

  // Step 3
  const [location, setLocation] = useState(currentVibe.defaultLocation);
  const [npcs, setNpcs] = useState<StarterNpcDraft[]>([
    { id: createId('npc'), ...NPC_ARCHETYPE_PRESETS[0] },
    { id: createId('npc'), ...NPC_ARCHETYPE_PRESETS[2] },
  ]);
  const [openingIntro, setOpeningIntro] = useState('');
  const [enableDeepCodex, setEnableDeepCodex] = useState(true);

  const [submitting, setSubmitting] = useState(false);

  const buildDefaultIntro = (
    vibe: WorldVibePreset,
    loc: string,
    hero: string,
    power: string,
    cast: StarterNpcDraft[]
  ) => {
    const leadNpc = cast[0];
    const castLine = leadNpc
      ? `\n\nAcross the way, ${leadNpc.name} (${leadNpc.role}) watches you with an unreadable gleam, stepping forward as the first spark of destiny catches fire.`
      : '';
    return `A vivid ${vibe.badge.toLowerCase()} horizon opens across ${loc}, illuminating the quiet moment right before everything changes. You—${hero || 'the protagonist'}—feel the faint, unmistakable hum of ${power || 'your hidden power'} answering your heartbeat.${castLine}\n\nWhat do you do first?`;
  };

  const applyVibe = (preset: WorldVibePreset) => {
    setVibeId(preset.id);
    setTitle(preset.sampleTitles[0]);
    setTitleIdx(0);
    setPremise(preset.samplePremise);
    setSkillName(preset.sampleSkillName);
    setSkillTier(preset.sampleSkillTier);
    setSkillDesc(preset.sampleSkillDesc);
    setStarterItem(preset.sampleItem);
    setLocation(preset.defaultLocation);
    setOpeningIntro('');
  };

  const cycleTitle = () => {
    const nextIdx = (titleIdx + 1) % currentVibe.sampleTitles.length;
    setTitleIdx(nextIdx);
    setTitle(currentVibe.sampleTitles[nextIdx]);
  };

  const applyStatArchetype = (id: string) => {
    const found = STAT_ARCHETYPES.find((a) => a.id === id);
    if (!found) return;
    setArchetypeId(id);
    setStats({ ...found.stats });
  };

  const addNpcFromPreset = (preset: Omit<StarterNpcDraft, 'id'>) => {
    if (npcs.length >= 4) return;
    setNpcs((prev) => [...prev, { id: createId('npc'), ...preset }]);
  };

  const updateNpc = (id: string, patch: Partial<StarterNpcDraft>) => {
    setNpcs((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  };

  const removeNpc = (id: string) => {
    setNpcs((prev) => prev.filter((n) => n.id !== id));
  };

  const effectiveIntro =
    openingIntro.trim() ||
    buildDefaultIntro(currentVibe, location, protagName, skillName, npcs);

  const assembleStoryBundle = (): { story: Story; episodes: EpisodeRecord[] } => {
    const now = new Date().toISOString();
    const storyId = createId('story');
    const cleanTitle = title.trim() || currentVibe.sampleTitles[0];

    const characters: CharacterRelation[] = npcs
      .filter((n) => n.name.trim())
      .map((n) => ({
        id: createId('char'),
        name: n.name.trim(),
        role: n.role.trim() || 'Companion',
        faction: n.faction.trim() || 'Independent',
        affinity: Math.max(-100, Math.min(100, n.affinity)),
        status: 'Active in opening arc',
        notes: `${n.archetype} introduced at ${location.trim() || currentVibe.defaultLocation}.`,
        archetype: n.archetype.trim(),
        speechStyle: n.speechStyle.trim(),
        secret: n.secret.trim(),
        memories: [],
      }));

    const deepPack = enableDeepCodex
      ? buildDeepWorldPackForVibe(
          currentVibe.id,
          location.trim() || currentVibe.defaultLocation,
          skillName.trim() || currentVibe.sampleSkillName,
          protagName.trim() || 'Ren Arclight'
        )
      : null;

    const story: Story = {
      id: storyId,
      blueprint: {
        title: cleanTitle,
        genre: currentVibe.genre,
        tone: currentVibe.tone,
        visualStyle: currentVibe.visualStyle,
        premise: premise.trim() || currentVibe.samplePremise,
        powerSystem: currentVibe.powerSystem,
        openingIntro: effectiveIntro,
        outputLanguage: outputLanguage.trim() || 'English',
        narrativePov,
        responseLength: 'Balanced Light Novel (3–5 vivid paragraphs + dialogue)',
        customSystemRules:
          'Never speak or make major decisions for the protagonist. Keep scenes vivid, sensory, economically grounded (honoring [Economy] denominations & price anchors), and emotionally rich like a prestige anime adaptation.',
        bgmPreset: currentVibe.bgmPreset,
      },
      currentEpisode: 1,
      sceneTitle: `Episode 1: ${cleanTitle}`,
      location: location.trim() || currentVibe.defaultLocation,
      threatLevel: currentVibe.defaultThreat,
      protagonist: {
        name: protagName.trim() || 'Ren Arclight',
        title: protagTitle.trim() || 'Challenger',
        level: 1,
        appearance: protagAppearance.trim(),
        stats: { ...stats },
        abilities: [
          {
            id: createId('ab'),
            name: skillName.trim() || currentVibe.sampleSkillName,
            tier: skillTier.trim() || currentVibe.sampleSkillTier,
            description: skillDesc.trim() || currentVibe.sampleSkillDesc,
            cost: 'Signature',
          },
        ],
        passiveTraits: ['Main Character Resolve (Rises to pivotal moments)'],
        hud: {
          hp: 100,
          maxHp: 100,
          energyLabel: currentVibe.energyLabel,
          energyValue: '100 / 100',
          mood: 'Determined & Curious',
          weather: 'Crisp Daylight',
          timeOfDay: 'Morning',
        },
        inventory: starterItem.trim()
          ? [
              {
                id: createId('inv'),
                name: starterItem.trim(),
                quantity: 1,
                category: 'Key Item',
                description: 'Carried since the start of Episode 1.',
                equipped: true,
              },
            ]
          : [],
      },
      characters,
      factions: deepPack ? deepPack.factions : [],
      codex: deepPack
        ? deepPack.codex
        : [
            {
              id: createId('codex'),
              category: 'Lore',
              title: currentVibe.sampleCodexTitle,
              summary: currentVibe.sampleCodexSummary,
              keywords: currentVibe.sampleCodexTitle
                .toLowerCase()
                .split(/\s+/)
                .filter((w) => w.length > 3),
              pinned: true,
            },
          ],
      worldMemories: [],
      slashCommands: DEFAULT_SLASH_COMMANDS.map((cmd) => ({ ...cmd })),
      createdAt: now,
      updatedAt: now,
    };

    const episodes: EpisodeRecord[] = [
      {
        id: createId('ep'),
        episodeNumber: 1,
        title: `Episode 1: ${cleanTitle}`,
        summary: `Opening chapter set at ${story.location}. ${story.protagonist.name} begins their journey wielding ${story.protagonist.abilities[0]?.name ?? 'a hidden talent'}.`,
        keyChoices: [],
        cliffhanger: 'The first fateful step awaits.',
        activeThreads: [`Explore ${story.location} and meet the opening cast`],
        savedExcerpts: [],
        createdAt: now,
        updatedAt: now,
      },
    ];

    return { story, episodes };
  };

  const handleFinish = async (copyPrompt: boolean) => {
    setSubmitting(true);
    try {
      const { story, episodes } = assembleStoryBundle();
      if (copyPrompt) {
        const prompt = compileStoryPrompt(story, episodes, {
          mode: 'launch',
          targetAi: 'universal',
          codexMode: 'all',
        });
        try {
          await navigator.clipboard.writeText(prompt);
        } catch {
          // Clipboard may fail in restricted contexts; story still creates cleanly
        }
      }
      await onCreateStory(story, episodes, copyPrompt);
    } finally {
      setSubmitting(false);
    }
  };

  const stepMeta = [
    { num: 1 as const, label: 'World Vibe' },
    { num: 2 as const, label: 'Hero & Power' },
    { num: 3 as const, label: 'Cast & Hook' },
    { num: 4 as const, label: 'Launch' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-2.5 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-indigo-600 via-sky-600 to-cyan-500 px-5 py-4 text-white sm:px-6 sm:py-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wizard"
            className="absolute right-4 top-4 rounded-xl p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold backdrop-blur-xs">
            <Wand2 className="h-3.5 w-3.5" />
            Guided New-Story Wizard · Step {step} of 4
          </div>
          <h2 className="mt-2 font-display text-lg font-extrabold sm:text-xl">
            {step === 1 && 'Choose Your World Vibe & Premise'}
            {step === 2 && 'Forge Your Protagonist & Signature Power'}
            {step === 3 && 'Assemble Your Starting Cast & Opening Hook'}
            {step === 4 && 'Ready to Launch Your New World!'}
          </h2>

          {/* Stepper Pills */}
          <div className="mt-3.5 grid grid-cols-4 gap-1.5">
            {stepMeta.map((s) => (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition ${
                  step === s.num
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : step > s.num
                    ? 'bg-white/25 text-white hover:bg-white/35'
                    : 'bg-white/10 text-white/75 hover:bg-white/20'
                }`}
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-current/15 text-[10px]">
                  {step > s.num ? <Check className="h-2.5 w-2.5" /> : s.num}
                </span>
                <span className="truncate hidden sm:inline">{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Step Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* STEP 1: World Vibe */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  1. Pick a World Vibe (Auto-fills style, power system &amp; BGM)
                </label>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {WORLD_VIBES.map((vibe) => {
                    const active = vibe.id === vibeId;
                    return (
                      <button
                        key={vibe.id}
                        type="button"
                        onClick={() => applyVibe(vibe)}
                        className={`rounded-2xl border p-3 text-left transition ${
                          active
                            ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-100'
                            : 'border-stone-200 bg-[#FAF9F6] hover:border-indigo-200 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-indigo-100">
                            {vibe.badge}
                          </span>
                          {active && <Check className="h-4 w-4 text-indigo-600" />}
                        </div>
                        <div className="mt-1.5 font-display text-sm font-bold text-slate-900">
                          {vibe.label}
                        </div>
                        <div className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                          {vibe.genre}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">Story Title</label>
                    <button
                      type="button"
                      onClick={cycleTitle}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50"
                    >
                      <Sparkles className="h-3 w-3" />
                      Suggest Another Title
                    </button>
                  </div>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter your story title..."
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Narrative POV
                  </label>
                  <select
                    value={narrativePov}
                    onChange={(e) => setNarrativePov(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
                  >
                    <option value='2nd Person ("You")'>2nd Person (&quot;You&quot; — Immersive RPG)</option>
                    <option value='1st Person ("I")'>1st Person (&quot;I&quot; — Light Novel Style)</option>
                    <option value="3rd Person Limited">3rd Person Limited (Epic Novel)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Output Language
                  </label>
                  <input
                    type="text"
                    value={outputLanguage}
                    onChange={(e) => setOutputLanguage(e.target.value)}
                    placeholder="English, Japanese, Sinhala..."
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Core Premise
                  </label>
                  <textarea
                    rows={3}
                    value={premise}
                    onChange={(e) => setPremise(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 text-xs leading-relaxed text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Protagonist & Signature Power */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Protagonist Name
                  </label>
                  <input
                    type="text"
                    value={protagName}
                    onChange={(e) => setProtagName(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Title / Archetype
                  </label>
                  <input
                    type="text"
                    value={protagTitle}
                    onChange={(e) => setProtagTitle(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Appearance (Used for Anime / Manga Visual Consistency)
                  </label>
                  <input
                    type="text"
                    value={protagAppearance}
                    onChange={(e) => setProtagAppearance(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Stat Archetype Picker */}
              <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Dices className="h-4 w-4 text-indigo-600" />
                    d20 Stat Preset
                  </span>
                  <span className="text-[11px] text-slate-500">Tap a preset or fine-tune values</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STAT_ARCHETYPES.map((arch) => (
                    <button
                      key={arch.id}
                      type="button"
                      onClick={() => applyStatArchetype(arch.id)}
                      className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                        archetypeId === arch.id
                          ? 'border-indigo-500 bg-indigo-600 text-white'
                          : 'border-stone-200 bg-white text-slate-700 hover:border-indigo-200'
                      }`}
                    >
                      {arch.label}
                    </button>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {Object.entries(stats).map(([key, val]) => (
                    <div
                      key={key}
                      className="rounded-xl border border-stone-200 bg-white p-2 text-center"
                    >
                      <div className="text-[10px] font-bold uppercase text-slate-500">{key}</div>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={val}
                        onChange={(e) =>
                          setStats((prev) => ({
                            ...prev,
                            [key]: Math.max(1, Math.min(30, Number(e.target.value) || 10)),
                          }))
                        }
                        className="mt-0.5 w-full text-center font-display text-sm font-extrabold text-slate-900 focus:outline-none"
                      />
                      <div className="text-[10px] font-semibold text-indigo-600">
                        {formatModifier(calcD20Modifier(val))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Signature Ability + Starter Item */}
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
                <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-indigo-950">
                  <Shield className="h-4 w-4 text-indigo-600" />
                  Signature Authority / Cheat Skill
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Skill Name
                    </label>
                    <input
                      type="text"
                      value={skillName}
                      onChange={(e) => setSkillName(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Rank / Tier
                    </label>
                    <input
                      type="text"
                      value={skillTier}
                      onChange={(e) => setSkillTier(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      What It Does
                    </label>
                    <textarea
                      rows={2}
                      value={skillDesc}
                      onChange={(e) => setSkillDesc(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Starter Key Item (Optional)
                    </label>
                    <input
                      type="text"
                      value={starterItem}
                      onChange={(e) => setStarterItem(e.target.value)}
                      placeholder="e.g., Astral Signet Compass"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Starting Cast & Opening Hook */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Starting Cast ({npcs.length}/4) — Tap an archetype to add
                  </label>
                </div>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {NPC_ARCHETYPE_PRESETS.map((preset) => (
                    <button
                      key={preset.archetype}
                      type="button"
                      disabled={npcs.length >= 4}
                      onClick={() => addNpcFromPreset(preset)}
                      className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-600 hover:text-white disabled:opacity-40"
                    >
                      <Plus className="h-3 w-3" />
                      {preset.archetype}
                    </button>
                  ))}
                </div>

                {npcs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-stone-300 bg-[#FAF9F6] p-4 text-center text-xs text-slate-500">
                    <UserPlus className="mx-auto mb-1 h-4 w-4 text-slate-400" />
                    No starter NPCs yet — tap an archetype chip above or leave empty to let the AI
                    introduce characters organically!
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {npcs.map((npc) => (
                      <div
                        key={npc.id}
                        className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3"
                      >
                        <div className="grid gap-2 sm:grid-cols-12 sm:items-center">
                          <input
                            type="text"
                            value={npc.name}
                            onChange={(e) => updateNpc(npc.id, { name: e.target.value })}
                            placeholder="Name"
                            className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 sm:col-span-3"
                          />
                          <input
                            type="text"
                            value={npc.role}
                            onChange={(e) => updateNpc(npc.id, { role: e.target.value })}
                            placeholder="Role"
                            className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 sm:col-span-4"
                          />
                          <div className="flex items-center gap-1.5 sm:col-span-4">
                            <span className="shrink-0 text-[10px] font-semibold text-slate-500">
                              Affinity
                            </span>
                            <input
                              type="range"
                              min={-100}
                              max={100}
                              step={5}
                              value={npc.affinity}
                              onChange={(e) =>
                                updateNpc(npc.id, { affinity: Number(e.target.value) })
                              }
                              className="w-full accent-indigo-600"
                            />
                            <span className="w-9 shrink-0 text-right font-mono text-[11px] font-bold text-indigo-700">
                              {npc.affinity > 0 ? `+${npc.affinity}` : npc.affinity}
                            </span>
                          </div>
                          <div className="flex justify-end sm:col-span-1">
                            <button
                              type="button"
                              onClick={() => removeNpc(npc.id)}
                              title="Remove character"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={npc.secret}
                          onChange={(e) => updateNpc(npc.id, { secret: e.target.value })}
                          placeholder="Hidden GM secret (optional)..."
                          className="mt-2 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Location & Opening Scene */}
              <div className="space-y-3 border-t border-stone-100 pt-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Starting Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Episode 1 Opening Hook
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setOpeningIntro(
                          buildDefaultIntro(currentVibe, location, protagName, skillName, npcs)
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Auto-Draft From Choices
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={effectiveIntro}
                    onChange={(e) => setOpeningIntro(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-xs leading-relaxed text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Review & Launch */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 via-white to-sky-50/70 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    {currentVibe.badge}
                  </span>
                  <span className="text-xs font-semibold text-sky-700">{narrativePov}</span>
                  <span className="text-xs text-slate-500">· {outputLanguage}</span>
                </div>
                <h3 className="mt-2 font-display text-xl font-extrabold text-slate-900">
                  {title.trim() || currentVibe.sampleTitles[0]}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{premise}</p>

                <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl border border-stone-200 bg-white p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Protagonist</div>
                    <div className="mt-0.5 text-xs font-bold text-slate-900">{protagName}</div>
                    <div className="text-[11px] text-slate-500">{protagTitle}</div>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-white p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      Signature Power
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-indigo-700">{skillName}</div>
                    <div className="text-[11px] text-slate-500">{skillTier}</div>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-white p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      Starting Setup
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-slate-900">
                      {npcs.length} NPCs · {enableDeepCodex ? '12 Codex · 3 Factions' : '1 Lore Card'}
                    </div>
                    <div className="truncate text-[11px] text-slate-500">{location}</div>
                  </div>
                </div>

                {/* Deep Worldbuilding Pack Toggle */}
                <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-indigo-200 bg-white/90 p-3.5">
                  <input
                    type="checkbox"
                    checked={enableDeepCodex}
                    onChange={(e) => setEnableDeepCodex(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-indigo-600"
                  />
                  <div>
                    <div className="text-xs font-bold text-indigo-950">
                      Include Deep Worldbuilding Pack (Recommended — 12 Extensive Codex Cards + 3 Factions)
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                      Auto-populates pinned Power Laws, Economy (currencies, exchange rates, price
                      anchors &amp; loot appraisal tiers), 4 sensory Locations, Politics, Culture,
                      History, Bestiary, Artifacts, Street Rumors, and 3 Factions tailored to{' '}
                      <strong>{currentVibe.label}</strong>.
                    </p>
                  </div>
                </label>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                  Opening Scene Preview
                </div>
                <p className="whitespace-pre-line text-xs leading-relaxed text-slate-600">
                  {effectiveIntro}
                </p>
              </div>

              <p className="text-center text-[11px] text-slate-500">
                Everything can be edited anytime inside the Story Workspace. Pro Proofreading &amp;
                Imaginative Craft rules are enabled automatically.
              </p>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-[#FAF9F6] px-4 py-3.5 sm:px-6">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-stone-50"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Cancel
            </button>
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Next Step
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleFinish(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
              >
                Create &amp; Open Studio
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleFinish(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-sky-700 disabled:opacity-50"
              >
                <Copy className="h-3.5 w-3.5" />
                {submitting ? 'Creating...' : 'Create & Copy Launch Prompt'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
