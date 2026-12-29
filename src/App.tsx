import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { TopNav } from './components/layout/TopNav';
import { LibraryDashboard } from './components/library/LibraryDashboard';
import { StoryWorkspace } from './components/workspace/StoryWorkspace';
import { AuthProvider, useAuth } from './context/AuthContext';

function ArcKeeperShell() {
  const { loading } = useAuth();
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [activeTitle, setActiveTitle] = useState<string | undefined>(undefined);
  const [savingState, setSavingState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [bgmPreset, setBgmPreset] = useState<string>('white-void');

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
    <div className="flex min-h-screen flex-col bg-alabaster text-slate-800">
      <TopNav
        activeStoryTitle={activeStoryId ? activeTitle : undefined}
        onBackToLibrary={() => {
          setActiveStoryId(null);
          setActiveTitle(undefined);
          setSavingState('idle');
        }}
        savingState={activeStoryId ? savingState : undefined}
        defaultBgmPreset={bgmPreset}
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

      <footer className="border-t border-stone-200/70 bg-white/60 py-4 text-center text-[11px] text-slate-400">
        ArcKeeper — Independent interactive light-novel &amp; anime RPG studio. Zero LLM API keys
        required. Not affiliated with Google or Anthropic.
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ArcKeeperShell />
    </AuthProvider>
  );
}
