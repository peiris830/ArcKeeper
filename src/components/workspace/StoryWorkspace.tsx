import {
  BookOpen,
  BookOpenText,
  Download,
  FileJson,
  Heart,
  History,
  MapPin,
  ShieldAlert,
  Sparkles,
  Terminal,
  UserSquare2,
  Users,
  Wand2,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStoryMedia } from '../../hooks/useStoryMedia';
import { useStoryWorkspace } from '../../hooks/useStoryWorkspace';
import type { BookChapter, Story } from '../../types/story';
import type { WorkspaceQuickAction, WorkspaceTabId } from '../modals/CommandPaletteModal';
import { ImportSaveModal } from '../modals/ImportSaveModal';
import { PromptCompilerModal } from '../modals/PromptCompilerModal';
import { TurnComposerDrawer } from '../modals/TurnComposerDrawer';
import { BookStudioTab } from './BookStudioTab';
import { CharacterHudTab } from './CharacterHudTab';
import { CodexRelationsTab } from './CodexRelationsTab';
import { EpisodesTab } from './EpisodesTab';
import { OverviewTab } from './OverviewTab';
import { SlashCommandsTab } from './SlashCommandsTab';

interface StoryWorkspaceProps {
  storyId: string;
  allStories: Story[];
  onOpenStory: (storyId: string) => void;
  onBackToLibrary: () => void;
  onStoryTitleChange?: (title: string) => void;
  onSavingStateChange?: (state: 'idle' | 'saving' | 'saved' | 'error') => void;
  onBgmPresetChange?: (preset: string) => void;
  onWorkspaceContextChange?: (ctx: { story: Story | null; chapters: BookChapter[] }) => void;
  requestedTab?: { tab: WorkspaceTabId; seq: number } | null;
  requestedAction?: { action: WorkspaceQuickAction; seq: number } | null;
}

type WorkspaceTab = WorkspaceTabId;

