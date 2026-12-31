import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import {
  createId,
  type BookChapter,
  type EpisodeRecord,
  type SaveSnapshot,
  type SnapshotRecord,
  type Story,
} from '../types.js';
import { applySaveSnapshot } from '../engine/storyEngine.js';

function stripUndefined<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export interface AdminStoryRepo {
  listStories(): Promise<Story[]>;
  getStory(storyId: string): Promise<Story | null>;
  saveStory(story: Story): Promise<void>;
  listEpisodes(storyId: string): Promise<EpisodeRecord[]>;
  saveEpisode(storyId: string, episode: EpisodeRecord): Promise<void>;
  listSnapshots(storyId: string): Promise<SnapshotRecord[]>;
  saveSnapshot(storyId: string, snapshot: SnapshotRecord): Promise<void>;
  listChapters(storyId: string): Promise<BookChapter[]>;
  saveChapter(storyId: string, chapter: BookChapter): Promise<void>;
  commitSaveSnapshot(
    storyId: string,
    payload: SaveSnapshot
  ): Promise<{
    updatedStory: Story;
    upsertedEpisode: EpisodeRecord;
    checkpoint: SnapshotRecord;
    summaryLines: string[];
  }>;
  branchStory(
    storyId: string,
    options?: { newTitle?: string; fromEpisode?: number }
  ): Promise<Story>;
}

/**
 * Firestore Admin Repository operating strictly under users/{ownerUid}/stories/...
 * Uses Application Default Credentials (ADC) automatically on Cloud Run.
 */
export class FirestoreAdminRepository implements AdminStoryRepo {
  private readonly db: Firestore;
  private readonly ownerUid: string;

  constructor(ownerUid: string, projectId?: string) {
    if (!ownerUid) {
      throw new Error('ARCKEEPER_OWNER_UID is required to initialize FirestoreAdminRepository.');
    }
    if (getApps().length === 0) {
      initializeApp({
        credential: applicationDefault(),
        projectId: projectId || process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT,
      });
    }
    this.db = getFirestore();
    this.ownerUid = ownerUid;
  }

  private storiesCol() {
    return this.db.collection('users').doc(this.ownerUid).collection('stories');
  }

  private storyDoc(storyId: string) {
    return this.storiesCol().doc(storyId);
  }

  private episodesCol(storyId: string) {
    return this.storyDoc(storyId).collection('episodes');
  }

  private snapshotsCol(storyId: string) {
    return this.storyDoc(storyId).collection('snapshots');
  }

  private chaptersCol(storyId: string) {
    return this.storyDoc(storyId).collection('chapters');
  }

  async listStories(): Promise<Story[]> {
    const snap = await this.storiesCol().orderBy('updatedAt', 'desc').get();
    return snap.docs.map((d) => {
      const data = d.data() as Story;
      return { ...data, worldMemories: data.worldMemories ?? [], id: d.id };
    });
  }

  async getStory(storyId: string): Promise<Story | null> {
    const snap = await this.storyDoc(storyId).get();
    if (!snap.exists) return null;
    const data = snap.data() as Story;
    return { ...data, worldMemories: data.worldMemories ?? [], id: snap.id };
  }

  async saveStory(story: Story): Promise<void> {
    const payload = stripUndefined({
      ...story,
      updatedAt: new Date().toISOString(),
    });
    await this.storyDoc(story.id).set(payload);
  }

  async listEpisodes(storyId: string): Promise<EpisodeRecord[]> {
    const snap = await this.episodesCol(storyId).orderBy('episodeNumber', 'asc').get();
    return snap.docs.map((d) => ({ ...(d.data() as EpisodeRecord), id: d.id }));
  }

  async saveEpisode(storyId: string, episode: EpisodeRecord): Promise<void> {
    const payload = stripUndefined({
      ...episode,
      updatedAt: new Date().toISOString(),
    });
    await this.episodesCol(storyId).doc(episode.id).set(payload);
  }

  async listSnapshots(storyId: string): Promise<SnapshotRecord[]> {
    const snap = await this.snapshotsCol(storyId).orderBy('createdAt', 'desc').get();
    return snap.docs.map((d) => ({ ...(d.data() as SnapshotRecord), id: d.id }));
  }

