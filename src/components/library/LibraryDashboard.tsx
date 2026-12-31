import {
  BookPlus,
  Compass,
  FileUp,
  GitBranch,
  Info,
  LayoutGrid,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { STARTER_TEMPLATES } from '../../data/starterTemplate';
import { useStories } from '../../hooks/useStories';
import { LibraryMultiverseTree } from '../workspace/MultiverseTreePanel';
import { StoryCard } from './StoryCard';

interface LibraryDashboardProps {
  onOpenStory: (storyId: string) => void;
  onOpenWizard: () => void;
}

export function LibraryDashboard({ onOpenStory, onOpenWizard }: LibraryDashboardProps) {
  const { mode, isFirebaseConfigured } = useAuth();
  const {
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
  } = useStories();

  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'tree'>('grid');
  const [showTemplates, setShowTemplates] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const notify = (msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => setStatusToast(null), 3200);
  };

  const handleLoadSovereign = async () => {
    const created = await loadSovereignTemplate();
    notify('Loaded "Sovereign of the Void" starter campaign!');
    onOpenStory(created.id);
  };

  const handleLoadTemplate = async (key: string) => {
    const created = await loadTemplateByKey(key);
    setShowTemplates(false);
    notify(`Created "${created.blueprint.title}" from template.`);
    onOpenStory(created.id);
  };

  const handleCreateBlank = async () => {
    const created = await createNewBlankStory();
    onOpenStory(created.id);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const imported = await importStoryJson(file);
      notify(`Imported "${imported.blueprint.title}" successfully!`);
      onOpenStory(imported.id);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to import JSON backup.');
    } finally {
      e.target.value = '';
    }
  };

  const filteredStories = stories.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.blueprint.title.toLowerCase().includes(q) ||
      s.blueprint.genre.toLowerCase().includes(q) ||
      s.location.toLowerCase().includes(q) ||
      s.protagonist.name.toLowerCase().includes(q)
    );
  });

  return (
    <main className="mx-auto max-w-7xl px-3.5 py-5 sm:px-6 sm:py-8">
      {/* Local Preview Banner */}
      {mode === 'local' && (
        <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-sky-200/80 bg-gradient-to-r from-sky-50/90 via-white to-indigo-50/70 px-4 py-3 text-sm text-slate-700 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <div>
              <span className="font-semibold text-slate-900">Local Preview Mode active.</span>{' '}
              {isFirebaseConfigured
                ? 'Sign in with Google above to sync across devices with Cloud Firestore.'
                : 'Stories save instantly to your browser LocalStorage. Add Firebase keys in .env.local whenever you are ready for GCP Cloud Sync.'}
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-sky-700 shadow-2xs ring-1 ring-sky-200">
            Zero API Keys Required
          </span>
        </div>
      )}

      {/* Hero Header */}
      <section className="mb-8 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              Interactive Anime &amp; Light-Novel RPG Studio · Gemini &amp; Claude Ready
            </div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Your Living Anime &amp; Light-Novel Library
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Track character sheets, affinities, keyword lorebooks, world consequences, and slash
              commands in one airy workspace. Compile a fresh launch or resume prompt for{' '}
              <strong className="font-semibold text-slate-800">Gemini</strong> or{' '}
              <strong className="font-semibold text-slate-800">Claude</strong>, then paste{' '}
              <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-semibold text-indigo-700">
                /save
              </code>{' '}
              to sync checkpoints effortlessly.
            </p>
          </div>

          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2.5">
            <button
              type="button"
              onClick={onOpenWizard}
              className="col-span-2 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:from-indigo-700 hover:to-sky-700 sm:col-span-1"
            >
              <Wand2 className="h-4 w-4" />
              Story Wizard
            </button>

            <button
              type="button"
              onClick={() => void handleLoadSovereign()}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-3 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 sm:px-4 sm:text-sm"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              Starter Template
            </button>

            <button
              type="button"
              onClick={() => setShowTemplates((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 sm:px-4 sm:text-sm"
            >
              <Compass className="h-4 w-4 shrink-0" />
              More Worlds
            </button>

            <button
              type="button"
              onClick={() => void handleCreateBlank()}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-stone-100 sm:px-4 sm:text-sm"
            >
              <BookPlus className="h-4 w-4 shrink-0" />
              Blank Story
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700 sm:py-2.5 sm:text-sm"
            >
              <FileUp className="h-4 w-4 shrink-0" />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleImportFile(e)}
              className="hidden"
            />
          </div>
        </div>

        {/* Expandable Template Showcase (Starter World Picker) */}
        {showTemplates && (
          <div className="mt-6 grid gap-3 border-t border-stone-100 pt-5 md:grid-cols-3">
            {STARTER_TEMPLATES.map((tpl) => (
              <div
                key={tpl.key}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-100">
                      {tpl.badge}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">{tpl.genre}</span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-slate-900">
                    {tpl.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{tpl.tagline}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleLoadTemplate(tpl.key)}
                  className="mt-3 w-full rounded-xl bg-white py-2 text-xs font-semibold text-indigo-700 shadow-2xs ring-1 ring-indigo-200 transition hover:bg-indigo-600 hover:text-white"
                >
                  Start This World
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Toasts & Errors */}
      {statusToast && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {statusToast}
        </div>
      )}
      {(error || importError) && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
          {error || importError}
        </div>
      )}

      {/* Search, View Switcher & Count Bar */}
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-bold text-slate-900">Saved Stories</h2>
            <span className="rounded-full bg-stone-200/70 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {stories.length}
            </span>
          </div>

          <div className="inline-flex rounded-xl border border-stone-200 bg-white p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                viewMode === 'grid'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-stone-100'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('tree')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                viewMode === 'tree'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-stone-100'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Multiverse Tree
            </button>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, genre, location..."
            className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      </div>

      {/* Story Card Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-60 animate-pulse rounded-2xl border border-stone-200 bg-white/70 p-5"
            />
          ))}
        </div>
      ) : filteredStories.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-white/70 px-6 py-16 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            {stories.length === 0 ? 'Your Story Shelf is Ready' : 'No matching stories'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            {stories.length === 0
              ? 'Load the pre-built Sovereign of the Void template (White Void intro + 5 MAX-Tier Authorities) to explore the full studio in seconds.'
              : 'Try a different search term or clear your filter.'}
          </p>
          {stories.length === 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenWizard}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-sky-700"
              >
                <Wand2 className="h-4 w-4" />
                Guided Story Wizard
              </button>
              <button
                type="button"
                onClick={() => void handleLoadSovereign()}
                className="inline-flex items-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <Sparkles className="h-4 w-4" />
                Load Sovereign of the Void
              </button>
              <button
                type="button"
                onClick={() => void handleCreateBlank()}
                className="inline-flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-stone-50"
              >
                <BookPlus className="h-4 w-4" />
                Blank Story
              </button>
            </div>
          )}
        </div>
      ) : viewMode === 'tree' ? (
        <LibraryMultiverseTree
          stories={filteredStories}
          onOpenStory={onOpenStory}
          onBranchStory={async (id) => {
            const branch = await duplicateStory(id);
            notify(`Created parallel branch "${branch.blueprint.title}".`);
          }}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredStories.map((story) => (
            <StoryCard
              key={story.id}
              story={story}
              onOpen={onOpenStory}
              onCopyResume={async (s) => {
                await copyResumePrompt(s);
                notify(`Copied resume prompt for "${s.blueprint.title}"!`);
              }}
              onDuplicate={async (id) => {
                const branch = await duplicateStory(id);
                notify(`Created parallel branch "${branch.blueprint.title}".`);
              }}
              onExport={async (id) => {
                await exportStoryJson(id);
                notify('Exported full story backup JSON.');
              }}
              onDelete={async (id) => {
                await deleteStory(id);
                notify('Story deleted.');
              }}
            />
          ))}
        </div>
      )}
    </main>
  );
}
