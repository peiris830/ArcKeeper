import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  createBlankStory,
  createSovereignOfTheVoid,
  STARTER_TEMPLATES,
} from '../data/starterTemplate';
import { compileStoryPrompt } from '../engine/promptCompiler';
import type { StoryBackupBundle } from '../types/snapshot';
import type { Story } from '../types/story';

export function useStories() {
  const { repository, enterLocalPreview } = useAuth();
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const unsub = repository.subscribeStories(
      (list) => {
        setStories(list);
        setLoading(false);
      },
      (err) => {
        const msg = err.message || '';
        if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
          enterLocalPreview();
          setError(
            'Cloud Firestore sync is locked to the studio owner. Switched you to Local Preview Mode (saved in your browser).'
          );
        } else {
          setError(msg);
        }
        setLoading(false);
      }
    );
    return () => unsub();
  }, [repository, enterLocalPreview]);

  const loadSovereignTemplate = useCallback(async () => {
    const { story, episodes } = createSovereignOfTheVoid();
    await repository.saveStory(story);
    for (const ep of episodes) {
      await repository.saveEpisode(story.id, ep);
    }
    return story;
  }, [repository]);

  const loadTemplateByKey = useCallback(
    async (templateKey: string) => {
      const tpl = STARTER_TEMPLATES.find((t) => t.key === templateKey);
      if (!tpl) throw new Error('Template not found');
      const { story, episodes } = tpl.create();
      await repository.saveStory(story);
      for (const ep of episodes) {
        await repository.saveEpisode(story.id, ep);
      }
      return story;
    },
    [repository]
  );

  const createNewBlankStory = useCallback(
    async (title?: string) => {
      const { story } = createBlankStory(title);
      await repository.saveStory(story);
      return story;
    },
    [repository]
  );

  const duplicateStory = useCallback(
    async (storyId: string) => {
      return repository.duplicateStory(storyId);
    },
    [repository]
  );

  const deleteStory = useCallback(
    async (storyId: string) => {
      await repository.deleteStory(storyId);
    },
    [repository]
  );

  const copyResumePrompt = useCallback(
    async (story: Story) => {
      const episodes = await repository.listEpisodes(story.id);
      const prompt = compileStoryPrompt(story, episodes, {
        mode: episodes.length > 0 ? 'resume' : 'launch',
        targetAi: 'universal',
        codexMode: 'all',
      });
      await navigator.clipboard.writeText(prompt);
      return prompt;
    },
    [repository]
  );

  const exportStoryJson = useCallback(
    async (storyId: string) => {
      const bundle = await repository.exportStoryBundle(storyId);
      const safeName = bundle.story.blueprint.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `arckeeper-${safeName || 'story'}-ep${bundle.story.currentEpisode}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    [repository]
  );

  const importStoryJson = useCallback(
    async (file: File) => {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<StoryBackupBundle>;
      if (!parsed || !parsed.story || !parsed.story.blueprint || !parsed.story.protagonist) {
        throw new Error('Invalid ArcKeeper backup JSON file. Missing `story` blueprint/protagonist.');
      }
      const bundle: StoryBackupBundle = {
        schemaVersion: 1,
        exportedAt: parsed.exportedAt ?? new Date().toISOString(),
        story: parsed.story,
        episodes: parsed.episodes ?? [],
        snapshots: parsed.snapshots ?? [],
      };
      return repository.importStoryBundle(bundle);
    },
    [repository]
  );

  return {
    stories,
    loading,
    error,
    loadSovereignTemplate,
    loadTemplateByKey,
    createNewBlankStory,
    duplicateStory,
    deleteStory,
    copyResumePrompt,
    exportStoryJson,
    importStoryJson,
  };
}