  async saveSnapshot(storyId: string, snapshot: SnapshotRecord): Promise<void> {
    await this.snapshotsCol(storyId).doc(snapshot.id).set(stripUndefined(snapshot));
  }

  async listChapters(storyId: string): Promise<BookChapter[]> {
    const [story, snap] = await Promise.all([
      this.getStory(storyId),
      this.chaptersCol(storyId).get(),
    ]);
    const byId = new Map<string, BookChapter>();
    for (const ch of story?.bookChapters ?? []) byId.set(ch.id, ch);
    for (const d of snap.docs) {
      byId.set(d.id, { ...(d.data() as BookChapter), id: d.id });
    }
    return [...byId.values()].sort(
      (a, b) => (a.volumeNumber ?? 1) - (b.volumeNumber ?? 1) || a.chapterNumber - b.chapterNumber
    );
  }

  async saveChapter(storyId: string, chapter: BookChapter): Promise<void> {
    await this.chaptersCol(storyId).doc(chapter.id).set(
      stripUndefined({
        ...chapter,
        updatedAt: new Date().toISOString(),
      })
    );
  }

  async commitSaveSnapshot(storyId: string, payload: SaveSnapshot) {
    const story = await this.getStory(storyId);
    if (!story) {
      throw new Error(`Story "${storyId}" not found.`);
    }

    const [episodes, existingSnapshots] = await Promise.all([
      this.listEpisodes(storyId),
      this.listSnapshots(storyId),
    ]);

    const { updatedStory, upsertedEpisode, summaryLines } = applySaveSnapshot(
      story,
      episodes,
      payload
    );

    const batch = this.db.batch();

    if (existingSnapshots.length === 0) {
      const baseline: SnapshotRecord = {
        id: createId('snap'),
        label: `Baseline before Ep. ${payload.episode} MCP save`,
        source: 'pre-rollback',
        createdAt: new Date(Date.now() - 1000).toISOString(),
        fullStoryState: structuredClone(story),
      };
      batch.set(this.snapshotsCol(storyId).doc(baseline.id), stripUndefined(baseline));
    }

    const checkpoint: SnapshotRecord = {
      id: createId('snap'),
      label: `Ep. ${payload.episode}: ${payload.sceneTitle} (MCP /save)`,
      source: 'import',
      createdAt: new Date().toISOString(),
      importedPayload: payload,
      fullStoryState: structuredClone(updatedStory),
    };

    batch.set(this.storyDoc(storyId), stripUndefined(updatedStory));
    batch.set(this.episodesCol(storyId).doc(upsertedEpisode.id), stripUndefined(upsertedEpisode));
    batch.set(this.snapshotsCol(storyId).doc(checkpoint.id), stripUndefined(checkpoint));

    await batch.commit();
    return { updatedStory, upsertedEpisode, checkpoint, summaryLines };
  }

  async branchStory(
    storyId: string,
    options?: { newTitle?: string; fromEpisode?: number }
  ): Promise<Story> {
    const source = await this.getStory(storyId);
    if (!source) {
      throw new Error(`Story "${storyId}" not found.`);
    }
    const sourceEpisodes = await this.listEpisodes(storyId);
    const filteredEpisodes =
      options?.fromEpisode !== undefined
        ? sourceEpisodes.filter((e) => e.episodeNumber <= options.fromEpisode!)
        : sourceEpisodes;

    const now = new Date().toISOString();
    const newId = createId('story');
    const cloned: Story = stripUndefined({
      ...structuredClone(source),
      id: newId,
      blueprint: {
        ...structuredClone(source.blueprint),
        title: options?.newTitle?.trim() || `${source.blueprint.title} (What-If Branch)`,
      },
      currentEpisode: options?.fromEpisode ?? source.currentEpisode,
      branchedFrom: `${source.blueprint.title} (Ep. ${options?.fromEpisode ?? source.currentEpisode})`,
      createdAt: now,
      updatedAt: now,
    });

    const batch = this.db.batch();
    batch.set(this.storyDoc(newId), cloned);
    for (const ep of filteredEpisodes) {
      const epId = createId('ep');
      batch.set(this.episodesCol(newId).doc(epId), stripUndefined({ ...ep, id: epId }));
    }
    await batch.commit();

    return cloned;
  }
}