export function StoryWorkspace({
  storyId,
  allStories,
  onOpenStory,
  onBackToLibrary,
  onStoryTitleChange,
  onSavingStateChange,
  onBgmPresetChange,
  onWorkspaceContextChange,
  requestedTab,
  requestedAction,
}: StoryWorkspaceProps) {
  const { repository } = useAuth();
  const {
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
  } = useStoryWorkspace(storyId);

  const media = useStoryMedia(storyId);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [showPromptModal, setShowPromptModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showTurnDrawer, setShowTurnDrawer] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (story) {
      onStoryTitleChange?.(story.blueprint.title);
      onBgmPresetChange?.(story.blueprint.bgmPreset || 'white-void');
    }
  }, [story, onStoryTitleChange, onBgmPresetChange]);

  useEffect(() => {
    onSavingStateChange?.(savingState);
  }, [savingState, onSavingStateChange]);

  useEffect(() => {
    onWorkspaceContextChange?.({ story, chapters });
  }, [story, chapters, onWorkspaceContextChange]);

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab.tab);
    }
  }, [requestedTab]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleExportJson = useCallback(async () => {
    if (!story) return;
    const bundle = await repository.exportStoryBundle(story.id);
    const safeName = story.blueprint.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arckeeper-${safeName || 'story'}-ep${story.currentEpisode}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('Exported complete story JSON backup.');
  }, [repository, story]);

  useEffect(() => {
    if (!requestedAction) return;
    if (requestedAction.action === 'prompt') setShowPromptModal(true);
    else if (requestedAction.action === 'import') setShowImportModal(true);
    else if (requestedAction.action === 'turn') setShowTurnDrawer(true);
    else if (requestedAction.action === 'export') void handleExportJson();
  }, [requestedAction, handleExportJson]);

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="h-44 animate-pulse rounded-3xl border border-stone-200 bg-white/80" />
      </main>
    );
  }

  if (!story) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h2 className="font-display text-xl font-bold text-slate-900">Story not found</h2>
        <p className="mt-2 text-sm text-slate-500">
          {error || 'This story may have been deleted or belongs to a different account.'}
        </p>
        <button
          type="button"
          onClick={onBackToLibrary}
          className="mt-5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Return to Library
        </button>
      </main>
    );
  }

  const tabs: { id: WorkspaceTab; label: string; icon: typeof BookOpen; badge?: number }[] = [
    { id: 'overview', label: 'Overview & Blueprint', icon: BookOpen },
    { id: 'character', label: 'Character & HUD', icon: UserSquare2 },
    {
      id: 'codex',
      label: 'Codex & Relations',
      icon: Users,
      badge: story.characters.length + story.codex.length,
    },
    {
      id: 'episodes',
      label: 'Episodes & Checkpoints',
      icon: History,
      badge: episodes.length,
    },
    {
      id: 'book',
      label: 'Book Studio',
      icon: BookOpenText,
      badge: chapters.length || undefined,
    },
    {
      id: 'commands',
      label: 'Slash Commands',
      icon: Terminal,
      badge: story.slashCommands.filter((c) => c.enabled).length,
    },
  ];

  return (
    <main className="mx-auto max-w-7xl px-3.5 py-4 sm:px-6 sm:py-6">
      {/* Persistent Studio Header + Live Mini-HUD + Sync CTAs */}
      <section className="mb-5 overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs sm:mb-6 sm:rounded-3xl sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">
                Ep. {story.currentEpisode}
              </span>
              <span className="text-xs font-semibold text-sky-700">{story.blueprint.genre}</span>
            </div>
            <h1 className="mt-1.5 break-words font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {story.blueprint.title}
            </h1>
            <p className="mt-0.5 break-words text-xs font-medium text-slate-500">
              {story.sceneTitle}
            </p>
          </div>

          {/* Primary Sync Engine Actions */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={() => setShowPromptModal(true)}
              className="col-span-2 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-200 transition hover:from-indigo-700 hover:to-sky-700 sm:col-span-1 sm:text-sm"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              Copy for AI Chat
            </button>

            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 sm:px-4 sm:text-sm"
            >
              <FileJson className="h-4 w-4 shrink-0" />
              Import `/save`
            </button>

            <button
              type="button"
              onClick={() => setShowTurnDrawer(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-[#FAF9F6] px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 sm:px-3.5"
            >
              <Wand2 className="h-4 w-4 shrink-0" />
              Turn Chips
            </button>

            <button
              type="button"
              onClick={() => void handleExportJson()}
              title="Export full story JSON backup"
              className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-stone-50 sm:col-span-1 sm:py-2.5"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>Export Backup</span>
            </button>
          </div>
        </div>

        {/* Compact Live HUD Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3.5 text-[11px] sm:gap-2.5 sm:text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 sm:px-3">
            <Heart className="h-3.5 w-3.5 shrink-0 fill-rose-500 text-rose-500" />
            HP {story.protagonist.hud.hp}/{story.protagonist.hud.maxHp}
          </span>
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-xl bg-sky-50 px-2.5 py-1 font-semibold text-sky-700 sm:px-3">
            <Zap className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {story.protagonist.hud.energyLabel}: {story.protagonist.hud.energyValue}
            </span>
          </span>
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-xl bg-stone-100 px-2.5 py-1 font-medium text-slate-700 sm:px-3">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span className="truncate">{story.location}</span>
          </span>
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-xl bg-amber-50 px-2.5 py-1 font-medium text-amber-800 sm:px-3">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span className="truncate">{story.threatLevel}</span>
          </span>
          {story.protagonist.hud.mood && (
            <span className="rounded-xl bg-indigo-50/70 px-2.5 py-1 font-medium text-indigo-700 sm:px-3">
              Mood: {story.protagonist.hud.mood}
            </span>
          )}
        </div>
      </section>

      {toast && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {toast}
        </div>
      )}

      {/* Workspace Tabs (horizontally swipeable on mobile) */}
      <nav className="mb-5 flex gap-1.5 overflow-x-auto rounded-2xl border border-stone-200 bg-white p-1.5 shadow-2xs sm:mb-6">
        {tabs.map(({ id, label, icon: Icon, badge }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm ${
              activeTab === id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-stone-100 hover:text-slate-900'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
            {badge !== undefined && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  activeTab === id ? 'bg-white/20 text-white' : 'bg-stone-100 text-slate-600'
                }`}
              >
                {badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Active Tab Content */}
      {activeTab === 'overview' && <OverviewTab story={story} onChange={updateStory} />}
      {activeTab === 'character' && <CharacterHudTab story={story} onChange={updateStory} />}
      {activeTab === 'codex' && (
        <CodexRelationsTab
          story={story}
          onChange={updateStory}
          resolveMediaSrc={media.resolveSrc}
          onUploadPortrait={async (charId, file) => {
            const { ref } = await media.uploadMedia(file, 'portrait', charId, 'Character Portrait');
            updateStory((prev) => ({
              ...prev,
              characters: prev.characters.map((c) =>
                c.id === charId ? { ...c, avatarUrl: ref } : c
              ),
            }));
            notify('Saved character portrait to local art vault!');
          }}
          onRemovePortrait={async (charId, oldRef) => {
            await media.removeMedia(oldRef);
            updateStory((prev) => ({
              ...prev,
              characters: prev.characters.map((c) =>
                c.id === charId ? { ...c, avatarUrl: undefined } : c
              ),
            }));
          }}
          onUploadMapImage={async (file) => {
            const { ref } = await media.uploadMedia(
              file,
              'map',
              story.id,
              `${story.blueprint.title} World Map`
            );
            updateStory((prev) => ({
              ...prev,
              worldMap: {
                title: prev.worldMap?.title ?? `${prev.blueprint.title} — World Map`,
                pins: prev.worldMap?.pins ?? [],
                imageUrl: ref,
              },
            }));
            notify('Saved World Map image to local browser vault!');
          }}
          onRemoveMapImage={async () => {
            if (story.worldMap?.imageUrl) {
              await media.removeMedia(story.worldMap.imageUrl);
            }
            updateStory((prev) => ({
              ...prev,
              worldMap: prev.worldMap
                ? { ...prev.worldMap, imageUrl: undefined }
                : undefined,
            }));
          }}
        />
      )}
      {activeTab === 'episodes' && (
        <EpisodesTab
          story={story}
          allStories={allStories}
          episodes={episodes}
          snapshots={snapshots}
          mediaAssets={media.assets}
          resolveMediaSrc={media.resolveSrc}
          onUploadSceneAsset={async (file) => {
            await media.uploadMedia(file, 'scene');
            notify('Added scene art to local browser vault!');
          }}
          onUploadEpisodeImage={async (ep, file) => {
            const { ref } = await media.uploadMedia(file, 'scene', ep.id, `Ep. ${ep.episodeNumber}: ${ep.title}`);
            await saveEpisode({ ...ep, sceneImageUrl: ref });
            notify(`Attached scene illustration to Episode ${ep.episodeNumber}!`);
          }}
          onDeleteMediaAsset={async (assetId) => {
            await media.removeMedia(assetId);
            notify('Removed image from local vault.');
          }}
          onSetStoryCover={(vaultRef) => {
            updateStory((prev) => ({
              ...prev,
              blueprint: { ...prev.blueprint, coverImageUrl: vaultRef },
            }));
            notify('Updated Story & Book Cover art!');
          }}
          onOpenStory={onOpenStory}
          onSaveEpisode={saveEpisode}
          onDeleteEpisode={deleteEpisode}
          onCreateCheckpoint={async (label) => {
            await createManualCheckpoint(label);
            notify('Manual checkpoint created.');
          }}
          onRollbackSnapshot={async (snap) => {
            await rollbackToSnapshot(snap);
            notify(`Rolled back to "${snap.label}" (auto-backup created).`);
          }}
          onDeleteSnapshot={deleteSnapshot}
          onBranchSnapshot={async (snap) => {
            const branched = await branchFromSnapshot(snap);
            notify(`Created parallel timeline "${branched.blueprint.title}"!`);
            onOpenStory(branched.id);
          }}
        />
      )}
      {activeTab === 'book' && (
        <BookStudioTab
          story={story}
          episodes={episodes}
          chapters={chapters}
          mediaAssets={media.assets}
          resolveMediaSrc={media.resolveSrc}
          onUploadCover={async (file) => {
            const { ref } = await media.uploadMedia(file, 'cover', story.id, `${story.blueprint.title} Cover`);
            updateStory((prev) => ({
              ...prev,
              blueprint: { ...prev.blueprint, coverImageUrl: ref },
            }));
            notify('Saved Book Cover art (embeds into EPUB & HTML exports)!');
          }}
          onSaveDesignedCover={async (dataUrl) => {
            const { ref } = await media.saveDataUrl(
              dataUrl,
              'cover',
              story.id,
              `${story.blueprint.title} Designed Cover`
            );
            updateStory((prev) => ({
              ...prev,
              blueprint: { ...prev.blueprint, coverImageUrl: ref },
            }));
            notify('Saved designed cover (auto-embeds into EPUB, Web Book & PDF)!');
          }}
          onRemoveCover={async () => {
            if (story.blueprint.coverImageUrl) {
              await media.removeMedia(story.blueprint.coverImageUrl);
            }
            updateStory((prev) => ({
              ...prev,
              blueprint: { ...prev.blueprint, coverImageUrl: undefined },
            }));
          }}
          onUploadChapterIllustration={async (ch, file) => {
            const { ref } = await media.uploadMedia(file, 'chapter', ch.id, ch.title);
            await saveChapter({
              ...ch,
              illustrationUrl: ref,
              illustrationCaption: ch.illustrationCaption || `Illustration — ${ch.title}`,
              updatedAt: new Date().toISOString(),
            });
            notify(`Attached illustration to "${ch.title}"!`);
          }}
          onRemoveChapterIllustration={async (ch) => {
            if (ch.illustrationUrl) {
              await media.removeMedia(ch.illustrationUrl);
            }
            await saveChapter({
              ...ch,
              illustrationUrl: undefined,
              illustrationCaption: undefined,
              updatedAt: new Date().toISOString(),
            });
          }}
          onSaveChapter={saveChapter}
          onDeleteChapter={deleteChapter}
        />
      )}
      {activeTab === 'commands' && <SlashCommandsTab story={story} onChange={updateStory} />}

      {/* Modals & Drawers */}
      {showPromptModal && (
        <PromptCompilerModal
          story={story}
          episodes={episodes}
          onClose={() => setShowPromptModal(false)}
        />
      )}

      {showImportModal && (
        <ImportSaveModal
          story={story}
          episodes={episodes}
          onCommit={async (snapshot) => {
            await commitSaveSnapshot(snapshot);
            notify(`Synced Episode ${snapshot.episode} and saved a rollback checkpoint!`);
          }}
          onClose={() => setShowImportModal(false)}
        />
      )}

      {showTurnDrawer && (
        <TurnComposerDrawer story={story} onClose={() => setShowTurnDrawer(false)} />
      )}
    </main>
  );
}
