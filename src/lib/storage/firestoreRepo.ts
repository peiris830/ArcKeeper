import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type { SnapshotRecord, StoryBackupBundle } from '../../types/snapshot';
import { createId, type BookChapter, type EpisodeRecord, type Story } from '../../types/story';
import type { DuplicateOptions, StoryRepository, Unsubscribe } from './repository';

/**
 * Strip undefined values recursively before writing to Firestore.
 */
function sanitizeForFirestore<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class FirestoreStoryRepository implements StoryRepository {
  readonly mode = 'cloud' as const;
  private readonly db: Firestore;
  private readonly uid: string;

  constructor(db: Firestore, uid: string) {
    this.db = db;
    this.uid = uid;
  }

  private storiesCol() {
    return collection(this.db, 'users', this.uid, 'stories');
  }

  private storyDoc(storyId: string) {
    return doc(this.db, 'users', this.uid, 'stories', storyId);
  }

  private episodesCol(storyId: string) {
    return collection(this.db, 'users', this.uid, 'stories', storyId, 'episodes');
  }

  private episodeDoc(storyId: string, episodeId: string) {
    return doc(this.db, 'users', this.uid, 'stories', storyId, 'episodes', episodeId);
  }

  private snapshotsCol(storyId: string) {
    return collection(this.db, 'users', this.uid, 'stories', storyId, 'snapshots');
  }

  private snapshotDoc(storyId: string, snapshotId: string) {
    return doc(this.db, 'users', this.uid, 'stories', storyId, 'snapshots', snapshotId);
  }

  private chaptersCol(storyId: string) {
    return collection(this.db, 'users', this.uid, 'stories', storyId, 'chapters');
  }

  private chapterDoc(storyId: string, chapterId: string) {
    return doc(this.db, 'users', this.uid, 'stories', storyId, 'chapters', chapterId);
  }

  async listStories(): Promise<Story[]> {
    const q = query(this.storiesCol(), orderBy('updatedAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Story;
      return {
        ...data,
        worldMemories: data.worldMemories ?? [],
        id: d.id,
      };
    });
  }

  subscribeStories(
    onChange: (stories: Story[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const q = query(this.storiesCol(), orderBy('updatedAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data() as Story;
          return {
            ...data,
            worldMemories: data.worldMemories ?? [],
            id: d.id,
          };
        });
        onChange(list);
      },
      (err) => onError?.(err)
    );
  }

  async getStory(storyId: string): Promise<Story | null> {
    const snap = await getDoc(this.storyDoc(storyId));
    if (!snap.exists()) return null;
    const data = snap.data() as Story;
    return {
      ...data,
      worldMemories: data.worldMemories ?? [],
      id: snap.id,
    };
  }

  subscribeStory(
    storyId: string,
    onChange: (story: Story | null) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    return onSnapshot(
      this.storyDoc(storyId),
      (snap) => {
        if (!snap.exists()) {
          onChange(null);
          return;
        }
        const data = snap.data() as Story;
        onChange({
          ...data,
          worldMemories: data.worldMemories ?? [],
          id: snap.id,
        });
      },
      (err) => onError?.(err)
    );
  }

  async saveStory(story: Story): Promise<void> {
    const payload = sanitizeForFirestore({
      ...story,
      updatedAt: new Date().toISOString(),
    });
    await setDoc(this.storyDoc(story.id), payload);
  }

  async deleteStory(storyId: string): Promise<void> {
    const [eps, snaps, chaps] = await Promise.all([
      getDocs(this.episodesCol(storyId)),
      getDocs(this.snapshotsCol(storyId)),
      getDocs(this.chaptersCol(storyId)),
    ]);

    const batch = writeBatch(this.db);
    eps.docs.forEach((d) => batch.delete(d.ref));
    snaps.docs.forEach((d) => batch.delete(d.ref));
    chaps.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(this.storyDoc(storyId));
    await batch.commit();
  }

  async duplicateStory(storyId: string, options?: DuplicateOptions): Promise<Story> {
    const source = options?.overrideStoryState ?? (await this.getStory(storyId));
    if (!source) throw new Error('Story not found to duplicate.');

    const now = new Date().toISOString();
    const newId = createId('story');
    const cloned: Story = sanitizeForFirestore({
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
    });

    const sourceEpisodes = await this.listEpisodes(storyId);
    const filteredEpisodes =
      options?.copyEpisodesUpTo !== undefined
        ? sourceEpisodes.filter((ep) => ep.episodeNumber <= options.copyEpisodesUpTo!)
        : sourceEpisodes;

    const batch = writeBatch(this.db);
    batch.set(this.storyDoc(newId), cloned);
    for (const ep of filteredEpisodes) {
      const newEpId = createId('ep');
      batch.set(
        this.episodeDoc(newId, newEpId),
        sanitizeForFirestore({ ...ep, id: newEpId })
      );
    }
    await batch.commit();

    return cloned;
  }

  async listEpisodes(storyId: string): Promise<EpisodeRecord[]> {
    const q = query(this.episodesCol(storyId), orderBy('episodeNumber', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as EpisodeRecord), id: d.id }));
  }

  subscribeEpisodes(
    storyId: string,
    onChange: (episodes: EpisodeRecord[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const q = query(this.episodesCol(storyId), orderBy('episodeNumber', 'asc'));
    return onSnapshot(
      q,
      (snap) => {
        onChange(snap.docs.map((d) => ({ ...(d.data() as EpisodeRecord), id: d.id })));
      },
      (err) => onError?.(err)
    );
  }

  async saveEpisode(storyId: string, episode: EpisodeRecord): Promise<void> {
    const payload = sanitizeForFirestore({
      ...episode,
      updatedAt: new Date().toISOString(),
    });
    await setDoc(this.episodeDoc(storyId, episode.id), payload);
  }

  async deleteEpisode(storyId: string, episodeId: string): Promise<void> {
    await deleteDoc(this.episodeDoc(storyId, episodeId));
  }

  async listSnapshots(storyId: string): Promise<SnapshotRecord[]> {
    const q = query(this.snapshotsCol(storyId), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as SnapshotRecord), id: d.id }));
  }

  subscribeSnapshots(
    storyId: string,
    onChange: (snapshots: SnapshotRecord[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const q = query(this.snapshotsCol(storyId), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        onChange(snap.docs.map((d) => ({ ...(d.data() as SnapshotRecord), id: d.id })));
      },
      (err) => onError?.(err)
    );
  }

  async saveSnapshotRecord(storyId: string, snapshot: SnapshotRecord): Promise<void> {
    await setDoc(this.snapshotDoc(storyId, snapshot.id), sanitizeForFirestore(snapshot));
  }

  async deleteSnapshotRecord(storyId: string, snapshotId: string): Promise<void> {
    await deleteDoc(this.snapshotDoc(storyId, snapshotId));
  }

  async listChapters(storyId: string): Promise<BookChapter[]> {
    const snap = await getDocs(this.chaptersCol(storyId));
    return snap.docs
      .map((d) => ({ ...(d.data() as BookChapter), id: d.id }))
      .sort(
        (a, b) => (a.volumeNumber ?? 1) - (b.volumeNumber ?? 1) || a.chapterNumber - b.chapterNumber
      );
  }

  subscribeChapters(
    storyId: string,
    onChange: (chapters: BookChapter[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    return onSnapshot(
      this.chaptersCol(storyId),
      (snap) => {
        const sorted = snap.docs
          .map((d) => ({ ...(d.data() as BookChapter), id: d.id }))
          .sort(
            (a, b) =>
              (a.volumeNumber ?? 1) - (b.volumeNumber ?? 1) || a.chapterNumber - b.chapterNumber
          );
        onChange(sorted);
      },
      (err) => onError?.(err)
    );
  }

  async saveChapter(storyId: string, chapter: BookChapter): Promise<void> {
    const payload = sanitizeForFirestore({
      ...chapter,
      updatedAt: new Date().toISOString(),
    });
    await setDoc(this.chapterDoc(storyId, chapter.id), payload);
  }

  async deleteChapter(storyId: string, chapterId: string): Promise<void> {
    await deleteDoc(this.chapterDoc(storyId, chapterId));
  }

  async exportStoryBundle(storyId: string): Promise<StoryBackupBundle> {
    const [story, episodes, snapshots, chapters] = await Promise.all([
      this.getStory(storyId),
      this.listEpisodes(storyId),
      this.listSnapshots(storyId),
      this.listChapters(storyId),
    ]);
    if (!story) throw new Error('Story not found for export.');
    // Merge any legacy chapters stored directly on story doc
    const byId = new Map<string, BookChapter>();
    for (const ch of story.bookChapters ?? []) byId.set(ch.id, ch);
    for (const ch of chapters) byId.set(ch.id, ch);
    const mergedChapters = [...byId.values()].sort(
      (a, b) => (a.volumeNumber ?? 1) - (b.volumeNumber ?? 1) || a.chapterNumber - b.chapterNumber
    );
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      story,
      episodes,
      snapshots,
      chapters: mergedChapters,
    };
  }

  async importStoryBundle(bundle: StoryBackupBundle): Promise<Story> {
    const now = new Date().toISOString();
    const newId = createId('story');
    const byId = new Map<string, BookChapter>();
    for (const ch of bundle.story.bookChapters ?? []) byId.set(ch.id, ch);
    for (const ch of bundle.chapters ?? []) byId.set(ch.id, ch);
    const allChapters = [...byId.values()];

    const importedStory: Story = sanitizeForFirestore({
      ...structuredClone(bundle.story),
      id: newId,
      worldMemories: bundle.story.worldMemories ?? [],
      bookChapters: [],
      updatedAt: now,
    });

    const batch = writeBatch(this.db);
    batch.set(this.storyDoc(newId), importedStory);
    for (const ep of bundle.episodes ?? []) {
      const epId = createId('ep');
      batch.set(this.episodeDoc(newId, epId), sanitizeForFirestore({ ...ep, id: epId }));
    }
    for (const snap of bundle.snapshots ?? []) {
      const snapId = createId('snap');
      batch.set(
        this.snapshotDoc(newId, snapId),
        sanitizeForFirestore({ ...snap, id: snapId })
      );
    }
    for (const ch of allChapters) {
      const chId = createId('ch');
      batch.set(this.chapterDoc(newId, chId), sanitizeForFirestore({ ...ch, id: chId }));
    }
    await batch.commit();
    return importedStory;
  }
}
