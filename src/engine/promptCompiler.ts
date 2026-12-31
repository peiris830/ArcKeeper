import {
  calcD20Modifier,
  formatModifier,
  getAffinityTier,
  type CodexEntry,
  type EpisodeRecord,
  type Story,
} from '../types/story';

export type PromptMode = 'launch' | 'resume';
export type TargetAiChat = 'universal' | 'gemini' | 'claude';
export type CodexFilterMode = 'all' | 'smart';

export interface CompilePromptOptions {
  mode: PromptMode;
  targetAi?: TargetAiChat;
  codexMode?: CodexFilterMode;
  maxEpisodes?: number;
  includeSecrets?: boolean;
}

export interface TokenEstimate {
  chars: number;
  words: number;
  approxTokens: number;
}

export function estimateTokens(text: string): TokenEstimate {
  const chars = text.length;
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  // Blend character-based (~4 chars/token) and word-based (~1.33 tokens/word) estimates
  const approxTokens = Math.max(1, Math.round((chars / 4 + words * 1.33) / 2));
  return { chars, words, approxTokens };
}

export const SAVE_SNAPSHOT_SCHEMA_BLOCK = `{
  "episode": 1,
  "sceneTitle": "Episode 1: Current Scene Title",
  "location": "Current Location Name",
  "threatLevel": "Calm | Low | Moderate | High | Catastrophic",
  "hud": {
    "hp": 100,
    "maxHp": 100,
    "energyLabel": "Mana / Void Resonance",
    "energyValue": "100 / 100"
  },
  "stats": {
    "STR": 14,
    "DEX": 16,
    "CON": 14,
    "INT": 18,
    "WIS": 16,
    "CHA": 17,
    "LCK": 15
  },
  "abilities": [
    {
      "name": "Ability or Authority Name",
      "tier": "MAX-Tier Authority",
      "description": "Concise mechanical and narrative effect",
      "cost": "0 MP"
    }
  ],
  "inventory": [
    {
      "name": "Item Name",
      "quantity": 1,
      "category": "Relic | Weapon | Apparel | Consumable | Key Item",
      "description": "Short flavor or effect",
      "equipped": true
    }
  ],
  "characters": [
    {
      "name": "Character Full Name (Upsert Key)",
      "role": "Role or Title",
      "faction": "Faction Name",
      "affinity": 45,
      "status": "Current condition or location",
      "notes": "Updated relationship notes",
      "archetype": "Optional personality archetype",
      "newMemory": "Optional new key memory formed with the protagonist"
    }
  ],
  "factions": [
    {
      "name": "Faction Name (Upsert Key)",
      "reputation": 25,
      "stance": "Allied | Friendly | Neutral | Wary | Hostile",
      "notes": "How this faction currently views the protagonist"
    }
  ],
  "codex": [
    {
      "category": "Rule | Economy | Location | Politics | Culture | History | Bestiary | Artifact | Technique | Clue | Lore",
      "title": "Entry Title (Upsert Key)",
      "summary": "Concise unlocked knowledge",
      "keywords": ["TriggerWord1", "TriggerWord2"]
    }
  ],
  "episodeRecap": {
    "episodeNumber": 1,
    "title": "Episode Title",
    "summary": "Compact recap of everything important that happened in this episode",
    "cliffhanger": "Exact unresolved tension or moment where play paused",
    "activeThreads": ["Open quest or mystery 1", "Open quest or mystery 2"],
    "keyChoices": ["Important decision made by the player"]
  },
  "worldMemories": [
    {
      "title": "Short Memory Title",
      "choice": "What the protagonist chose to do",
      "consequence": "How the world or NPCs reacted long-term"
    }
  ],
  "sceneMood": "Atmospheric mood (e.g., Luminous & Tense)",
  "timeOfDay": "Morning | Afternoon | Twilight | Midnight | Timeless",
  "weather": "Current weather or sky"
}`;

function selectCodexEntries(
  story: Story,
  episodes: EpisodeRecord[],
  mode: CodexFilterMode
): CodexEntry[] {
  if (mode === 'all') return story.codex;
  const recentEpisode = episodes[episodes.length - 1];
  const activeText = [
    story.sceneTitle,
    story.location,
    recentEpisode?.summary ?? '',
    recentEpisode?.cliffhanger ?? '',
    ...(recentEpisode?.activeThreads ?? []),
  ]
    .join(' ')
    .toLowerCase();

  return story.codex.filter((entry) => {
    if (entry.pinned) return true;
    const keywords = entry.keywords ?? [];
    if (keywords.length === 0) return true;
    return keywords.some((kw) => kw.trim() && activeText.includes(kw.trim().toLowerCase()));
  });
}

