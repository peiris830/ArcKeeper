import {
  ArrowLeft,
  Check,
  Cloud,
  HardDrive,
  HelpCircle,
  LogIn,
  LogOut,
  Palette,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ACCENT_SCHEMES, SURFACE_THEMES, useTheme } from '../../context/ThemeContext';
import { BGM_PRESETS, bgmSynth } from '../../engine/bgmSynth';

interface TopNavProps {
  activeStoryTitle?: string;
  onBackToLibrary?: () => void;
  savingState?: 'idle' | 'saving' | 'saved' | 'error';
  defaultBgmPreset?: string;
  onOpenHelp?: () => void;
  onOpenCommandPalette?: () => void;
}

export function TopNav({
  activeStoryTitle,
  onBackToLibrary,
  savingState,
  defaultBgmPreset = 'white-void',
  onOpenHelp,
  onOpenCommandPalette,
}: TopNavProps) {
  const {
    user,
    mode,
    isFirebaseConfigured,
    signInWithGoogle,
    signOut,
    exitLocalPreview,
  } = useAuth();

  const { surface, accent, setSurface, setAccent, resetTheme } = useTheme();
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState(defaultBgmPreset);
  const [showBgmMenu, setShowBgmMenu] = useState(false);
  const [showThemeMenu, setShowThemeMenu] = useState(false);

  useEffect(() => {
    setSelectedPreset(defaultBgmPreset);
  }, [defaultBgmPreset]);

  const toggleBgm = () => {
    if (bgmPlaying) {
      bgmSynth.stop();
      setBgmPlaying(false);
    } else {
      bgmSynth.start(selectedPreset);
      setBgmPlaying(true);
    }
  };

  const selectPreset = (presetId: string) => {
    setSelectedPreset(presetId);
    bgmSynth.start(presetId);
    setBgmPlaying(true);
    setShowBgmMenu(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          {activeStoryTitle && onBackToLibrary ? (
            <button
              type="button"
              onClick={onBackToLibrary}
              title="Back to Library"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-sm font-medium text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-700 sm:px-3"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Library</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onBackToLibrary}
            className="flex min-w-0 items-center gap-2 text-left sm:gap-2.5"
          >
            <img
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              alt="ArcKeeper logo"
              className="h-8 w-8 shrink-0 rounded-xl shadow-sm shadow-indigo-200 sm:h-9 sm:w-9"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  ArcKeeper
                </span>
                <span className="hidden rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 sm:inline-flex sm:items-center sm:gap-1">
                  <Sparkles className="h-3 w-3" />
                  Studio
                </span>
              </div>
              {activeStoryTitle ? (
                <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs">
                  {activeStoryTitle}
                </p>
              ) : (
                <p className="hidden text-xs text-slate-500 sm:block">
                  Light-Novel &amp; Anime RPG Sync Studio
                </p>
              )}
            </div>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {/* Quick-Jump Command Palette Trigger */}
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Quick Jump & Search (Ctrl+K)"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF9F6] p-2 text-xs font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700 sm:px-2.5 sm:py-1.5"
            >
              <Search className="h-4 w-4 text-indigo-500" />
              <span className="hidden lg:inline">Quick Jump</span>
              <kbd className="hidden rounded-md border border-stone-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-400 xl:inline">
                Ctrl+K
              </kbd>
            </button>
          )}

          {/* Save indicator */}
          {savingState && savingState !== 'idle' && (
            <span
              className={`hidden rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex ${
                savingState === 'saving'
                  ? 'bg-amber-50 text-amber-700'
                  : savingState === 'error'
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {savingState === 'saving'
                ? 'Saving...'
                : savingState === 'error'
                ? 'Sync Error'
                : 'Saved'}
            </span>
          )}

          {/* Theme & Color Scheme Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowThemeMenu((v) => !v);
                setShowBgmMenu(false);
              }}
              title="Customize Theme & Color Scheme"
              className={`inline-flex items-center gap-1.5 rounded-xl border p-2 text-xs font-medium transition sm:px-2.5 sm:py-1.5 ${
                showThemeMenu
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                  : 'border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
              }`}
            >
              <Palette className="h-4 w-4 text-indigo-500" />
              <span className="hidden lg:inline">Theme</span>
            </button>

            {showThemeMenu && (
              <div className="fixed left-3 right-3 top-14 z-50 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xl shadow-slate-900/15 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-72">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Surface Theme
                  </span>
                  <button
                    type="button"
                    onClick={resetTheme}
                    className="text-[11px] font-semibold text-indigo-600 hover:underline"
                  >
                    Reset
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {SURFACE_THEMES.map((item) => {
                    const active = surface === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSurface(item.id)}
                        className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                          active
                            ? 'border-indigo-400 bg-indigo-50/70 text-indigo-900'
                            : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50'
                        }`}
                      >
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border"
                          style={{ backgroundColor: item.swatch, borderColor: item.ring }}
                        />
                        <span className="truncate text-xs font-semibold">{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mb-2 mt-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Accent Color Scheme
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ACCENT_SCHEMES.map((item) => {
                    const active = accent === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setAccent(item.id)}
                        title={item.description}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                          active
                            ? 'border-indigo-400 bg-indigo-50 text-indigo-800'
                            : 'border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
                        }`}
                      >
                        <span
                          className="flex h-3.5 w-3.5 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: item.swatch }}
                        >
                          {active && <Check className="h-2.5 w-2.5" />}
                        </span>
                        {item.label.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Interactive Guide & Help Button (hidden on very narrow phones since floating button is visible) */}
          {onOpenHelp && (
            <button
              type="button"
              onClick={onOpenHelp}
              title="Open ArcKeeper Guide & Help Bot"
              className="hidden items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-700 sm:inline-flex"
            >
              <HelpCircle className="h-4 w-4 text-indigo-500" />
              <span className="hidden md:inline">Guide</span>
            </button>
          )}

          {/* Ambient BGM Player */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowBgmMenu((v) => !v);
                setShowThemeMenu(false);
              }}
              title="Ambient Story BGM"
              className={`inline-flex items-center gap-1.5 rounded-xl border p-2 text-xs font-medium transition sm:px-2.5 sm:py-1.5 ${
                bgmPlaying
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                  : 'border-stone-200 bg-white text-slate-600 hover:bg-stone-50'
              }`}
            >
              {bgmPlaying ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              <span className="hidden md:inline">
                {bgmPlaying
                  ? BGM_PRESETS.find((p) => p.id === selectedPreset)?.name ?? 'BGM On'
                  : 'Ambient BGM'}
              </span>
            </button>

            {showBgmMenu && (
              <div className="fixed left-3 right-3 top-14 z-50 rounded-2xl border border-stone-200 bg-white p-3 shadow-xl shadow-slate-900/15 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-64">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Isekai Mood Soundscape
                  </span>
                  <button
                    type="button"
                    onClick={toggleBgm}
                    className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${
                      bgmPlaying
                        ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {bgmPlaying ? 'Stop' : 'Play'}
                  </button>
                </div>
                <div className="space-y-1">
                  {BGM_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => selectPreset(preset.id)}
                      className={`w-full rounded-xl px-2.5 py-2 text-left transition ${
                        selectedPreset === preset.id && bgmPlaying
                          ? 'bg-indigo-50 text-indigo-800'
                          : 'hover:bg-stone-50 text-slate-700'
                      }`}
                    >
                      <div className="text-xs font-semibold">{preset.name}</div>
                      <div className="text-[11px] text-slate-500">{preset.vibe}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Storage / Sync Mode Pill */}
          {mode === 'cloud' ? (
            <div
              title="Firestore Cloud Sync Active"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 p-1.5 text-xs font-medium text-emerald-700 sm:px-2.5 sm:py-1"
            >
              <Cloud className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Firestore Sync</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={isFirebaseConfigured ? exitLocalPreview : undefined}
              title={
                isFirebaseConfigured
                  ? 'Local Preview Mode — click Google Sign-In for Cloud Sync'
                  : 'Configure .env.local Firebase keys to enable Cloud Sync'
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50/80 p-1.5 text-xs font-medium text-sky-700 sm:px-2.5 sm:py-1"
            >
              <HardDrive className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Local Preview</span>
            </button>
          )}

          {/* Auth Controls */}
          {user ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'User'}
                  className="h-8 w-8 rounded-full border border-stone-200 object-cover"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                  {(user.displayName ?? user.email ?? 'U')[0].toUpperCase()}
                </div>
              )}
              <button
                type="button"
                onClick={() => void signOut()}
                title="Sign out"
                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white p-2 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 sm:px-2.5 sm:py-1.5"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          ) : isFirebaseConfigured ? (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-2.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:px-3 sm:py-1.5"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="sm:hidden">Sign In</span>
              <span className="hidden sm:inline">Google Sign-In</span>
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