/**
 * In-memory repository for local dry-run smoke testing without GCP credentials.
 */
export class InMemoryAdminRepository implements AdminStoryRepo {
  private stories = new Map<string, Story>();
  private episodes = new Map<string, EpisodeRecord[]>();
  private snapshots = new Map<string, SnapshotRecord[]>();
  private chapters = new Map<string, BookChapter[]>();

  async listStories(): Promise<Story[]> {
    return [...this.stories.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getStory(storyId: string): Promise<Story | null> {
    return this.stories.get(storyId) ?? null;
  }

  async saveStory(story: Story): Promise<void> {
    this.stories.set(story.id, { ...story, updatedAt: new Date().toISOString() });
  }

  async listEpisodes(storyId: string): Promise<EpisodeRecord[]> {
    return [...(this.episodes.get(storyId) ?? [])].sort(
      (a, b) => a.episodeNumber - b.episodeNumber
    );
  }

  async saveEpisode(storyId: string, episode: EpisodeRecord): Promise<void> {
    const list = [...(this.episodes.get(storyId) ?? [])];
    const idx = list.findIndex((e) => e.id === episode.id);
    if (idx >= 0) list[idx] = episode;
    else list.push(episode);
    this.episodes.set(storyId, list);
  }

  async listSnapshots(storyId: string): Promise<SnapshotRecord[]> {
    return [...(this.snapshots.get(storyId) ?? [])].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }

  async saveSnapshot(storyId: string, snapshot: SnapshotRecord): Promise<void> {
    const list = [...(this.snapshots.get(storyId) ?? [])];
    list.unshift(snapshot);
    this.snapshots.set(storyId, list);
  }

  async listChapters(storyId: string): Promise<BookChapter[]> {
    const story = this.stories.get(storyId);
    const byId = new Map<string, BookChapter>();
    for (const ch of story?.bookChapters ?? []) byId.set(ch.id, ch);
    for (const ch of this.chapters.get(storyId) ?? []) byId.set(ch.id, ch);
    return [...byId.values()].sort(
      (a, b) => (a.volumeNumber ?? 1) - (b.volumeNumber ?? 1) || a.chapterNumber - b.chapterNumber
    );
  }

  async saveChapter(storyId: string, chapter: BookChapter): Promise<void> {
    const list = [...(this.chapters.get(storyId) ?? [])];
    const idx = list.findIndex((c) => c.id === chapter.id);
    if (idx >= 0) list[idx] = chapter;
    else list.push(chapter);
    this.chapters.set(storyId, list);
  }

  async commitSaveSnapshot(storyId: string, payload: SaveSnapshot) {
    const story = await this.getStory(storyId);
    if (!story) throw new Error(`Story "${storyId}" not found.`);
    const episodes = await this.listEpisodes(storyId);
    const { updatedStory, upsertedEpisode, summaryLines } = applySaveSnapshot(
      story,
      episodes,
      payload
    );
    const checkpoint: SnapshotRecord = {
      id: createId('snap'),
      label: `Ep. ${payload.episode}: ${payload.sceneTitle} (MCP /save)`,
      source: 'import',
      createdAt: new Date().toISOString(),
      importedPayload: payload,
      fullStoryState: structuredClone(updatedStory),
    };
    await this.saveStory(updatedStory);
    await this.saveEpisode(storyId, upsertedEpisode);
    await this.saveSnapshot(storyId, checkpoint);
    return { updatedStory, upsertedEpisode, checkpoint, summaryLines };
  }

  async branchStory(
    storyId: string,
    options?: { newTitle?: string; fromEpisode?: number }
  ): Promise<Story> {
    const source = await this.getStory(storyId);
    if (!source) throw new Error(`Story "${storyId}" not found.`);
    const now = new Date().toISOString();
    const newId = createId('story');
    const cloned: Story = {
      ...structuredClone(source),
      id: newId,
      blueprint: {
        ...structuredClone(source.blueprint),
        title: options?.newTitle?.trim() || `${source.blueprint.title} (What-If Branch)`,
      },
      branchedFrom: `${source.blueprint.title} (Ep. ${options?.fromEpisode ?? source.currentEpisode})`,
      createdAt: now,
      updatedAt: now,
    };
    await this.saveStory(cloned);
    return cloned;
  }
}
