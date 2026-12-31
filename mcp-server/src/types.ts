import { randomUUID } from 'node:crypto';

export type StatBlock = Record<string, number>;

export interface AbilityItem {
  id: string;
  name: string;
  tier: string;
  description: string;
  cost?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  category?: string;
  description?: string;
  equipped?: boolean;
}

export interface ProtagonistHud {
  hp: number;
  maxHp: number;
  energyLabel: string;
  energyValue: string;
  mood?: string;
  weather?: string;
  timeOfDay?: string;
}

export interface ProtagonistSheet {
  name: string;
  title: string;
  level: number;
  appearance?: string;
  stats: StatBlock;
  abilities: AbilityItem[];
  passiveTraits: string[];
  hud: ProtagonistHud;
  inventory: InventoryItem[];
}

export interface CharacterRelation {
  id: string;
  name: string;
  role: string;
  faction: string;
  affinity: number;
  status: string;
  notes: string;
  archetype?: string;
  speechStyle?: string;
  secret?: string;
  avatarUrl?: string;
  memories?: string[];
}

export interface FactionReputation {
  id: string;
  name: string;
  reputation: number;
  stance: string;
  notes: string;
}

export type CodexCategory =
  | 'Rule'
  | 'Economy'
  | 'Location'
  | 'Politics'
  | 'Culture'
  | 'History'
  | 'Bestiary'
  | 'Artifact'
  | 'Technique'
  | 'Clue'
  | 'Lore';

export interface CodexEntry {
  id: string;
  category: CodexCategory;
  title: string;
  summary: string;
  keywords?: string[];
  pinned?: boolean;
}

export interface WorldMemory {
  id: string;
  title: string;
  choice: string;
  consequence: string;
  episode?: number;
  pinned: boolean;
}

export type SlashCommandCategory = 'core' | 'narrative' | 'meta' | 'custom';

export interface SlashCommand {
  id: string;
  command: string;
  description: string;
  behaviorRule: string;
  category: SlashCommandCategory;
  enabled: boolean;
}

export interface EpisodeRecord {
  id: string;
  episodeNumber: number;
  title: string;
  summary: string;
  keyChoices: string[];
  cliffhanger: string;
  activeThreads: string[];
  savedExcerpts: string[];
  sceneImageUrl?: string;
  bgmMood?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoryBlueprint {
  title: string;
  genre: string;
  tone: string;
  visualStyle: string;
  premise: string;
  powerSystem: string;
  openingIntro: string;
  outputLanguage: string;
  narrativePov: string;
  responseLength: string;
  customSystemRules?: string;
  coverImageUrl?: string;
  bgmPreset?: string;
}

export type BookFormat =
  | 'light-novel'
  | 'web-novel'
  | 'epic-novel'
  | 'anime-screenplay'
  | 'manga-storyboard'
  | 'cyoa-gamebook'
  | 'visual-novel-script';

export type PlotDirection =
  | 'canon-faithful'
  | 'dark-twist'
  | 'romance-spotlight'
  | 'slice-of-life'
  | 'rival-pov'
  | 'custom-divergence';

export interface BookChapter {
  id: string;
  volumeNumber?: number;
  volumeTitle?: string;
  chapterNumber: number;
  title: string;
  format: BookFormat;
  plotDirection: PlotDirection;
  routeLabel?: string;
  divergenceNote?: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Story {
  id: string;
  blueprint: StoryBlueprint;
  currentEpisode: number;
  sceneTitle: string;
  location: string;
  threatLevel: string;
  protagonist: ProtagonistSheet;
  characters: CharacterRelation[];
  factions: FactionReputation[];
  codex: CodexEntry[];
  worldMemories: WorldMemory[];
  slashCommands: SlashCommand[];
  bookChapters?: BookChapter[];
  branchedFrom?: string;
  createdAt: string;
  updatedAt: string;
}

export type SaveSnapshotAbilityInput =
  | string
  | {
      name: string;
      tier?: string;
      description?: string;
      cost?: string;
    };

export type SaveSnapshotInventoryInput =
  | string
  | {
      name: string;
      quantity?: number;
      category?: string;
      description?: string;
      equipped?: boolean;
    };

export interface SaveSnapshot {
  episode: number;
  sceneTitle: string;
  location: string;
  threatLevel: string;
  hud: {
    hp: number;
    maxHp: number;
    energyLabel: string;
    energyValue: string | number;
  };
  stats: Record<string, number>;
  abilities: SaveSnapshotAbilityInput[];
  inventory: SaveSnapshotInventoryInput[];
  characters: {
    name: string;
    role: string;
    faction: string;
    affinity: number;
    status: string;
    notes: string;
    archetype?: string;
    newMemory?: string;
  }[];
  factions: {
    name: string;
    reputation: number;
    stance: string;
    notes: string;
  }[];
  codex: {
    category: string;
    title: string;
    summary: string;
    keywords?: string[];
  }[];
  episodeRecap: {
    episodeNumber: number;
    title: string;
    summary: string;
    cliffhanger: string;
    activeThreads: string[];
    keyChoices?: string[];
  };
  worldMemories?: {
    title: string;
    choice: string;
    consequence: string;
  }[];
  sceneMood?: string;
  timeOfDay?: string;
  weather?: string;
}

export interface SnapshotRecord {
  id: string;
  label: string;
  source: 'import' | 'manual' | 'pre-rollback';
  createdAt: string;
  importedPayload?: SaveSnapshot;
  fullStoryState: Story;
}

export function createId(prefix = 'id'): string {
  return `${prefix}_${randomUUID().slice(0, 12)}`;
}

export function calcD20Modifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function formatModifier(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function getAffinityLabel(affinity: number): string {
  if (affinity <= -60) return 'Nemesis / Hostile';
  if (affinity <= -20) return 'Wary / Distrustful';
  if (affinity < 20) return 'Neutral';
  if (affinity < 60) return 'Friendly / Allied';
  if (affinity < 85) return 'Close / Deep Trust';
  return 'Devoted / Soulbound';
}
