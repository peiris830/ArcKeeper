import { HelpCircle, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TopNav } from './components/layout/TopNav';
import { LibraryDashboard } from './components/library/LibraryDashboard';
import { HelpAssistantDrawer, WelcomeTourModal } from './components/modals/HelpAssistantDrawer';
import { StoryWorkspace } from './components/workspace/StoryWorkspace';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

const ONBOARDING_KEY = 'arckeeper_onboarding_seen_v1';

function ArcKeeperShell() {
  const { loading } = useAuth();
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [activeTitle, setActiveTitle] = useState<string | undefined>(undefined);
  const [savingState, setSavingState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [bgmPreset, setBgmPreset] = useState<string>('white-void');
  const [showHelpDrawer, setShowHelpDrawer] = useState(false);
  const [showWelcomeTour, setShowWelcomeTour] = useState(false);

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
        onBackToLibrary={() => {
          setActiveStoryId(null);
          setActiveTitle(undefined);
          setSavingState('idle');
        }}
        savingState={activeStoryId ? savingState : undefined}
        defaultBgmPreset={bgmPreset}
        onOpenHelp={() => setShowHelpDrawer(true)}
      />

      <div className="flex-1">
        {activeStoryId ? (
          <StoryWorkspace
            storyId={activeStoryId}
            onOpenStory={(id) => setActiveStoryId(id)}
            onBackToLibrary={() => {
              setActiveStoryId(null);
              setActiveTitle(undefined);
            }}
            onStoryTitleChange={setActiveTitle}
            onSavingStateChange={setSavingState}
            onBgmPresetChange={setBgmPreset}
          />
        ) : (
          <LibraryDashboard onOpenStory={(id) => setActiveStoryId(id)} />
        )}
      </div>

      <footer className="border-t border-stone-200/70 bg-white/60 px-4 pb-20 pt-4 text-center text-[11px] text-slate-400 sm:pb-4">
        ArcKeeper — Independent interactive light-novel &amp; anime RPG studio. Zero LLM API keys
        required. Not affiliated with Google or Anthropic.
      </footer>

      {/* Floating Help Guide Button */}
      <button
        type="button"
        onClick={() => setShowHelpDrawer(true)}
        title="Open ArcKeeper Guide & Help Bot"
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white p-3 text-xs font-semibold text-indigo-700 shadow-lg shadow-indigo-100/80 transition hover:-translate-y-0.5 hover:bg-indigo-600 hover:text-white sm:bottom-5 sm:right-5 sm:px-3.5 sm:py-2.5"
      >
        <HelpCircle className="h-4 w-4" />
        <span className="hidden sm:inline">Need Help?</span>
      </button>

      {showWelcomeTour && <WelcomeTourModal onClose={dismissWelcomeTour} />}

      {showHelpDrawer && (
        <HelpAssistantDrawer
          onClose={() => setShowHelpDrawer(false)}
          onReplayTour={() => setShowWelcomeTour(true)}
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
