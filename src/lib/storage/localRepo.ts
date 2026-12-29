import type { SnapshotRecord, StoryBackupBundle } from '../../types/snapshot';
import { createId, type EpisodeRecord, type Story } from '../../types/story';
import type { DuplicateOptions, StoryRepository, Unsubscribe } from './repository';

const STORAGE_KEY = 'arckeeper_local_v1';

interface LocalDatabase {
  stories: Record<string, Story>;
  episodes: Record<string, EpisodeRecord[]>;
  snapshots: Record<string, SnapshotRecord[]>;
}

const listeners = new Set<() => void>();

function readDb(): LocalDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { stories: {}, episodes: {}, snapshots: {} };
    }
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    return {
      stories: parsed.stories ?? {},
      episodes: parsed.episodes ?? {},
      snapshots: parsed.snapshots ?? {},
    };
  } catch {
    return { stories: {}, episodes: {}, snapshots: {} };
  }
}

function writeDb(db: LocalDatabase): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  listeners.forEach((fn) => fn());
}

function sortStories(stories: Story[]): Story[] {
  return [...stories].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function sortEpisodes(episodes: EpisodeRecord[]): EpisodeRecord[] {
  return [...episodes].sort((a, b) => a.episodeNumber - b.episodeNumber || a.createdAt.localeCompare(b.createdAt));
}

function sortSnapshots(snapshots: SnapshotRecord[]): SnapshotRecord[] {
  return [...snapshots].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export class LocalStoryRepository implements StoryRepository {
  readonly mode = 'local' as const;

  private subscribeInternal(callback: () => void): Unsubscribe {
    listeners.add(callback);
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) callback();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(callback);
      window.removeEventListener('storage', onStorage);
    };
  }

  async listStories(): Promise<Story[]> {
    return sortStories(Object.values(readDb().stories));
  }

  subscribeStories(onChange: (stories: Story[]) => void): Unsubscribe {
    const emit = () => onChange(sortStories(Object.values(readDb().stories)));
    emit();
    return this.subscribeInternal(emit);
  }

  async getStory(storyId: string): Promise<Story | null> {
    return readDb().stories[storyId] ?? null;
  }

  subscribeStory(storyId: string, onChange: (story: Story | null) => void): Unsubscribe {
    const emit = () => onChange(readDb().stories[storyId] ?? null);
    emit();
    return this.subscribeInternal(emit);
  }

  async saveStory(story: Story): Promise<void> {
    const db = readDb();
    db.stories[story.id] = {
      ...story,
      updatedAt: new Date().toISOString(),
    };
    writeDb(db);
  }

  async deleteStory(storyId: string): Promise<void> {
    const db = readDb();
    delete db.stories[storyId];
    delete db.episodes[storyId];
    delete db.snapshots[storyId];
    writeDb(db);
  }

  async duplicateStory(storyId: string, options?: DuplicateOptions): Promise<Story> {
    const db = readDb();
    const source = options?.overrideStoryState ?? db.stories[storyId];
    if (!source) {
      throw new Error('Story not found to duplicate.');
    }

    const now = new Date().toISOString();
    const newId = createId('story');
    const cloned: Story = {
      ...structuredClone(source),
      id: newId,
      blueprint: {
        ...structuredClone(source.blueprint),
        title: options?.newTitle ?? `${source.blueprint.title} (Branch)`,
      },
      branchedFrom:
        options?.branchedFrom ??
        `${source.blueprint.title} (Ep. ${source.currentEpisode})`,
      createdAt: now,
      updatedAt: now,
    };

    const sourceEpisodes = db.episodes[storyId] ?? [];
    const filteredEpisodes =
      options?.copyEpisodesUpTo !== undefined
        ? sourceEpisodes.filter((ep) => ep.episodeNumber <= options.copyEpisodesUpTo!)
        : sourceEpisodes;

    db.stories[newId] = cloned;
    db.episodes[newId] = filteredEpisodes.map((ep) => ({
      ...structuredClone(ep),
      id: createId('ep'),
    }));
    db.snapshots[newId] = [];
    writeDb(db);

    return cloned;
  }

  async listEpisodes(storyId: string): Promise<EpisodeRecord[]> {
    return sortEpisodes(readDb().episodes[storyId] ?? []);
  }

  subscribeEpisodes(storyId: string, onChange: (episodes: EpisodeRecord[]) => void): Unsubscribe {
    const emit = () => onChange(sortEpisodes(readDb().episodes[storyId] ?? []));
    emit();
    return this.subscribeInternal(emit);
  }

  async saveEpisode(storyId: string, episode: EpisodeRecord): Promise<void> {
    const db = readDb();
    const list = [...(db.episodes[storyId] ?? [])];
    const idx = list.findIndex((e) => e.id === episode.id);
    const updated: EpisodeRecord = {
      ...episode,
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) {
      list[idx] = updated;
    } else {
      list.push(updated);
    }
    db.episodes[storyId] = list;
    writeDb(db);
  }

  async deleteEpisode(storyId: string, episodeId: string): Promise<void> {
    const db = readDb();
    db.episodes[storyId] = (db.episodes[storyId] ?? []).filter((e) => e.id !== episodeId);
    writeDb(db);
  }

  async listSnapshots(storyId: string): Promise<SnapshotRecord[]> {
    return sortSnapshots(readDb().snapshots[storyId] ?? []);
  }

  subscribeSnapshots(storyId: string, onChange: (snapshots: SnapshotRecord[]) => void): Unsubscribe {
    const emit = () => onChange(sortSnapshots(readDb().snapshots[storyId] ?? []));
    emit();
    return this.subscribeInternal(emit);
  }

  async saveSnapshotRecord(storyId: string, snapshot: SnapshotRecord): Promise<void> {
    const db = readDb();
    const list = [...(db.snapshots[storyId] ?? [])];
    const idx = list.findIndex((s) => s.id === snapshot.id);
    if (idx >= 0) {
      list[idx] = snapshot;
    } else {
      list.unshift(snapshot);
    }
    db.snapshots[storyId] = list;
    writeDb(db);
  }

  async deleteSnapshotRecord(storyId: string, snapshotId: string): Promise<void> {
    const db = readDb();
    db.snapshots[storyId] = (db.snapshots[storyId] ?? []).filter((s) => s.id !== snapshotId);
    writeDb(db);
  }

  async exportStoryBundle(storyId: string): Promise<StoryBackupBundle> {
    const db = readDb();
    const story = db.stories[storyId];
    if (!story) throw new Error('Story not found for export.');
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      story: structuredClone(story),
      episodes: sortEpisodes(db.episodes[storyId] ?? []),
      snapshots: sortSnapshots(db.snapshots[storyId] ?? []),
    };
  }

  async importStoryBundle(bundle: StoryBackupBundle): Promise<Story> {
    const db = readDb();
    const now = new Date().toISOString();
    const newId = createId('story');
    const importedStory: Story = {
      ...structuredClone(bundle.story),
      id: newId,
      worldMemories: bundle.story.worldMemories ?? [],
      updatedAt: now,
    };

    db.stories[newId] = importedStory;
    db.episodes[newId] = (bundle.episodes ?? []).map((ep) => ({
      ...structuredClone(ep),
      id: createId('ep'),
    }));
    db.snapshots[newId] = (bundle.snapshots ?? []).map((snap) => ({
      ...structuredClone(snap),
      id: createId('snap'),
    }));

    writeDb(db);
    return importedStory;
  }
}
