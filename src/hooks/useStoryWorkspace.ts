import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { applySaveSnapshot } from '../engine/saveImporter';
import type { SaveSnapshot, SnapshotRecord } from '../types/snapshot';
import { createId, type BookChapter, type EpisodeRecord, type Story } from '../types/story';

export function useStoryWorkspace(storyId: string) {
  const { repository } = useAuth();
  const [story, setStory] = useState<Story | null>(null);
  const [episodes, setEpisodes] = useState<EpisodeRecord[]>([]);
  const [snapshots, setSnapshots] = useState<SnapshotRecord[]>([]);
  const [subChapters, setSubChapters] = useState<BookChapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingState, setSavingState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    let storyLoaded = false;

    const unsubStory = repository.subscribeStory(
      storyId,
      (doc) => {
        setStory(doc);
        if (!storyLoaded) {
          storyLoaded = true;
          setLoading(false);
        }
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    const unsubEpisodes = repository.subscribeEpisodes(storyId, setEpisodes, (err) =>
      setError(err.message)
    );
    const unsubSnapshots = repository.subscribeSnapshots(storyId, setSnapshots, (err) =>
      setError(err.message)
    );
    const unsubChapters = repository.subscribeChapters(
      storyId,
      setSubChapters,
      (err) => {
        // Gracefully ignore if Firestore rules haven't published chapters subcollection yet
        console.warn('Chapters subcollection listener warning:', err.message);
      }
    );

    return () => {
      unsubStory();
      unsubEpisodes();
      unsubSnapshots();
      unsubChapters();
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [repository, storyId]);

  const updateStory = useCallback(
    (updater: Story | ((prev: Story) => Story), immediate = false) => {
      setStory((prev) => {
        if (!prev) return prev;
        const next = typeof updater === 'function' ? updater(prev) : updater;
        const stamped: Story = { ...next, updatedAt: new Date().toISOString() };

        setSavingState('saving');
        if (saveTimerRef.current) {
          window.clearTimeout(saveTimerRef.current);
        }

        const commit = async () => {
          try {
            await repository.saveStory(stamped);
            setSavingState('saved');
          } catch (err) {
            setSavingState('error');
            setError(err instanceof Error ? err.message : 'Failed to save story.');
          }
        };

        if (immediate) {
          void commit();
        } else {
          saveTimerRef.current = window.setTimeout(() => {
            void commit();
          }, 350);
        }

        return stamped;
      });
    },
    [repository]
  );

  const saveEpisode = useCallback(
    async (episode: EpisodeRecord) => {
      setSavingState('saving');
      await repository.saveEpisode(storyId, episode);
      setSavingState('saved');
    },
    [repository, storyId]
  );

  const deleteEpisode = useCallback(
    async (episodeId: string) => {
      await repository.deleteEpisode(storyId, episodeId);
    },
    [repository, storyId]
  );

  const createManualCheckpoint = useCallback(
    async (label?: string) => {
      if (!story) return;
      const record: SnapshotRecord = {
        id: createId('snap'),
        label: label?.trim() || `Manual Checkpoint — Ep. ${story.currentEpisode} (${story.sceneTitle})`,
        source: 'manual',
        createdAt: new Date().toISOString(),
        fullStoryState: structuredClone(story),
      };
      await repository.saveSnapshotRecord(storyId, record);
    },
    [repository, story, storyId]
  );

  const commitSaveSnapshot = useCallback(
    async (payload: SaveSnapshot) => {
      if (!story) throw new Error('Story is not loaded.');
      setSavingState('saving');

      // 1. Apply the snapshot cleanly to produce next state + upserted episode
      const { updatedStory, upsertedEpisode } = applySaveSnapshot(story, episodes, payload);

      // 2. Store a checkpoint capturing the imported state AND payload for history & rollback
      // Also preserve pre-import state if no snapshots exist yet so user can always roll back to Ep 1 baseline
      if (snapshots.length === 0) {
        await repository.saveSnapshotRecord(storyId, {
          id: createId('snap'),
          label: `Baseline before Ep. ${payload.episode} import`,
          source: 'pre-rollback',
          createdAt: new Date(Date.now() - 1000).toISOString(),
          fullStoryState: structuredClone(story),
        });
      }

      const importCheckpoint: SnapshotRecord = {
        id: createId('snap'),
        label: `Ep. ${payload.episode}: ${payload.sceneTitle}`,
        source: 'import',
        createdAt: new Date().toISOString(),
        importedPayload: payload,
        fullStoryState: structuredClone(updatedStory),
      };

      await Promise.all([
        repository.saveStory(updatedStory),
        repository.saveEpisode(storyId, upsertedEpisode),
        repository.saveSnapshotRecord(storyId, importCheckpoint),
      ]);

      setStory(updatedStory);
      setSavingState('saved');
      return { updatedStory, upsertedEpisode, importCheckpoint };
    },
    [episodes, repository, snapshots.length, story, storyId]
  );

  const rollbackToSnapshot = useCallback(
    async (snapshot: SnapshotRecord) => {
      if (!story) return;
      setSavingState('saving');

      // Save safety checkpoint of current state before rolling back
      const safetySnap: SnapshotRecord = {
        id: createId('snap'),
        label: `Auto-backup before rollback to "${snapshot.label}"`,
        source: 'pre-rollback',
        createdAt: new Date().toISOString(),
        fullStoryState: structuredClone(story),
      };

      const restoredStory: Story = {
        ...structuredClone(snapshot.fullStoryState),
        id: story.id,
        updatedAt: new Date().toISOString(),
      };

      await Promise.all([
        repository.saveSnapshotRecord(storyId, safetySnap),
        repository.saveStory(restoredStory),
      ]);

      setStory(restoredStory);
      setSavingState('saved');
    },
    [repository, story, storyId]
  );

  const deleteSnapshot = useCallback(
    async (snapshotId: string) => {
      await repository.deleteSnapshotRecord(storyId, snapshotId);
    },
    [repository, storyId]
  );

  const branchFromSnapshot = useCallback(
    async (snapshot: SnapshotRecord, branchTitle?: string) => {
      return repository.duplicateStory(storyId, {
        newTitle: branchTitle || `${snapshot.fullStoryState.blueprint.title} (What-If Branch)`,
        branchedFrom: `${snapshot.fullStoryState.blueprint.title} — ${snapshot.label}`,
        overrideStoryState: snapshot.fullStoryState,
        copyEpisodesUpTo: snapshot.fullStoryState.currentEpisode,
      });
    },
    [repository, storyId]
  );

  // Merge unlimited subcollection chapters + any legacy inline story.bookChapters seamlessly
  const chapters = useMemo(() => {
    const byId = new Map<string, BookChapter>();
    for (const ch of story?.bookChapters ?? []) byId.set(ch.id, ch);
    for (const ch of subChapters) byId.set(ch.id, ch);
    return [...byId.values()].sort(
      (a, b) => (a.volumeNumber ?? 1) - (b.volumeNumber ?? 1) || a.chapterNumber - b.chapterNumber
    );
  }, [story?.bookChapters, subChapters]);

  const saveChapter = useCallback(
    async (chapter: BookChapter) => {
      setSavingState('saving');
      try {
        await repository.saveChapter(storyId, chapter);
        // Clean up duplicate if it existed in legacy inline array
        if (story?.bookChapters?.some((c) => c.id === chapter.id)) {
          updateStory(
            (prev) => ({
              ...prev,
              bookChapters: (prev.bookChapters ?? []).filter((c) => c.id !== chapter.id),
            }),
            true
          );
        }
        setSavingState('saved');
      } catch (err) {
        // Fallback: if Firestore rules haven't added /chapters yet, store inline so user never loses work!
        console.warn('Falling back to inline bookChapters save:', err);
        updateStory((prev) => {
          const list = [...(prev.bookChapters ?? [])];
          const idx = list.findIndex((c) => c.id === chapter.id);
          if (idx >= 0) list[idx] = chapter;
          else list.push(chapter);
          return { ...prev, bookChapters: list };
        }, true);
      }
    },
    [repository, story?.bookChapters, storyId, updateStory]
  );

  const deleteChapter = useCallback(
    async (chapterId: string) => {
      try {
        await repository.deleteChapter(storyId, chapterId);
      } catch {
        // ignore if only inline
      }
      if (story?.bookChapters?.some((c) => c.id === chapterId)) {
        updateStory(
          (prev) => ({
            ...prev,
            bookChapters: (prev.bookChapters ?? []).filter((c) => c.id !== chapterId),
          }),
          true
        );
      }
    },
    [repository, story?.bookChapters, storyId, updateStory]
  );

  return {
    story,
    episodes,
    snapshots,
    chapters,
    loading,
    savingState,
    error,
    updateStory,
    saveEpisode,
    deleteEpisode,
    saveChapter,
    deleteChapter,
    createManualCheckpoint,
    commitSaveSnapshot,
    rollbackToSnapshot,
    deleteSnapshot,
    branchFromSnapshot,
  };
}
