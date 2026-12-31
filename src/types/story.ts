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
  affinity: number; // -100 (Hostile) to +100 (Devoted)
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
  reputation: number; // -100 to +100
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
  keywords?: string[]; // Keyword triggers for smart context injection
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
  illustrationUrl?: string;
  illustrationCaption?: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export type MapPinType = 'city' | 'academy' | 'dungeon' | 'tavern' | 'landmark' | 'danger';

export interface WorldMapPin {
  id: string;
  label: string;
  x: number; // 0..100 percent
  y: number; // 0..100 percent
  pinType: MapPinType;
  codexId?: string;
  notes?: string;
}

export interface WorldMapData {
  imageUrl?: string;
  title?: string;
  pins: WorldMapPin[];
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
  worldMap?: WorldMapData;
  branchedFrom?: string;
  createdAt: string;
  updatedAt: string;
}

export function calcD20Modifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function formatModifier(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function getAffinityTier(affinity: number): {
  label: string;
  badgeClass: string;
  barClass: string;
} {
  if (affinity <= -60) {
    return {
      label: 'Nemesis / Hostile',
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
      barClass: 'bg-rose-500',
    };
  }
  if (affinity <= -20) {
    return {
      label: 'Wary / Distrustful',
      badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
      barClass: 'bg-orange-400',
    };
  }
  if (affinity < 20) {
    return {
      label: 'Neutral',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      barClass: 'bg-slate-400',
    };
  }
  if (affinity < 60) {
    return {
      label: 'Friendly / Allied',
      badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
      barClass: 'bg-sky-500',
    };
  }
  if (affinity < 85) {
    return {
      label: 'Close / Deep Trust',
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      barClass: 'bg-indigo-500',
    };
  }
  return {
    label: 'Devoted / Soulbound',
    badgeClass: 'bg-pink-50 text-pink-700 border-pink-200',
    barClass: 'bg-gradient-to-r from-indigo-500 to-pink-500',
  };
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
