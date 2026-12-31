import { DEFAULT_SLASH_COMMANDS } from './defaultCommands.js';
import {
  calcD20Modifier,
  createId,
  formatModifier,
  getAffinityLabel,
  type AbilityItem,
  type BookChapter,
  type BookFormat,
  type CharacterRelation,
  type CodexCategory,
  type CodexEntry,
  type EpisodeRecord,
  type FactionReputation,
  type InventoryItem,
  type PlotDirection,
  type SaveSnapshot,
  type SaveSnapshotAbilityInput,
  type SaveSnapshotInventoryInput,
  type Story,
  type WorldMemory,
} from '../types.js';

const VALID_CODEX_CATEGORIES: CodexCategory[] = [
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

function normalizeCodexCategory(raw: string): CodexCategory {
  const match = VALID_CODEX_CATEGORIES.find(
    (cat) => cat.toLowerCase() === raw.trim().toLowerCase()
  );
  return match ?? 'Lore';
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function normalizeAbility(input: SaveSnapshotAbilityInput, existing?: AbilityItem): AbilityItem {
  if (typeof input === 'string') {
    return {
      id: existing?.id ?? createId('ab'),
      name: input.trim(),
      tier: existing?.tier ?? 'Skill',
      description: existing?.description ?? 'Acquired in play.',
      cost: existing?.cost,
    };
  }
  return {
    id: existing?.id ?? createId('ab'),
    name: input.name.trim(),
    tier: input.tier ?? existing?.tier ?? 'Skill',
    description: input.description ?? existing?.description ?? '',
    cost: input.cost ?? existing?.cost,
  };
}

function normalizeInventory(
  input: SaveSnapshotInventoryInput,
  existing?: InventoryItem
): InventoryItem {
  if (typeof input === 'string') {
    return {
      id: existing?.id ?? createId('inv'),
      name: input.trim(),
      quantity: existing?.quantity ?? 1,
      category: existing?.category ?? 'Item',
      description: existing?.description ?? '',
      equipped: existing?.equipped ?? false,
    };
  }
  return {
    id: existing?.id ?? createId('inv'),
    name: input.name.trim(),
    quantity: input.quantity ?? existing?.quantity ?? 1,
    category: input.category ?? existing?.category ?? 'Item',
    description: input.description ?? existing?.description ?? '',
    equipped: input.equipped ?? existing?.equipped ?? false,
  };
}

export interface CreateStoryInput {
  title: string;
  genre: string;
  tone?: string;
  visualStyle?: string;
  premise: string;
  powerSystem: string;
  openingIntro: string;
  outputLanguage?: string;
  narrativePov?: string;
  responseLength?: string;
  customSystemRules?: string;
  bgmPreset?: string;
  sceneTitle?: string;
  location?: string;
  threatLevel?: string;
  protagonist: {
    name: string;
    title?: string;
    level?: number;
    appearance?: string;
    stats?: Record<string, number>;
    hp?: number;
    maxHp?: number;
    energyLabel?: string;
    energyValue?: string;
    mood?: string;
    timeOfDay?: string;
    weather?: string;
    abilities?: SaveSnapshotAbilityInput[];
    passiveTraits?: string[];
    inventory?: SaveSnapshotInventoryInput[];
  };
  characters?: {
    name: string;
    role: string;
    faction?: string;
    affinity?: number;
    status?: string;
    notes?: string;
    archetype?: string;
    speechStyle?: string;
    secret?: string;
    memories?: string[];
  }[];
  factions?: {
    name: string;
    reputation?: number;
    stance?: string;
    notes?: string;
  }[];
  codex?: {
    category?: string;
    title: string;
    summary: string;
    keywords?: string[];
    pinned?: boolean;
  }[];
  worldMemories?: {
    title: string;
    choice: string;
    consequence: string;
  }[];
  episodeOneSummary?: string;
  episodeOneCliffhanger?: string;
  episodeOneActiveThreads?: string[];
}

/**
 * Builds a 100% web-app-compatible Story (plus optional Episode 1 record)
 * directly from an MCP `create_story` call.
 */
export function buildNewStoryFromInput(input: CreateStoryInput): {
  story: Story;
  initialEpisode?: EpisodeRecord;
} {
  const now = new Date().toISOString();
  const storyId = createId('story');
  const maxHp = input.protagonist.maxHp ?? input.protagonist.hp ?? 100;
  const hp = input.protagonist.hp ?? maxHp;

  const defaultStats: Record<string, number> = {
    STR: 12,
    DEX: 12,
    CON: 12,
    INT: 14,
    WIS: 12,
    CHA: 13,
    LCK: 12,
  };

  const story: Story = {
    id: storyId,
    blueprint: {
      title: input.title.trim(),
      genre: input.genre.trim(),
      tone:
        input.tone?.trim() ||
        'Cinematic, bright light-novel pacing with vivid character chemistry and high-stakes turns',
      visualStyle:
        input.visualStyle?.trim() ||
        'Bright, luminous Japanese light-novel & theatrical anime film aesthetic, crisp daylight palette, clean cel-shaded linework, expressive anime eyes.',
      premise: input.premise.trim(),
      powerSystem: input.powerSystem.trim(),
      openingIntro: input.openingIntro.trim(),
      outputLanguage: input.outputLanguage?.trim() || 'English',
      narrativePov: input.narrativePov?.trim() || '2nd Person ("You")',
      responseLength:
        input.responseLength?.trim() || 'Balanced Light Novel (3–5 vivid paragraphs + dialogue)',
      customSystemRules: input.customSystemRules?.trim(),
      bgmPreset: input.bgmPreset?.trim() || 'white-void',
    },
    currentEpisode: 1,
    sceneTitle: input.sceneTitle?.trim() || `Episode 1: ${input.title.trim()}`,
    location: input.location?.trim() || 'Starting Crossroads',
    threatLevel: input.threatLevel?.trim() || 'Calm',
    protagonist: {
      name: input.protagonist.name.trim(),
      title: input.protagonist.title?.trim() || 'Protagonist',
      level: Math.max(1, input.protagonist.level ?? 1),
      appearance: input.protagonist.appearance?.trim(),
      stats:
        input.protagonist.stats && Object.keys(input.protagonist.stats).length > 0
          ? input.protagonist.stats
          : defaultStats,
      abilities: (input.protagonist.abilities ?? []).map((a) => normalizeAbility(a)),
      passiveTraits: input.protagonist.passiveTraits ?? [],
      hud: {
        hp,
        maxHp,
        energyLabel: input.protagonist.energyLabel?.trim() || 'Mana',
        energyValue: input.protagonist.energyValue?.trim() || '100 / 100',
        mood: input.protagonist.mood?.trim() || 'Expectant',
        timeOfDay: input.protagonist.timeOfDay?.trim() || 'Morning',
        weather: input.protagonist.weather?.trim() || 'Clear Sky',
      },
      inventory: (input.protagonist.inventory ?? []).map((i) => normalizeInventory(i)),
    },
    characters: (input.characters ?? []).map((c) => ({
      id: createId('char'),
      name: c.name.trim(),
      role: c.role.trim(),
      faction: c.faction?.trim() || 'Unaffiliated',
      affinity: clamp(c.affinity ?? 0, -100, 100),
      status: c.status?.trim() || 'Active',
      notes: c.notes?.trim() || '',
      archetype: c.archetype?.trim(),
      speechStyle: c.speechStyle?.trim(),
      secret: c.secret?.trim(),
      memories: c.memories ?? [],
    })),
    factions: (input.factions ?? []).map((f) => ({
      id: createId('fac'),
      name: f.name.trim(),
      reputation: clamp(f.reputation ?? 0, -100, 100),
      stance: f.stance?.trim() || 'Neutral',
      notes: f.notes?.trim() || '',
    })),
    codex: (input.codex ?? []).map((c) => ({
      id: createId('codex'),
      category: normalizeCodexCategory(c.category ?? 'Lore'),
      title: c.title.trim(),
      summary: c.summary.trim(),
      keywords: c.keywords ?? [],
      pinned: c.pinned ?? true,
    })),
    worldMemories: (input.worldMemories ?? []).map((m) => ({
      id: createId('mem'),
      title: m.title.trim(),
      choice: m.choice.trim(),
      consequence: m.consequence.trim(),
      episode: 1,
      pinned: true,
    })),
    slashCommands: DEFAULT_SLASH_COMMANDS.map((cmd) => ({ ...cmd })),
    createdAt: now,
    updatedAt: now,
  };

  let initialEpisode: EpisodeRecord | undefined;
  if (input.episodeOneSummary || input.episodeOneCliffhanger) {
    initialEpisode = {
      id: createId('ep'),
      episodeNumber: 1,
      title: story.sceneTitle.replace(/^Episode\s+\d+:\s*/i, '') || 'Opening Episode',
      summary: input.episodeOneSummary?.trim() || input.premise.trim(),
      keyChoices: [],
      cliffhanger: input.episodeOneCliffhanger?.trim() || '',
      activeThreads: input.episodeOneActiveThreads ?? [],
      savedExcerpts: [],
      bgmMood: story.blueprint.bgmPreset,
      createdAt: now,
      updatedAt: now,
    };
  }

  return { story, initialEpisode };
}

export function applySaveSnapshot(
  currentStory: Story,
  currentEpisodes: EpisodeRecord[],
  snapshot: SaveSnapshot
): { updatedStory: Story; upsertedEpisode: EpisodeRecord; summaryLines: string[] } {
  const now = new Date().toISOString();
  const summaryLines: string[] = [];

  // Abilities
  const existingAbilityMap = new Map(
    currentStory.protagonist.abilities.map((a) => [a.name.toLowerCase(), a])
  );
  const nextAbilities: AbilityItem[] =
    snapshot.abilities.length > 0
      ? snapshot.abilities.map((raw) => {
          const name = typeof raw === 'string' ? raw.trim() : raw.name.trim();
          const prev = existingAbilityMap.get(name.toLowerCase());
          if (!prev) summaryLines.push(`+ Ability: ${name}`);
          return normalizeAbility(raw, prev);
        })
      : currentStory.protagonist.abilities;

  // Inventory
  const existingInvMap = new Map(
    currentStory.protagonist.inventory.map((i) => [i.name.toLowerCase(), i])
  );
  const nextInventory: InventoryItem[] = snapshot.inventory.map((raw) => {
    const name = typeof raw === 'string' ? raw.trim() : raw.name.trim();
    const prev = existingInvMap.get(name.toLowerCase());
    if (!prev) summaryLines.push(`+ Item: ${name}`);
    return normalizeInventory(raw, prev);
  });

  // Characters upsert by name
  const nextCharacters: CharacterRelation[] = currentStory.characters.map((c) => ({
    ...c,
    memories: [...(c.memories ?? [])],
  }));
  for (const incoming of snapshot.characters) {
    const idx = nextCharacters.findIndex(
      (c) => c.name.toLowerCase() === incoming.name.toLowerCase()
    );
    if (idx >= 0) {
      const existing = nextCharacters[idx];
      const clampedAffinity = clamp(incoming.affinity, -100, 100);
      const delta = clampedAffinity - existing.affinity;
      if (delta !== 0) {
        summaryLines.push(
          `Affinity ${incoming.name}: ${existing.affinity} -> ${clampedAffinity} (${
            delta > 0 ? `+${delta}` : delta
          })`
        );
      }
      const memories = [...(existing.memories ?? [])];
      if (incoming.newMemory?.trim() && !memories.includes(incoming.newMemory.trim())) {
        memories.push(incoming.newMemory.trim());
        summaryLines.push(`+ Memory (${incoming.name}): ${incoming.newMemory.trim()}`);
      }
      nextCharacters[idx] = {
        ...existing,
        role: incoming.role || existing.role,
        faction: incoming.faction || existing.faction,
        affinity: clampedAffinity,
        status: incoming.status || existing.status,
        notes: incoming.notes || existing.notes,
        archetype: incoming.archetype ?? existing.archetype,
        memories,
      };
    } else {
      const aff = clamp(incoming.affinity, -100, 100);
      summaryLines.push(`+ Character: ${incoming.name} (Affinity ${aff})`);
      nextCharacters.push({
        id: createId('char'),
        name: incoming.name,
        role: incoming.role,
        faction: incoming.faction,
        affinity: aff,
        status: incoming.status,
        notes: incoming.notes,
        archetype: incoming.archetype,
        memories: incoming.newMemory?.trim() ? [incoming.newMemory.trim()] : [],
      });
    }
  }

  // Factions upsert by name
  const nextFactions: FactionReputation[] = currentStory.factions.map((f) => ({ ...f }));
  for (const incoming of snapshot.factions) {
    const idx = nextFactions.findIndex(
      (f) => f.name.toLowerCase() === incoming.name.toLowerCase()
    );
    const rep = clamp(incoming.reputation, -100, 100);
    if (idx >= 0) {
      if (nextFactions[idx].reputation !== rep) {
        summaryLines.push(`Faction ${incoming.name}: Rep ${nextFactions[idx].reputation} -> ${rep}`);
      }
      nextFactions[idx] = {
        ...nextFactions[idx],
        reputation: rep,
        stance: incoming.stance || nextFactions[idx].stance,
        notes: incoming.notes || nextFactions[idx].notes,
      };
    } else {
      summaryLines.push(`+ Faction: ${incoming.name} (${incoming.stance})`);
      nextFactions.push({
        id: createId('fac'),
        name: incoming.name,
        reputation: rep,
        stance: incoming.stance,
        notes: incoming.notes,
      });
    }
  }

  // Codex upsert by title
  const nextCodex: CodexEntry[] = currentStory.codex.map((c) => ({ ...c }));
  for (const incoming of snapshot.codex) {
    const idx = nextCodex.findIndex(
      (c) => c.title.toLowerCase() === incoming.title.toLowerCase()
    );
    if (idx >= 0) {
      nextCodex[idx] = {
        ...nextCodex[idx],
        category: normalizeCodexCategory(incoming.category),
        summary: incoming.summary || nextCodex[idx].summary,
        keywords: incoming.keywords ?? nextCodex[idx].keywords,
      };
    } else {
      summaryLines.push(`+ Codex [${incoming.category}]: ${incoming.title}`);
      nextCodex.push({
        id: createId('codex'),
        category: normalizeCodexCategory(incoming.category),
        title: incoming.title,
        summary: incoming.summary,
        keywords: incoming.keywords ?? [],
        pinned: false,
      });
    }
  }

  // World Memories upsert by title
  const nextMemories: WorldMemory[] = (currentStory.worldMemories ?? []).map((m) => ({ ...m }));
  for (const incoming of snapshot.worldMemories ?? []) {
    const idx = nextMemories.findIndex(
      (m) => m.title.toLowerCase() === incoming.title.toLowerCase()
    );
    if (idx >= 0) {
      nextMemories[idx] = {
        ...nextMemories[idx],
        choice: incoming.choice || nextMemories[idx].choice,
        consequence: incoming.consequence || nextMemories[idx].consequence,
      };
    } else {
      summaryLines.push(`+ World Memory: ${incoming.title}`);
      nextMemories.push({
        id: createId('mem'),
        title: incoming.title,
        choice: incoming.choice,
        consequence: incoming.consequence,
        episode: snapshot.episodeRecap.episodeNumber,
        pinned: true,
      });
    }
  }

  const updatedStory: Story = {
    ...currentStory,
    currentEpisode: snapshot.episode,
    sceneTitle: snapshot.sceneTitle,
    location: snapshot.location,
    threatLevel: snapshot.threatLevel,
    protagonist: {
      ...currentStory.protagonist,
      stats: { ...currentStory.protagonist.stats, ...snapshot.stats },
      abilities: nextAbilities,
      inventory: nextInventory,
      hud: {
        ...currentStory.protagonist.hud,
        hp: snapshot.hud.hp,
        maxHp: snapshot.hud.maxHp,
        energyLabel: snapshot.hud.energyLabel,
        energyValue: String(snapshot.hud.energyValue),
        mood: snapshot.sceneMood ?? currentStory.protagonist.hud.mood,
        timeOfDay: snapshot.timeOfDay ?? currentStory.protagonist.hud.timeOfDay,
        weather: snapshot.weather ?? currentStory.protagonist.hud.weather,
      },
    },
    characters: nextCharacters,
    factions: nextFactions,
    codex: nextCodex,
    worldMemories: nextMemories,
    updatedAt: now,
  };

  const existingEpisode = currentEpisodes.find(
    (ep) => ep.episodeNumber === snapshot.episodeRecap.episodeNumber
  );

  const upsertedEpisode: EpisodeRecord = existingEpisode
    ? {
        ...existingEpisode,
        title: snapshot.episodeRecap.title,
        summary: snapshot.episodeRecap.summary,
        cliffhanger: snapshot.episodeRecap.cliffhanger,
        activeThreads: snapshot.episodeRecap.activeThreads,
        keyChoices:
          snapshot.episodeRecap.keyChoices && snapshot.episodeRecap.keyChoices.length > 0
            ? snapshot.episodeRecap.keyChoices
            : existingEpisode.keyChoices,
        updatedAt: now,
      }
    : {
        id: createId('ep'),
        episodeNumber: snapshot.episodeRecap.episodeNumber,
        title: snapshot.episodeRecap.title,
        summary: snapshot.episodeRecap.summary,
        keyChoices: snapshot.episodeRecap.keyChoices ?? [],
        cliffhanger: snapshot.episodeRecap.cliffhanger,
        activeThreads: snapshot.episodeRecap.activeThreads,
        savedExcerpts: [],
        createdAt: now,
        updatedAt: now,
      };

  summaryLines.unshift(
    `${existingEpisode ? 'Updated' : 'Archived'} Episode ${upsertedEpisode.episodeNumber}: ${upsertedEpisode.title}`
  );

  return { updatedStory, upsertedEpisode, summaryLines };
}

export function compileMcpStoryContext(
  story: Story,
  episodes: EpisodeRecord[],
  options: {
    mode: 'launch' | 'resume';
    codexMode?: 'all' | 'smart';
    maxEpisodes?: number;
    includeSecrets?: boolean;
  }
): string {
  const { mode, codexMode = 'all', maxEpisodes = 8, includeSecrets = true } = options;

  const sortedEpisodes = [...episodes].sort((a, b) => a.episodeNumber - b.episodeNumber);
  const latestEp = sortedEpisodes[sortedEpisodes.length - 1];

  const codexEntries =
    codexMode === 'all'
      ? story.codex
      : story.codex.filter((entry) => {
          if (entry.pinned) return true;
          const kws = entry.keywords ?? [];
          if (kws.length === 0) return true;
          const haystack = [
            story.sceneTitle,
            story.location,
            latestEp?.summary ?? '',
            latestEp?.cliffhanger ?? '',
          ]
            .join(' ')
            .toLowerCase();
          return kws.some((k) => k.trim() && haystack.includes(k.trim().toLowerCase()));
        });

  const statsBlock = Object.entries(story.protagonist.stats)
    .map(([k, v]) => `- **${k}:** ${v} (d20 mod: \`${formatModifier(calcD20Modifier(v))}\`)`)
    .join('\n');

  const abilitiesBlock =
    story.protagonist.abilities.length > 0
      ? story.protagonist.abilities
          .map((a) => `- **${a.name}** [${a.tier}]${a.cost ? ` (${a.cost})` : ''}: ${a.description}`)
          .join('\n')
      : '- None unlocked yet';

  const invBlock =
    story.protagonist.inventory.length > 0
      ? story.protagonist.inventory
          .map(
            (i) =>
              `- **${i.name}** x${i.quantity}${i.equipped ? ' *(Equipped)*' : ''}${
                i.description ? ` — ${i.description}` : ''
              }`
          )
          .join('\n')
      : '- Empty';

  const charsBlock =
    story.characters.length > 0
      ? story.characters
          .map((c) => {
            const lines = [
              `### ${c.name} — ${c.role} (${c.faction || 'Unaffiliated'})`,
              `- **Affinity:** ${c.affinity > 0 ? `+${c.affinity}` : c.affinity}/100 (${getAffinityLabel(c.affinity)}) | **Status:** ${c.status}`,
            ];
            if (c.archetype) lines.push(`- **Archetype:** ${c.archetype}`);
            if (c.speechStyle) lines.push(`- **Voice:** ${c.speechStyle}`);
            if (c.notes) lines.push(`- **Notes:** ${c.notes}`);
            if (includeSecrets && c.secret) lines.push(`- **Secret (GM Only):** ${c.secret}`);
            if (c.memories && c.memories.length > 0) {
              lines.push(`- **Memories:** ${c.memories.join(' | ')}`);
            }
            return lines.join('\n');
          })
          .join('\n\n')
      : '- No characters yet.';

  const factionsBlock =
    story.factions.length > 0
      ? story.factions
          .map(
            (f) =>
              `- **${f.name}** — Rep ${f.reputation > 0 ? `+${f.reputation}` : f.reputation} (${f.stance}): ${f.notes}`
          )
          .join('\n')
      : '- No factions yet.';

  const codexBlock =
    codexEntries.length > 0
      ? codexEntries.map((c) => `- **[${c.category}] ${c.title}:** ${c.summary}`).join('\n')
      : '- No codex entries included.';

  const memoriesBlock =
    (story.worldMemories ?? []).length > 0
      ? (story.worldMemories ?? [])
          .map((m) => `- **${m.title}:** *Choice:* ${m.choice} → *Consequence:* ${m.consequence}`)
          .join('\n')
      : '';

  const commandsBlock = story.slashCommands
    .filter((c) => c.enabled)
    .map((c) => `- \`${c.command}\` — **${c.description}** *Rule:* ${c.behaviorRule}`)
    .join('\n');

  const episodesBlock =
    sortedEpisodes.length > 0
      ? sortedEpisodes
          .slice(-Math.max(1, maxEpisodes))
          .map((ep) => {
            const parts = [
              `### Episode ${ep.episodeNumber}: ${ep.title}`,
              `- **Summary:** ${ep.summary}`,
            ];
            if (ep.keyChoices.length > 0) parts.push(`- **Key Choices:** ${ep.keyChoices.join('; ')}`);
            if (ep.cliffhanger) parts.push(`- **Cliffhanger:** ${ep.cliffhanger}`);
            if (ep.activeThreads.length > 0) {
              parts.push(`- **Active Threads:** ${ep.activeThreads.join(' | ')}`);
            }
            return parts.join('\n');
          })
          .join('\n\n')
      : '- No prior episodes archived yet.';

  return [
    `# ARCKEEPER MCP CONTEXT — ${story.blueprint.title.toUpperCase()} (ID: \`${story.id}\`)`,
    '',
    `> **MCP Live Sync Active:** You are connected directly to ArcKeeper Firestore via MCP.`,
    `> - When the player types \`/save\`, call the **\`commit_save_snapshot\`** tool directly with \`storyId: "${story.id}"\`.`,
    `> - For \`/roll\` or \`/LuckyRoll\`, call **\`roll_stat_check\`** with \`storyId: "${story.id}"\`.`,
    `> - For lore lookups, call **\`query_codex\`** with \`storyId: "${story.id}"\`.`,
    `> - **Pro Proofreading & Imaginative Standard (Always Active):** Deliver zero-typo, publication-grade prose with tight grammar/tense consistency, vivid imaginative worldbuilding, clever character subtext, and varied sentence rhythm in every reply.`,
    '',
    `## 1. BLUEPRINT`,
    `- **Title:** ${story.blueprint.title}`,
    `- **Genre:** ${story.blueprint.genre}`,
    `- **Tone:** ${story.blueprint.tone}`,
    `- **Visual Style:** ${story.blueprint.visualStyle}`,
    `- **Language:** ${story.blueprint.outputLanguage} | **POV:** ${story.blueprint.narrativePov} | **Pacing:** ${story.blueprint.responseLength}`,
    `- **Premise:** ${story.blueprint.premise}`,
    `- **Power System:** ${story.blueprint.powerSystem}`,
    ...(story.blueprint.customSystemRules ? [`- **Custom Rules:** ${story.blueprint.customSystemRules}`] : []),
    '',
    `## 2. PROTAGONIST & LIVE HUD`,
    `- **Name:** ${story.protagonist.name} — *${story.protagonist.title}* (Lv. ${story.protagonist.level})`,
    ...(story.protagonist.appearance ? [`- **Appearance:** ${story.protagonist.appearance}`] : []),
    `- **Episode / Scene:** Episode ${story.currentEpisode} — ${story.sceneTitle}`,
    `- **Location:** ${story.location} | **Threat:** ${story.threatLevel}`,
    `- **HP:** ${story.protagonist.hud.hp}/${story.protagonist.hud.maxHp} | **${story.protagonist.hud.energyLabel}:** ${story.protagonist.hud.energyValue}`,
    `- **Atmosphere:** ${story.protagonist.hud.mood || 'Standard'} · ${story.protagonist.hud.timeOfDay || 'Day'} · ${story.protagonist.hud.weather || 'Clear'}`,
    '',
    `### Stats`,
    statsBlock,
    '',
    `### Authorities & Skills`,
    abilitiesBlock,
    '',
    `### Passive Traits`,
    story.protagonist.passiveTraits.length > 0
      ? story.protagonist.passiveTraits.map((t) => `- ${t}`).join('\n')
      : '- None',
    '',
    `### Inventory`,
    invBlock,
    '',
    `## 3. CHARACTERS, FACTIONS & CODEX`,
    charsBlock,
    '',
    `### Factions`,
    factionsBlock,
    '',
    `### Codex`,
    codexBlock,
    ...(memoriesBlock ? ['', `### World Memories & Consequences (NEVER FORGET)`, memoriesBlock] : []),
    '',
    mode === 'launch'
      ? `## 4. OPENING SCENE\n${story.blueprint.openingIntro}`
      : `## 4. EPISODE ARCHIVE & RESUME POINT\n${episodesBlock}${
          latestEp?.cliffhanger ? `\n\n> **IMMEDIATE RESUME POINT:** ${latestEp.cliffhanger}` : ''
        }`,
    '',
    `## 5. ACTIVE SLASH COMMANDS`,
    commandsBlock,
    '',
    `---`,
    mode === 'launch'
      ? `**LAUNCH NOW:** Begin Episode ${story.currentEpisode} (${story.sceneTitle}) cleanly from the Opening Scene, never speak for **${story.protagonist.name}**, render a compact 2-line HUD footer, and await the player's action.`
      : `**RESUME NOW:** Continue seamlessly from Episode ${story.currentEpisode} at **${story.location}**, never speak for **${story.protagonist.name}**, render a compact 2-line HUD footer, and await the player's next move.`,
  ].join('\n');
}

const BOOK_FORMAT_GUIDES: Record<BookFormat, { label: string; guide: string }> = {
  'light-novel': {
    label: 'Light Novel Volume',
    guide:
      'Write in crisp, luminous Japanese light-novel prose: expressive dialogue, sharp inner thoughts, clean scene breaks (---), dramatic hooks, and 1–2 [ILLUSTRATION CUE: ...] moments matching the story Visual Style.',
  },
  'web-novel': {
    label: 'Serialized Web Novel',
    guide:
      'Write in top-tier serialized Web Novel style (Royal Road / Syosetsu editorial quality): immediate opening hook, crisp 1–4 sentence paragraphs optimized for mobile/scroll reading, clean bracketed [STATUS / SYSTEM] boxes when powers trigger, snappy dialogue, and an addictive end-of-chapter cliffhanger.',
  },
  'epic-novel': {
    label: 'Epic / Literary Novel',
    guide:
      'Write in immersive third-person limited literary prose with rich sensory worldbuilding, deep character psychology, and layered chapter arcs.',
  },
  'anime-screenplay': {
    label: 'Anime Episode Screenplay',
    guide:
      'Format as a 24-minute prestige anime episode script: [COLD OPEN], [OP THEME CUE], [ACT A], [EYE-CATCH], [ACT B], sakuga camera/action blocks, expressive dialogue, [ED THEME CUE], and [NEXT EPISODE PREVIEW].',
  },
  'manga-storyboard': {
    label: 'Manga / Webtoon Storyboard Script',
    guide:
      'Format page-by-page and panel-by-panel with camera framing (close-up, wide splash, Dutch angle), visual choreography, SFX lettering, and speech/thought bubbles.',
  },
  'cyoa-gamebook': {
    label: 'CYOA Interactive Gamebook',
    guide:
      'Format as numbered branching passages ([Section 1], [Section 2]...) with meaningful player choices ("→ Turn to Section X"), optional 1d20 + stat checks, and multiple earned outcomes.',
  },
  'visual-novel-script': {
    label: 'Visual Novel / Audio Drama Script',
    guide:
      'Format with [SCENE], [BGM], [SFX], character expression cues (e.g., SERAPHINA [guarded, hand on hilt]: "..."), narration lines, and marked Route Choice points.',
  },
};

const PLOT_DIRECTION_GUIDES: Record<PlotDirection, { label: string; guide: string }> = {
  'canon-faithful': {
    label: 'Canon Faithful',
    guide:
      'Adapt the canonical Episode Archive, protagonist stats/authorities, character affinities, and World Memories faithfully into polished book form.',
  },
  'dark-twist': {
    label: 'High-Stakes / Dark Twist',
    guide:
      'Steer this adaptation down an intense alternate timeline: hidden secrets detonate early, faction betrayals escalate, and Authorities carry steeper dramatic costs.',
  },
  'romance-spotlight': {
    label: 'Romance / Bond Spotlight',
    guide:
      'Focus on slow-burn chemistry, dual-POV longing, unspoken inner thoughts, and emotional vulnerability between the protagonist and the spotlight character.',
  },
  'slice-of-life': {
    label: 'Slice-of-Life / Comedy Spin-Off',
    guide:
      'Re-imagine as a bright, heartwarming anime OVA / side volume filled with cozy worldbuilding, witty banter, and comedic misunderstandings among the cast.',
  },
  'rival-pov': {
    label: 'Rival / Antagonist POV',
    guide:
      'Retell the chapter strictly through another character, rival, or antagonist’s eyes—highlighting how enigmatic or overwhelming the protagonist looks from the outside.',
  },
  'custom-divergence': {
    label: 'Custom "What-If" Divergence',
    guide:
      'Diverge boldly from canon following the custom What-If direction specified below, rippling consequences through every character and faction.',
  },
};

export function compileMcpBookAdaptationBrief(
  story: Story,
  episodes: EpisodeRecord[],
  options: {
    scope?: 'chapter' | 'whole-book' | 'multi-volume';
    format: BookFormat;
    plotDirection: PlotDirection;
    volumeNumber?: number;
    totalVolumes?: number;
    chapterNumber: number;
    chaptersInVolume?: number;
    branchingPaths?: string[];
    spotlightCharacter?: string;
    customDivergence?: string;
    chapterGoal?: string;
    targetWordCount?: number;
    continuityBridge?: string;
    existingChapters?: BookChapter[];
  }
): string {
  const fmt = BOOK_FORMAT_GUIDES[options.format];
  const dir = PLOT_DIRECTION_GUIDES[options.plotDirection];
  const scope = options.scope ?? 'chapter';
  const volNum = options.volumeNumber ?? 1;
  const totalVols = scope === 'multi-volume' ? Math.max(2, options.totalVolumes ?? 3) : 1;
  const existingChapters = [...(options.existingChapters ?? story.bookChapters ?? [])].sort(
    (a, b) => (a.volumeNumber ?? 1) - (b.volumeNumber ?? 1) || a.chapterNumber - b.chapterNumber
  );

  const castLines =
    story.characters.length > 0
      ? story.characters
          .map(
            (c) =>
              `- **${c.name}** (${c.role}, ${c.faction}) · Affinity ${c.affinity} (${getAffinityLabel(
                c.affinity
              )})${c.archetype ? ` · ${c.archetype}` : ''}${
                c.speechStyle ? ` · Voice: ${c.speechStyle}` : ''
              }${c.secret ? ` · Hidden Secret: ${c.secret}` : ''}`
          )
          .join('\n')
      : '- Expand cast organically.';

  const epLines =
    episodes.length > 0
      ? [...episodes]
          .sort((a, b) => a.episodeNumber - b.episodeNumber)
          .map(
            (e) =>
              `- **Ep. ${e.episodeNumber}: ${e.title}** — ${e.summary}${
                e.cliffhanger ? ` (Cliffhanger: ${e.cliffhanger})` : ''
              }`
          )
          .join('\n')
      : `- Opening Scene: ${story.blueprint.openingIntro}`;

  const prevChapters =
    existingChapters.length > 0
      ? [
          '',
          `## PREVIOUSLY SAVED BOOK CHAPTERS (${existingChapters.length})`,
          ...existingChapters.slice(-5).map(
            (ch) =>
              `- **Vol. ${ch.volumeNumber ?? 1} · ${
                ch.routeLabel ? ch.routeLabel : `Ch. ${ch.chapterNumber}`
              }: ${ch.title}** (${ch.format} / ${ch.plotDirection}) — ${ch.content
                .slice(0, 240)
                .replace(/\s+/g, ' ')}…`
          ),
        ].join('\n')
      : '';

  const pathsBlock =
    options.branchingPaths && options.branchingPaths.length > 0
      ? [
          '',
          `## BRANCHING PATHS & ALTERNATE ENDINGS`,
          ...options.branchingPaths.map(
            (p, i) => `${i + 1}. **Path ${String.fromCharCode(65 + i)}:** ${p}`
          ),
        ].join('\n')
      : '';

  const scopeDirective =
    scope === 'multi-volume'
      ? `Draft **Volume ${volNum} of ${totalVols}** (${
          options.chaptersInVolume ?? 4
        } chapters). If the full volume exceeds a single reply, draft 2–3 chapters at a time, call \`save_book_chapter\` for each completed chapter with \`volumeNumber: ${volNum}\`, and end with a concise \`[CONTINUITY HANDOFF]\` so the next prompt continues cleanly.`
      : scope === 'whole-book'
      ? `Draft a **Complete Finished Book** (${
          options.chaptersInVolume ?? 5
        } chapters from Opening Hook to Earned Finale${
          options.branchingPaths && options.branchingPaths.length > 0
            ? ' plus all requested Alternate Path / Ending sections'
            : ''
        }). To avoid truncation, draft in clean multi-chapter batches if needed, calling \`save_book_chapter\` for each chapter (and using \`routeLabel: "Path A" / "Path B"\` for alternate endings)!`
      : `Draft **Chapter ${options.chapterNumber}** (Volume ${volNum}), then call **\`save_book_chapter\`** with \`storyId: "${story.id}"\`, \`volumeNumber: ${volNum}\`, \`chapterNumber: ${options.chapterNumber}\`, \`format: "${options.format}"\`, and \`plotDirection: "${options.plotDirection}"\`.`;

  return [
    `# ARCKEEPER MCP BOOK ADAPTATION BRIEF — ${story.blueprint.title} (${
      scope === 'multi-volume'
        ? `Volume ${volNum}/${totalVols}`
        : scope === 'whole-book'
        ? 'Complete Finished Book'
        : `Vol. ${volNum} · Chapter ${options.chapterNumber}`
    })`,
    '',
    `- **Story ID:** \`${story.id}\``,
    `- **Scope:** ${scope}`,
    `- **Book Format:** ${fmt.label}`,
    `- **Plot Direction:** ${dir.label}`,
    ...(options.spotlightCharacter ? [`- **Spotlight / POV Character:** ${options.spotlightCharacter}`] : []),
    ...(options.customDivergence ? [`- **Custom "What-If" Divergence:** ${options.customDivergence}`] : []),
    ...(options.chapterGoal ? [`- **Arc / Chapter Beats:** ${options.chapterGoal}`] : []),
    `- **Target Words / Chapter:** ~${options.targetWordCount ?? 1600} words`,
    `- **Language:** ${story.blueprint.outputLanguage || 'English'}`,
    '',
    `## FORMAT STYLE RULES`,
    fmt.guide,
    '',
    `## PLOT DIRECTION RULES`,
    dir.guide,
    '',
    `## PRO PROOFREADING & IMAGINATIVE CRAFT STANDARD (ALWAYS ACTIVE — ALL FORMATS)`,
    `Self-edit every page/chapter/script like a senior book editor AND imaginative novelist: guarantee zero typos, strict tense consistency, flawless dialogue punctuation, no repetitive filler words ("suddenly", "very", "just", "started to"), vivid sensory invention, bold creative twists, distinct character voices from the Story Bible, and crisp readability.`,
    pathsBlock,
    '',
    `## STORY BIBLE`,
    `- **Genre:** ${story.blueprint.genre}`,
    `- **Tone:** ${story.blueprint.tone}`,
    `- **Visual Style:** ${story.blueprint.visualStyle}`,
    `- **Premise:** ${story.blueprint.premise}`,
    `- **Power System:** ${story.blueprint.powerSystem}`,
    `- **Protagonist:** ${story.protagonist.name} — ${story.protagonist.title} (Lv. ${story.protagonist.level})`,
    `- **Abilities:** ${story.protagonist.abilities.map((a) => `${a.name} [${a.tier}]`).join(', ') || 'None'}`,
    '',
    `### Cast`,
    castLines,
    '',
    `### World Memories & Consequences`,
    (story.worldMemories ?? []).length > 0
      ? (story.worldMemories ?? [])
          .map((m) => `- **${m.title}:** ${m.choice} -> ${m.consequence}`)
          .join('\n')
      : '- None recorded yet.',
    '',
    `### Canonical Episodes`,
    epLines,
    prevChapters,
    ...(options.continuityBridge
      ? ['', `## CONTINUITY BRIDGE`, options.continuityBridge]
      : []),
    '',
    `---`,
    `**EXECUTION PLAN:** ${scopeDirective}`,
  ].join('\n');
}

export function compileMcpProofreadBrief(
  story: Story,
  chapter: BookChapter,
  mode:
    | 'pro-polish-imagination'
    | 'line-edit'
    | 'copyedit-proofread'
    | 'web-novel-pacing'
    | 'canon-continuity'
): string {
  const modeGuides = {
    'pro-polish-imagination':
      'Act as both a meticulous senior proofreader AND an imaginative creative fiction editor across this chapter’s exact format: eliminate every typo, tense slip, punctuation error, and weak crutch word, AND elevate flat passages with inventive sensory imagery, sharper subtext, creative choreography, and vivid character voices while honoring canon.',
    'line-edit':
      'Act as a senior light-novel & web-novel line editor: sharpen imagery, replace weak adverbs/crutch words with vivid verbs, tighten dialogue subtext, and elevate sentence rhythm while keeping exact plot beats.',
    'copyedit-proofread':
      'Act as a meticulous book proofreader & copyeditor: fix every typo, grammar/tense slip, punctuation/quote error, and duplicate word without changing the author’s voice or scene structure.',
    'web-novel-pacing':
      'Act as a top serialized web-novel editor: break dense walls of text into crisp 1–4 sentence mobile-friendly paragraphs, sharpen the opening hook, format any [STATUS] boxes cleanly, and punch up the closing cliffhanger.',
    'canon-continuity':
      'Act as a continuity editor: audit every character name, speech style, affinity, ability cost, faction stance, and World Memory strictly against the Story Bible below and fix any contradictions.',
  };

  const castRef = story.characters
    .map(
      (c) =>
        `- **${c.name}** (${c.role}, Affinity ${c.affinity})${
          c.speechStyle ? ` · Voice: ${c.speechStyle}` : ''
        }`
    )
    .join('\n');

  return [
    `# ARCKEEPER MCP EDITORIAL & PROOFREADER PASS — ${mode.toUpperCase()}`,
    '',
    `- **Story:** ${story.blueprint.title} (\`${story.id}\`)`,
    `- **Chapter:** Vol. ${chapter.volumeNumber ?? 1} · ${
      chapter.routeLabel ? chapter.routeLabel : `Chapter ${chapter.chapterNumber}`
    }: **${chapter.title}**`,
    '',
    `## EDITORIAL INSTRUCTIONS`,
    modeGuides[mode],
    '',
    `## CANON REFERENCE`,
    `- **Protagonist:** ${story.protagonist.name} (${story.protagonist.title}, Lv. ${story.protagonist.level})`,
    `- **Abilities:** ${story.protagonist.abilities.map((a) => `${a.name} [${a.tier}]`).join(', ') || 'None'}`,
    ...(castRef ? [`### Cast Voices`, castRef] : []),
    '',
    `## CURRENT DRAFT`,
    chapter.content,
    '',
    `---`,
    `**NEXT STEP:** Provide a short 3–5 bullet Editor's Change Log, then save the fully polished chapter straight back to Firestore via **\`save_book_chapter\`** with \`storyId: "${story.id}"\`, \`volumeNumber: ${chapter.volumeNumber ?? 1}\`, \`chapterNumber: ${chapter.chapterNumber}\`, \`title: "${chapter.title}"\`, \`format: "${chapter.format}"\`, and \`plotDirection: "${chapter.plotDirection}"\`.`,
  ].join('\n');
}

export function compileMcpMangaVolumeBrief(
  story: Story,
  episodes: EpisodeRecord[],
  options: {
    volumeNumber: number;
    totalPages: number;
    batchSize: 2 | 3;
    artFinish: 'bw-screentone' | 'full-color' | 'vertical-webtoon';
    readingDirection: 'rtl' | 'ltr';
    plotDirection: PlotDirection;
    spotlightCharacter?: string;
    customDivergence?: string;
    volumeFocus?: string;
  }
): string {
  const finishGuide =
    options.artFinish === 'bw-screentone'
      ? 'Black-and-White Screentone Manga: crisp Japanese ink linework, halftones, dynamic speedlines, high-contrast lighting, crisp white speech bubbles.'
      : options.artFinish === 'vertical-webtoon'
      ? 'Full-Color Vertical Webtoon: tall vertical scroll panels, luminous colors, glowing effects, clean readable dialogue bubbles.'
      : 'Full-Color Anime Manga: luminous cel-shaded anime illustration matching the story Visual Style, clean white speech bubbles.';

  const castVisuals = [
    `- **Protagonist — ${story.protagonist.name}** (${story.protagonist.title}): ${
      story.protagonist.appearance || 'Expressive anime lead matching the story genre.'
    }`,
    ...story.characters.slice(0, 6).map(
      (c) =>
        `- **${c.name}** (${c.role}, ${c.faction}, Affinity ${c.affinity}): ${
          c.archetype ? `${c.archetype}. ` : ''
        }${c.notes || ''}`
    ),
  ].join('\n');

  const epContext =
    episodes.length > 0
      ? [...episodes]
          .sort((a, b) => a.episodeNumber - b.episodeNumber)
          .slice(-4)
          .map((e) => `- Ep. ${e.episodeNumber} (${e.title}): ${e.summary}`)
          .join('\n')
      : `- Opening Scene: ${story.blueprint.openingIntro}`;

  return [
    `# ARCKEEPER ILLUSTRATED MANGA MINI-VOLUME BRIEF — ${story.blueprint.title} (VOLUME ${options.volumeNumber})`,
    '',
    `- **Story ID:** \`${story.id}\``,
    `- **Total Pages:** ${options.totalPages} pages (generate in **${options.batchSize}-page image batches** across turns to avoid tool timeouts and prevent outfit/face drift!)`,
    `- **Art Finish:** ${finishGuide}`,
    `- **Reading Flow:** ${options.readingDirection === 'rtl' ? 'Right-to-Left (Japanese Manga)' : 'Left-to-Right (Comic/Webtoon)'}`,
    `- **Plot Direction:** ${options.plotDirection}`,
    ...(options.spotlightCharacter ? [`- **Spotlight Character:** ${options.spotlightCharacter}`] : []),
    ...(options.customDivergence ? [`- **What-If Twist:** ${options.customDivergence}`] : []),
    ...(options.volumeFocus ? [`- **Volume Focus:** ${options.volumeFocus}`] : []),
    '',
    `## CAST VISUAL LOCK`,
    castVisuals,
    '',
    `## STORY CONTEXT`,
    `- **Visual Style:** ${story.blueprint.visualStyle}`,
    `- **Premise:** ${story.blueprint.premise}`,
    epContext,
    '',
    `---`,
    `## 3-STAGE WORKFLOW`,
    `1. **Turn 1 (Now):** Write the complete ${options.totalPages}-page panel-by-panel storyboard script with **pro proofreading (100% typo-free speech bubbles) and imaginative manga choreography** (and optionally save the script via \`save_book_chapter\` with \`format: "manga-storyboard"\`), then generate **Image 1: Character Reference Sheet** and **Image 2: Volume ${options.volumeNumber} Cover**. Pause for user inspection.`,
    `2. **Batch Turns:** Generate ${options.batchSize} illustrated pages per turn (Pages 1–${options.batchSize}, etc.), strictly matching the Turn 1 Character Reference Sheet with dynamic angles, imaginative visual details, and crisp typo-free speech bubbles.`,
    `3. **Final Assembly:** User can download all pages and drop them into ArcKeeper Book Studio → Illustrated Manga Studio to bundle into a \`.cbz\`, Full-Bleed Manga \`.pdf\`, or Interactive Manga Reader \`.html\`!`,
  ].join('\n');
}

export function buildChapterRecordForUpsert(
  existingChapters: BookChapter[],
  input: {
    volumeNumber?: number;
    volumeTitle?: string;
    chapterNumber: number;
    title: string;
    format: BookFormat;
    plotDirection: PlotDirection;
    routeLabel?: string;
    divergenceNote?: string;
    content: string;
  }
): { chapter: BookChapter; isNew: boolean } {
  const now = new Date().toISOString();
  const volNum = input.volumeNumber ?? 1;
  const routeKey = (input.routeLabel ?? '').trim().toLowerCase();
  const existing = existingChapters.find(
    (c) =>
      (c.volumeNumber ?? 1) === volNum &&
      c.chapterNumber === input.chapterNumber &&
      (c.routeLabel ?? '').trim().toLowerCase() === routeKey
  );

  if (existing) {
    return {
      isNew: false,
      chapter: {
        ...existing,
        volumeNumber: volNum,
        volumeTitle: input.volumeTitle?.trim() || existing.volumeTitle,
        title: input.title.trim(),
        format: input.format,
        plotDirection: input.plotDirection,
        routeLabel: input.routeLabel?.trim() || existing.routeLabel,
        divergenceNote: input.divergenceNote?.trim() || existing.divergenceNote,
        content: input.content.trim(),
        updatedAt: now,
      },
    };
  }

  return {
    isNew: true,
    chapter: {
      id: createId('ch'),
      volumeNumber: volNum,
      volumeTitle: input.volumeTitle?.trim(),
      chapterNumber: input.chapterNumber,
      title: input.title.trim(),
      format: input.format,
      plotDirection: input.plotDirection,
      routeLabel: input.routeLabel?.trim(),
      divergenceNote: input.divergenceNote?.trim(),
      content: input.content.trim(),
      createdAt: now,
      updatedAt: now,
    },
  };
}