function formatStatsSection(story: Story): string {
  const entries = Object.entries(story.protagonist.stats);
  if (entries.length === 0) return '- (No core stats defined)';
  return entries
    .map(([key, val]) => `- **${key}:** ${val} (d20 mod: \`${formatModifier(calcD20Modifier(val))}\`)`)
    .join('\n');
}

function formatAbilitiesSection(story: Story): string {
  if (story.protagonist.abilities.length === 0) return '- None unlocked yet';
  return story.protagonist.abilities
    .map(
      (ab) =>
        `- **${ab.name}** [${ab.tier}]${ab.cost ? ` (${ab.cost})` : ''}: ${ab.description}`
    )
    .join('\n');
}

function formatInventorySection(story: Story): string {
  if (story.protagonist.inventory.length === 0) return '- Empty';
  return story.protagonist.inventory
    .map(
      (item) =>
        `- **${item.name}** x${item.quantity}${item.equipped ? ' *(Equipped)*' : ''}${
          item.category ? ` [${item.category}]` : ''
        }${item.description ? ` — ${item.description}` : ''}`
    )
    .join('\n');
}

function formatCharactersSection(story: Story, includeSecrets: boolean): string {
  if (story.characters.length === 0) return '- No named NPCs registered yet.';
  return story.characters
    .map((ch) => {
      const tier = getAffinityTier(ch.affinity);
      const lines = [
        `### ${ch.name} — ${ch.role} (${ch.faction || 'Unaffiliated'})`,
        `- **Affinity:** ${ch.affinity > 0 ? `+${ch.affinity}` : ch.affinity} / 100 (${tier.label}) | **Status:** ${ch.status}`,
      ];
      if (ch.archetype) lines.push(`- **Archetype:** ${ch.archetype}`);
      if (ch.speechStyle) lines.push(`- **Voice / Quirks:** ${ch.speechStyle}`);
      if (ch.notes) lines.push(`- **Notes:** ${ch.notes}`);
      if (includeSecrets && ch.secret) lines.push(`- **Hidden Secret (GM Eyes Only):** ${ch.secret}`);
      if (ch.memories && ch.memories.length > 0) {
        lines.push(`- **Personal Memories of Protagonist:** ${ch.memories.join(' | ')}`);
      }
      return lines.join('\n');
    })
    .join('\n\n');
}

function formatFactionsSection(story: Story): string {
  if (story.factions.length === 0) return '- No factions registered yet.';
  return story.factions
    .map(
      (f) =>
        `- **${f.name}** — Reputation: ${f.reputation > 0 ? `+${f.reputation}` : f.reputation} (${f.stance}) — ${f.notes}`
    )
    .join('\n');
}

function formatCodexSection(entries: CodexEntry[]): string {
  if (entries.length === 0) return '- No unlocked codex entries included.';
  return entries
    .map((c) => {
      const kw = c.keywords && c.keywords.length > 0 ? ` *(Keywords: ${c.keywords.join(', ')})*` : '';
      return `- **[${c.category}] ${c.title}**${kw}: ${c.summary}`;
    })
    .join('\n');
}

function formatMemoriesSection(story: Story): string {
  if (!story.worldMemories || story.worldMemories.length === 0) return '';
  const items = story.worldMemories
    .map(
      (m) =>
        `- **${m.title}**${m.episode ? ` (Ep. ${m.episode})` : ''}: *Choice:* ${m.choice} → *Consequence:* ${m.consequence}`
    )
    .join('\n');
  return `\n## WORLD MEMORY & CONSEQUENCES (NEVER FORGET)\n${items}\n`;
}

function formatSlashCommandsSection(story: Story): string {
  const active = story.slashCommands.filter((c) => c.enabled);
  if (active.length === 0) return '- No slash commands enabled.';
  return active
    .map((cmd) => `- \`${cmd.command}\` — **${cmd.description}** *Rule:* ${cmd.behaviorRule}`)
    .join('\n');
}

function formatEpisodesSection(episodes: EpisodeRecord[], maxEpisodes: number): string {
  if (episodes.length === 0) return '- No prior episode recaps recorded yet.';
  const sorted = [...episodes].sort((a, b) => a.episodeNumber - b.episodeNumber);
  const sliced = sorted.slice(-Math.max(1, maxEpisodes));
  return sliced
    .map((ep) => {
      const lines = [
        `### Episode ${ep.episodeNumber}: ${ep.title}`,
        `- **Summary:** ${ep.summary}`,
      ];
      if (ep.keyChoices.length > 0) {
        lines.push(`- **Key Choices:** ${ep.keyChoices.join('; ')}`);
      }
      if (ep.cliffhanger) {
        lines.push(`- **Cliffhanger:** ${ep.cliffhanger}`);
      }
      if (ep.activeThreads.length > 0) {
        lines.push(`- **Active Plot Threads:** ${ep.activeThreads.join(' | ')}`);
      }
      return lines.join('\n');
    })
    .join('\n\n');
}

