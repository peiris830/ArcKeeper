import type { SnapshotRecord, StoryBackupBundle } from '../../types/snapshot';
import type { BookChapter, EpisodeRecord, Story } from '../../types/story';

export type Unsubscribe = () => void;

export interface DuplicateOptions {
  newTitle?: string;
  branchedFrom?: string;
  overrideStoryState?: Story;
  copyEpisodesUpTo?: number;
}

export interface StoryRepository {
  readonly mode: 'cloud' | 'local';

  // Stories
  listStories(): Promise<Story[]>;
  subscribeStories(onChange: (stories: Story[]) => void, onError?: (err: Error) => void): Unsubscribe;
  getStory(storyId: string): Promise<Story | null>;
  subscribeStory(
    storyId: string,
    onChange: (story: Story | null) => void,
    onError?: (err: Error) => void
  ): Unsubscribe;
  saveStory(story: Story): Promise<void>;
  deleteStory(storyId: string): Promise<void>;
  duplicateStory(storyId: string, options?: DuplicateOptions): Promise<Story>;

  // Episodes subcollection
  listEpisodes(storyId: string): Promise<EpisodeRecord[]>;
  subscribeEpisodes(
    storyId: string,
    onChange: (episodes: EpisodeRecord[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe;
  saveEpisode(storyId: string, episode: EpisodeRecord): Promise<void>;
  deleteEpisode(storyId: string, episodeId: string): Promise<void>;

  // Snapshots subcollection
  listSnapshots(storyId: string): Promise<SnapshotRecord[]>;
  subscribeSnapshots(
    storyId: string,
    onChange: (snapshots: SnapshotRecord[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe;
  saveSnapshotRecord(storyId: string, snapshot: SnapshotRecord): Promise<void>;
  deleteSnapshotRecord(storyId: string, snapshotId: string): Promise<void>;

  // Book Chapters subcollection (unlimited book/series length!)
  listChapters(storyId: string): Promise<BookChapter[]>;
  subscribeChapters(
    storyId: string,
    onChange: (chapters: BookChapter[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe;
  saveChapter(storyId: string, chapter: BookChapter): Promise<void>;
  deleteChapter(storyId: string, chapterId: string): Promise<void>;

  // Full JSON backup export/import
  exportStoryBundle(storyId: string): Promise<StoryBackupBundle>;
  importStoryBundle(bundle: StoryBackupBundle): Promise<Story>;
}
