import { HelpCircle, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { TopNav } from './components/layout/TopNav';
import { LibraryDashboard } from './components/library/LibraryDashboard';
import {
  CommandPaletteModal,
  type WorkspaceQuickAction,
  type WorkspaceTabId,
} from './components/modals/CommandPaletteModal';
import { HelpAssistantDrawer, WelcomeTourModal } from './components/modals/HelpAssistantDrawer';
import { StoryWizardModal } from './components/modals/StoryWizardModal';
import { StoryWorkspace } from './components/workspace/StoryWorkspace';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import type { BookChapter, EpisodeRecord, Story } from './types/story';

const ONBOARDING_KEY = 'arckeeper_onboarding_seen_v1';

function ArcKeeperShell() {
  const { loading, repository } = useAuth();
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [activeTitle, setActiveTitle] = useState<string | undefined>(undefined);
  const [savingState, setSavingState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [bgmPreset, setBgmPreset] = useState<string>('white-void');
  const [showHelpDrawer, setShowHelpDrawer] = useState(false);
  const [helpInitialTopicId, setHelpInitialTopicId] = useState<string | null>(null);
  const [showWelcomeTour, setShowWelcomeTour] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [allStories, setAllStories] = useState<Story[]>([]);
  const [workspaceCtx, setWorkspaceCtx] = useState<{
    story: Story | null;
    chapters: BookChapter[];
  }>({ story: null, chapters: [] });
  const [requestedTab, setRequestedTab] = useState<{ tab: WorkspaceTabId; seq: number } | null>(
    null
  );
  const [requestedAction, setRequestedAction] = useState<{
    action: WorkspaceQuickAction;
    seq: number;
  } | null>(null);
  const [globalToast, setGlobalToast] = useState<string | null>(null);

  const notifyGlobal = useCallback((msg: string) => {
    setGlobalToast(msg);
    window.setTimeout(() => setGlobalToast(null), 3200);
  }, []);

  useEffect(() => {
    const unsub = repository.subscribeStories(
      (list) => setAllStories(list),
      () => {
        // Handled cleanly inside LibraryDashboard
      }
    );
    return () => unsub();
  }, [repository]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    try {
      if (!localStorage.getItem(ONBOARDING_KEY)) {
        setShowWelcomeTour(true);
      }
    } catch {
      // Ignore storage access errors in restricted iframes
    }
  }, []);

  const dismissWelcomeTour = () => {
    setShowWelcomeTour(false);
    try {
      localStorage.setItem(ONBOARDING_KEY, 'true');
    } catch {
      // ignore
    }
  };

  const handleOpenHelp = useCallback((topicId?: string) => {
    setHelpInitialTopicId(topicId ?? null);
    setShowHelpDrawer(true);
  }, []);

  const handleCreateWizardStory = useCallback(
    async (story: Story, episodes: EpisodeRecord[], copiedPrompt: boolean) => {
      await repository.saveStory(story);
      for (const ep of episodes) {
        await repository.saveEpisode(story.id, ep);
      }
      setShowWizard(false);
      setActiveStoryId(story.id);
      notifyGlobal(
        copiedPrompt
          ? `Created "${story.blueprint.title}" & copied Launch Prompt to clipboard!`
          : `Created "${story.blueprint.title}"! Ready to play.`
      );
    },
    [repository, notifyGlobal]
  );

  const handleBackToLibrary = useCallback(() => {
    setActiveStoryId(null);
    setActiveTitle(undefined);
    setSavingState('idle');
    setWorkspaceCtx({ story: null, chapters: [] });
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-alabaster">
        <div className="flex items-center gap-2.5 rounded-2xl border border-stone-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-xs">
          <Sparkles className="h-4 w-4 animate-spin text-indigo-600" />
          Loading ArcKeeper...
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-alabaster text-slate-800">
      <TopNav
        activeStoryTitle={activeStoryId ? activeTitle : undefined}
        onBackToLibrary={handleBackToLibrary}
        savingState={activeStoryId ? savingState : undefined}
        defaultBgmPreset={bgmPreset}
        onOpenHelp={() => handleOpenHelp()}
        onOpenCommandPalette={() => setShowCommandPalette(true)}
      />

      {globalToast && (
        <div className="fixed left-1/2 top-16 z-50 w-[92vw] max-w-md -translate-x-1/2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-center text-xs font-semibold text-emerald-800 shadow-lg sm:text-sm">
          {globalToast}
        </div>
      )}

      <div className="flex-1">
        {activeStoryId ? (
          <StoryWorkspace
            storyId={activeStoryId}
            allStories={allStories}
            onOpenStory={(id) => setActiveStoryId(id)}
            onBackToLibrary={handleBackToLibrary}
            onStoryTitleChange={setActiveTitle}
            onSavingStateChange={setSavingState}
            onBgmPresetChange={setBgmPreset}
            onWorkspaceContextChange={setWorkspaceCtx}
            requestedTab={requestedTab}
            requestedAction={requestedAction}
          />
        ) : (
          <LibraryDashboard
            onOpenStory={(id) => setActiveStoryId(id)}
            onOpenWizard={() => setShowWizard(true)}
          />
        )}
      </div>

      <footer className="border-t border-stone-200/70 bg-white/60 px-4 pb-20 pt-4 text-center text-[11px] text-slate-400 sm:pb-4">
        ArcKeeper — Independent interactive light-novel &amp; anime RPG studio. Zero LLM API keys
        required. Not affiliated with Google or Anthropic.
      </footer>

      {/* Floating Help Guide Button */}
      <button
        type="button"
        onClick={() => handleOpenHelp()}
        title="Open ArcKeeper Guide & Help Bot"
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white p-3 text-xs font-semibold text-indigo-700 shadow-lg shadow-indigo-100/80 transition hover:-translate-y-0.5 hover:bg-indigo-600 hover:text-white sm:bottom-5 sm:right-5 sm:px-3.5 sm:py-2.5"
      >
        <HelpCircle className="h-4 w-4" />
        <span className="hidden sm:inline">Need Help?</span>
      </button>

      {showWelcomeTour && <WelcomeTourModal onClose={dismissWelcomeTour} />}

      {showHelpDrawer && (
        <HelpAssistantDrawer
          initialTopicId={helpInitialTopicId}
          onClose={() => {
            setShowHelpDrawer(false);
            setHelpInitialTopicId(null);
          }}
          onReplayTour={() => setShowWelcomeTour(true)}
        />
      )}

      {showWizard && (
        <StoryWizardModal
          onClose={() => setShowWizard(false)}
          onCreateStory={handleCreateWizardStory}
        />
      )}

      {showCommandPalette && (
        <CommandPaletteModal
          stories={allStories}
          activeStory={activeStoryId ? workspaceCtx.story : null}
          activeChapters={activeStoryId ? workspaceCtx.chapters : []}
          onClose={() => setShowCommandPalette(false)}
          onOpenStory={(id) => setActiveStoryId(id)}
          onBackToLibrary={handleBackToLibrary}
          onOpenWizard={() => setShowWizard(true)}
          onOpenHelp={handleOpenHelp}
          onReplayTour={() => setShowWelcomeTour(true)}
          onJumpTab={
            activeStoryId
              ? (tab) => setRequestedTab({ tab, seq: Date.now() })
              : undefined
          }
          onTriggerWorkspaceAction={
            activeStoryId
              ? (action) => setRequestedAction({ action, seq: Date.now() })
              : undefined
          }
          onNotify={notifyGlobal}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ArcKeeperShell />
      </AuthProvider>
    </ThemeProvider>
  );
}
