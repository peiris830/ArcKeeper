import type { BookChapter, EpisodeRecord, Story } from './story';

export interface SaveSnapshotHud {
  hp: number;
  maxHp: number;
  energyLabel: string;
  energyValue: string | number;
}

export interface SaveSnapshotCharacter {
  name: string;
  role: string;
  faction: string;
  affinity: number;
  status: string;
  notes: string;
  archetype?: string;
  newMemory?: string;
}

export interface SaveSnapshotFaction {
  name: string;
  reputation: number;
  stance: string;
  notes: string;
}

export interface SaveSnapshotCodex {
  category: string;
  title: string;
  summary: string;
  keywords?: string[];
}

export interface SaveSnapshotEpisodeRecap {
  episodeNumber: number;
  title: string;
  summary: string;
  cliffhanger: string;
  activeThreads: string[];
  keyChoices?: string[];
}

export interface SaveSnapshotMemory {
  title: string;
  choice: string;
  consequence: string;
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

/**
 * Standardized `/save` JSON contract shared verbatim between
 * the AI Prompt Compiler (Gemini / Claude) and the Snapshot Importer.
 */
export interface SaveSnapshot {
  episode: number;
  sceneTitle: string;
  location: string;
  threatLevel: string;
  hud: SaveSnapshotHud;
  stats: Record<string, number>;
  abilities: SaveSnapshotAbilityInput[];
  inventory: SaveSnapshotInventoryInput[];
  characters: SaveSnapshotCharacter[];
  factions: SaveSnapshotFaction[];
  codex: SaveSnapshotCodex[];
  episodeRecap: SaveSnapshotEpisodeRecap;
  // Optional atmosphere & memory extensions
  worldMemories?: SaveSnapshotMemory[];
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

export interface StoryBackupBundle {
  schemaVersion: 1;
  exportedAt: string;
  story: Story;
  episodes: EpisodeRecord[];
  snapshots: SnapshotRecord[];
  chapters?: BookChapter[];
}

export interface DiffItem {
  label: string;
  before?: string;
  after: string;
  kind: 'added' | 'updated' | 'removed' | 'info';
}

export interface SnapshotDiff {
  headlineBadges: string[];
  sceneChanges: DiffItem[];
  hudChanges: DiffItem[];
  statChanges: DiffItem[];
  abilityChanges: DiffItem[];
  inventoryChanges: DiffItem[];
  characterChanges: DiffItem[];
  factionChanges: DiffItem[];
  codexChanges: DiffItem[];
  memoryChanges: DiffItem[];
  episodeChange: {
    isNew: boolean;
    episodeNumber: number;
    title: string;
    cliffhanger: string;
  };
}