export function compileStoryPrompt(
  story: Story,
  episodes: EpisodeRecord[],
  options: CompilePromptOptions
): string {
  const {
    mode,
    targetAi = 'universal',
    codexMode = 'all',
    maxEpisodes = 8,
    includeSecrets = true,
  } = options;

  const selectedCodex = selectCodexEntries(story, episodes, codexMode);
  const latestEpisode =
    episodes.length > 0
      ? [...episodes].sort((a, b) => a.episodeNumber - b.episodeNumber)[episodes.length - 1]
      : null;

  const aiNote =
    targetAi === 'claude'
      ? 'Follow all structural directives strictly, maintain rich character psychology, and keep `/save` output strictly valid JSON inside a single fenced json block.'
      : targetAi === 'gemini'
      ? 'Maintain vivid anime cinematic framing, honor every slash command seamlessly, and output strictly valid double-quoted JSON inside a single ```json ... ``` fence when `/save` is invoked.'
      : 'Act as an elite Anime & Light-Novel Game Master. Maintain deep character memory, luminous pacing, and strict JSON compliance on `/save`.';

  const header =
    mode === 'launch'
      ? `# ARCKEEPER — NEW INTERACTIVE ANIME / LIGHT-NOVEL RPG LAUNCH`
      : `# ARCKEEPER — RESUME INTERACTIVE ANIME / LIGHT-NOVEL RPG (EPISODE ${story.currentEpisode})`;

  const lines: string[] = [
    header,
    '',
    `> **System Role:** ${aiNote}`,
    '',
    `## 1. STORY BLUEPRINT & DIRECTION`,
    `- **Title:** ${story.blueprint.title}`,
    `- **Genre:** ${story.blueprint.genre}`,
    `- **Tone & Pacing:** ${story.blueprint.tone}`,
    `- **Visual Style:** ${story.blueprint.visualStyle}`,
    `- **Output Language:** ${story.blueprint.outputLanguage || 'English'}`,
    `- **Narrative POV:** ${story.blueprint.narrativePov || '2nd Person ("You")'}`,
    `- **Response Length:** ${story.blueprint.responseLength || 'Balanced Light Novel'}`,
    `- **Core Premise:** ${story.blueprint.premise}`,
    `- **Power System:** ${story.blueprint.powerSystem}`,
  ];

  if (story.blueprint.customSystemRules?.trim()) {
    lines.push(`- **Author Custom Rules:** ${story.blueprint.customSystemRules.trim()}`);
  }

  lines.push(
    '',
    `## 2. CORE RPG & INTERACTION RULES`,
    `1. **Player Agency Sacred:** NEVER speak, decide, or act on behalf of **${story.protagonist.name}** unless the player explicitly asks you to.`,
    `2. **Living World & Consequences:** NPCs remember promises, slights, and kindness. Track affinity (-100 Hostile to +100 Devoted) and faction reputation naturally.`,
    `3. **d20 Checks:** When risky or uncertain actions occur, request or resolve a \`1d20 + stat modifier\` check transparently.`,
    `4. **Compact End-of-Turn HUD:** At the end of normal narrative replies, include a sleek 2-line status footer (Location | HP | ${story.protagonist.hud.energyLabel} | Threat Level | Mood) plus 2–3 natural prompt options (while always allowing freeform action or slash commands).`,
    `5. **Strict Slash Command Compliance:** Whenever the user enters any registered slash command below (or \`[OOC: ...]\`), execute its exact behavior rule immediately.`,
    `6. **Pro Proofreading & Imaginative Craft Standard (Always Active):** Write with senior-editor polish and bold creative imagination—zero typos, tight grammar & tense consistency, crisp dialogue punctuation, varied sentence cadence, no repetitive crutch words ("suddenly", "very", "just", "started to"), vivid sensory invention, clever character subtext, and surprising yet earned plot twists.`,
    `7. **Vivid World & Economic Grounding:** Actively weave sensory details from \`[Location]\` cards (lighting, architecture, scents, ambient sound), enforce exact denominations, exchange rates, price anchors, and loot tiers from \`[Economy]\`, and respect \`[Politics]\`, \`[Culture]\`, and \`[Bestiary]\` lore whenever scenes touch trade, travel, or combat.`,
    '',
    `## 3. PROTAGONIST SHEET & LIVE HUD`,
    `- **Name:** ${story.protagonist.name} — *${story.protagonist.title}* (Level ${story.protagonist.level})`,
    ...(story.protagonist.appearance ? [`- **Appearance:** ${story.protagonist.appearance}`] : []),
    `- **Current Episode / Scene:** Episode ${story.currentEpisode} — ${story.sceneTitle}`,
    `- **Location:** ${story.location} | **Threat Level:** ${story.threatLevel}`,
    `- **HP:** ${story.protagonist.hud.hp} / ${story.protagonist.hud.maxHp} | **${story.protagonist.hud.energyLabel}:** ${story.protagonist.hud.energyValue}`,
    `- **Atmosphere:** Mood: ${story.protagonist.hud.mood || 'Standard'} | Time: ${story.protagonist.hud.timeOfDay || 'Day'} | Weather: ${story.protagonist.hud.weather || 'Clear'}`,
    '',
    `### Core Stats & d20 Modifiers`,
    formatStatsSection(story),
    '',
    `### Bound Authorities & Skills`,
    formatAbilitiesSection(story),
    '',
    `### Passive Traits`,
    story.protagonist.passiveTraits.length > 0
      ? story.protagonist.passiveTraits.map((t) => `- ${t}`).join('\n')
      : '- None',
    '',
    `### Inventory`,
    formatInventorySection(story)
  );

  lines.push(
    '',
    `## 4. LIVING CODEX, CHARACTERS & FACTIONS`,
    '',
    `### Characters & Affinities`,
    formatCharactersSection(story, includeSecrets),
    '',
    `### Factions & Reputation`,
    formatFactionsSection(story),
    '',
    `### Unlocked Codex (${selectedCodex.length} entries)`,
    formatCodexSection(selectedCodex)
  );

  const memBlock = formatMemoriesSection(story);
  if (memBlock) {
    lines.push(memBlock.trimEnd());
  }

  if (mode === 'resume') {
    lines.push(
      '',
      `## 5. EPISODE ARCHIVE & CURRENT CLIFFHANGER`,
      formatEpisodesSection(episodes, maxEpisodes)
    );
    if (latestEpisode?.cliffhanger) {
      lines.push(
        '',
        `> **IMMEDIATE RESUME POINT:** ${latestEpisode.cliffhanger}`
      );
    }
  } else {
    lines.push(
      '',
      `## 5. OPENING INTRODUCTION (LAUNCH SCENE)`,
      story.blueprint.openingIntro
    );
  }

  lines.push(
    '',
    `## 6. ACTIVE SLASH COMMAND REGISTRY`,
    formatSlashCommandsSection(story),
    '',
    `## 7. MANDATORY \`/save\` JSON SNAPSHOT CONTRACT (ARCKEEPER SYNC)`,
    `Whenever the player sends \`/save\`, pause the narrative and reply with **ONLY** a single valid JSON block wrapped in \`\`\`json ... \`\`\` matching this exact schema (no trailing commas, valid double quotes, upsert characters/factions by exact \`name\` and codex by exact \`title\`):`,
    '',
    '```json',
    SAVE_SNAPSHOT_SCHEMA_BLOCK,
    '```',
    ''
  );

  if (mode === 'launch') {
    lines.push(
      `---`,
      `**LAUNCH INSTRUCTION:** Begin **Episode ${story.currentEpisode}: ${story.sceneTitle}** immediately by presenting a polished, atmospheric rendition of the Opening Introduction above, render the compact HUD footer, and await my first action as **${story.protagonist.name}**.`
    );
  } else {
    lines.push(
      `---`,
      `**RESUME INSTRUCTION:** Confirm continuity seamlessly by opening right where Episode ${story.currentEpisode} left off (at **${story.location}**), briefly re-anchoring the sensory atmosphere and cliffhanger without repeating old exposition, render the compact HUD footer, and await my next move.`
    );
  }

  return lines.join('\n');
}

export function buildIllustratePrompt(story: Story, extraFocus?: string): string {
  const presentChars = story.characters
    .slice(0, 3)
    .map((c) => `${c.name} (${c.role})`)
    .join(', ');
  return [
    `/illustrate`,
    `Style: ${story.blueprint.visualStyle}`,
    `Scene: ${story.sceneTitle} at ${story.location}`,
    `Protagonist: ${story.protagonist.name}${story.protagonist.appearance ? ` — ${story.protagonist.appearance}` : ''}`,
    ...(presentChars ? [`Cast context: ${presentChars}`] : []),
    `Atmosphere: ${story.protagonist.hud.mood || 'Cinematic'}, ${story.protagonist.hud.timeOfDay || 'Daylight'}, ${story.protagonist.hud.weather || 'Clear skies'}`,
    ...(extraFocus?.trim() ? [`Focus Moment: ${extraFocus.trim()}`] : []),
  ].join('\n');
}
