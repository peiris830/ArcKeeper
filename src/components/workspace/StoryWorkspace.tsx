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
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStoryWorkspace } from '../../hooks/useStoryWorkspace';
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
  onOpenStory: (storyId: string) => void;
  onBackToLibrary: () => void;
  onStoryTitleChange?: (title: string) => void;
  onSavingStateChange?: (state: 'idle' | 'saving' | 'saved' | 'error') => void;
  onBgmPresetChange?: (preset: string) => void;
}

type WorkspaceTab = 'overview' | 'character' | 'codex' | 'episodes' | 'book' | 'commands';

export function StoryWorkspace({
  storyId,
  onOpenStory,
  onBackToLibrary,
  onStoryTitleChange,
  onSavingStateChange,
  onBgmPresetChange,
}: StoryWorkspaceProps) {
  const { repository } = useAuth();
  const {
    story,
    episodes,
    snapshots,
    loading,
    savingState,
    error,
    updateStory,
    saveEpisode,
    deleteEpisode,
    createManualCheckpoint,
    commitSaveSnapshot,
    rollbackToSnapshot,
    deleteSnapshot,
    branchFromSnapshot,
  } = useStoryWorkspace(storyId);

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

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const handleExportJson = async () => {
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
  };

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
      badge: (story.bookChapters ?? []).length || undefined,
    },
    {
      id: 'commands',
      label: 'Slash Commands',
      icon: Terminal,
      badge: story.slashCommands.filter((c) => c.enabled).length,
    },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Persistent Studio Header + Live Mini-HUD + Sync CTAs */}
      <section className="mb-6 rounded-3xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">
                Ep. {story.currentEpisode}
              </span>
              <span className="text-xs font-semibold text-sky-700">{story.blueprint.genre}</span>
            </div>
            <h1 className="mt-1.5 truncate font-display text-2xl font-extrabold tracking-tight text-slate-900">
              {story.blueprint.title}
            </h1>
            <p className="mt-0.5 text-xs font-medium text-slate-500">{story.sceneTitle}</p>
          </div>

          {/* Primary Sync Engine Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPromptModal(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-200 transition hover:from-indigo-700 hover:to-sky-700 sm:text-sm"
            >
              <Sparkles className="h-4 w-4" />
              Copy for AI Chat
            </button>

            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 sm:text-sm"
            >
              <FileJson className="h-4 w-4" />
              Import `/save`
            </button>

            <button
              type="button"
              onClick={() => setShowTurnDrawer(true)}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700"
            >
              <Wand2 className="h-4 w-4" />
              Turn Chips
            </button>

            <button
              type="button"
              onClick={() => void handleExportJson()}
              title="Export full story JSON backup"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-stone-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-600 transition hover:bg-stone-50"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Backup</span>
            </button>
          </div>
        </div>

        {/* Compact Live HUD Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-stone-100 pt-4 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1 font-semibold text-rose-700">
            <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
            HP {story.protagonist.hud.hp}/{story.protagonist.hud.maxHp}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 px-3 py-1 font-semibold text-sky-700">
            <Zap className="h-3.5 w-3.5" />
            {story.protagonist.hud.energyLabel}: {story.protagonist.hud.energyValue}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-stone-100 px-3 py-1 font-medium text-slate-700">
            <MapPin className="h-3.5 w-3.5 text-indigo-500" />
            {story.location}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1 font-medium text-amber-800">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
            {story.threatLevel}
          </span>
          {story.protagonist.hud.mood && (
            <span className="rounded-xl bg-indigo-50/70 px-3 py-1 font-medium text-indigo-700">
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

      {/* Workspace Tabs */}
      <nav className="mb-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-stone-200 bg-white p-1.5 shadow-2xs">
        {tabs.map(({ id, label, icon: Icon, badge }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-stone-100 hover:text-slate-900'
            }`}
          >
            <Icon className="h-4 w-4" />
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
      {activeTab === 'codex' && <CodexRelationsTab story={story} onChange={updateStory} />}
      {activeTab === 'episodes' && (
        <EpisodesTab
          story={story}
          episodes={episodes}
          snapshots={snapshots}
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
        <BookStudioTab story={story} episodes={episodes} onChange={updateStory} />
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
