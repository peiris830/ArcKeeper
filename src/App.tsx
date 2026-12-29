import { BookOpen, Cloud, HardDrive, LogIn, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { TopNav } from './components/layout/TopNav';
import { LibraryDashboard } from './components/library/LibraryDashboard';
import { StoryWorkspace } from './components/workspace/StoryWorkspace';
import { AuthProvider, useAuth } from './context/AuthContext';

function AuthGateCard() {
  const { signInWithGoogle, enterLocalPreview, authError } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-alabaster px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-lg shadow-indigo-100/40">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-sky-500 to-cyan-400 text-white shadow-md shadow-indigo-200">
          <BookOpen className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-center font-display text-2xl font-extrabold text-slate-900">
          Welcome to ArcKeeper
        </h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-slate-600">
          Your cloud-synced anime &amp; light-novel RPG studio for Gemini AI Pro and Claude Pro —
          zero LLM API keys required.
        </p>

        {authError && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {authError}
          </div>
        )}

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700"
          >
            <LogIn className="h-4 w-4" />
            Sign in with Google (Cloud Firestore Sync)
          </button>

          <button
            type="button"
            onClick={enterLocalPreview}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-[#FAF9F6] px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-stone-100"
          >
            <HardDrive className="h-4 w-4 text-sky-600" />
            Continue in Local Preview Mode
          </button>
        </div>

        <div className="mt-6 flex items-center justify-center gap-4 text-[11px] font-medium text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Cloud className="h-3.5 w-3.5 text-emerald-500" /> Offline-First Sync
          </span>
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" /> Strict Owner Rules
          </span>
        </div>
      </div>
    </div>
  );
}

function ArcKeeperShell() {
  const { loading, isFirebaseConfigured, user, usingLocalPreview } = useAuth();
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

  // Show Sign-In Gate only when Firebase is configured AND user hasn't chosen Local Preview
  if (isFirebaseConfigured && !user && !usingLocalPreview) {
    return <AuthGateCard />;
  }

  return (
    <div className="min-h-screen bg-alabaster text-slate-800">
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
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ArcKeeperShell />
    </AuthProvider>
  );
}
