import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Headphones,
  List,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Type,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BookChapter, EpisodeRecord, Story } from '../../types/story';

type ReaderTheme = 'light' | 'sepia' | 'dark';
type ReaderFont = 'serif' | 'sans' | 'mono';

interface ReaderChapterItem {
  id: string;
  label: string;
  title: string;
  subtitle?: string;
  imageRef?: string;
  imageCaption?: string;
  paragraphs: string[];
}

interface ReaderPrefs {
  theme: ReaderTheme;
  font: ReaderFont;
  fontSize: number;
  lineHeight: number;
  width: 'narrow' | 'standard' | 'wide';
  ttsRate: number;
  autoAdvance: boolean;
}

interface ReaderBookmark {
  chapterId: string;
  paragraphIdx: number;
  savedAt: string;
}

const PREFS_KEY = 'arckeeper_reader_prefs_v1';

const DEFAULT_PREFS: ReaderPrefs = {
  theme: 'sepia',
  font: 'serif',
  fontSize: 18,
  lineHeight: 1.85,
  width: 'standard',
  ttsRate: 1.0,
  autoAdvance: true,
};

function loadPrefs(): ReaderPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<ReaderPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function loadBookmark(storyId: string): ReaderBookmark | null {
  try {
    const raw = localStorage.getItem(`arckeeper_reader_bm_${storyId}`);
    return raw ? (JSON.parse(raw) as ReaderBookmark) : null;
  } catch {
    return null;
  }
}

function saveBookmarkStorage(storyId: string, bm: ReaderBookmark | null) {
  try {
    const key = `arckeeper_reader_bm_${storyId}`;
    if (!bm) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(bm));
  } catch {
    // ignore storage errors
  }
}

function splitProseBlocks(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
}

function stripMarkdownForSpeech(block: string): string {
  return block
    .replace(/^#{1,6}\s+/, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^---+$/g, '')
    .trim();
}

interface BookReaderModalProps {
  story: Story;
  chapters: BookChapter[];
  episodes: EpisodeRecord[];
  initialChapterId?: string | null;
  resolveMediaSrc?: (ref?: string | null) => string | null;
  onClose: () => void;
}

export function BookReaderModal({
  story,
  chapters,
  episodes,
  initialChapterId,
  resolveMediaSrc,
  onClose,
}: BookReaderModalProps) {
  const readerItems = useMemo<ReaderChapterItem[]>(() => {
    if (chapters.length > 0) {
      return chapters.map((ch) => ({
        id: ch.id,
        label: `${(ch.volumeNumber ?? 1) > 1 ? `Vol.${ch.volumeNumber} · ` : ''}${
          ch.routeLabel || `Ch. ${ch.chapterNumber}`
        }`,
        title: ch.title,
        subtitle: ch.divergenceNote || `${ch.format} · ${ch.plotDirection}`,
        imageRef: ch.illustrationUrl,
        imageCaption: ch.illustrationCaption,
        paragraphs: splitProseBlocks(ch.content),
      }));
    }

    const sortedEps = [...episodes].sort((a, b) => a.episodeNumber - b.episodeNumber);
    if (sortedEps.length > 0) {
      return sortedEps.map((ep) => {
        const blocks = [
          ep.summary,
          ...ep.savedExcerpts,
          ...(ep.cliffhanger ? [`Cliffhanger: ${ep.cliffhanger}`] : []),
        ].filter(Boolean);
        return {
          id: ep.id,
          label: `Ep. ${ep.episodeNumber}`,
          title: ep.title,
          subtitle: 'Episode Archive Chronicle',
          imageRef: ep.sceneImageUrl,
          imageCaption: `Episode ${ep.episodeNumber}: ${ep.title}`,
          paragraphs: blocks.flatMap(splitProseBlocks),
        };
      });
    }

    return [
      {
        id: 'prologue',
        label: 'Prologue',
        title: story.sceneTitle || story.blueprint.title,
        subtitle: story.location,
        paragraphs: splitProseBlocks(story.blueprint.openingIntro),
      },
    ];
  }, [chapters, episodes, story]);

  const [prefs, setPrefs] = useState<ReaderPrefs>(loadPrefs);
  const [bookmark, setBookmark] = useState<ReaderBookmark | null>(() => loadBookmark(story.id));
  const [chapterIdx, setChapterIdx] = useState<number>(() => {
    if (initialChapterId) {
      const idx = readerItems.findIndex((c) => c.id === initialChapterId);
      if (idx >= 0) return idx;
    }
    const saved = loadBookmark(story.id);
    if (saved) {
      const idx = readerItems.findIndex((c) => c.id === saved.chapterId);
      if (idx >= 0) return idx;
    }
    return 0;
  });

  const [showToc, setShowToc] = useState(false);
  const [showTypography, setShowTypography] = useState(false);
  const [showAudioBar, setShowAudioBar] = useState(true);

  // Audiobook TTS state
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeParaIdx, setActiveParaIdx] = useState<number | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const paraRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const stopFlagRef = useRef(false);

  const activeChapter = readerItems[chapterIdx] ?? readerItems[0];
  const coverSrc = resolveMediaSrc?.(story.blueprint.coverImageUrl) ?? null;
  const chapterImgSrc = resolveMediaSrc?.(activeChapter?.imageRef) ?? null;

  // Save reader typography preferences
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  // Load browser speech voices
  useEffect(() => {
    if (!ttsSupported) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (!selectedVoiceUri && list.length > 0) {
        const preferred =
          list.find((v) => /natural|neural|google us|samantha|aria|jenny/i.test(v.name)) ??
          list.find((v) => v.lang.toLowerCase().startsWith('en')) ??
          list[0];
        if (preferred) setSelectedVoiceUri(preferred.voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [ttsSupported, selectedVoiceUri]);

  const stopSpeech = useCallback(() => {
    stopFlagRef.current = true;
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsPaused(false);
    setActiveParaIdx(null);
  }, [ttsSupported]);

  // Cleanup speech on unmount
  useEffect(() => {
    return () => {
      if (ttsSupported) window.speechSynthesis.cancel();
    };
  }, [ttsSupported]);

  const speakFromParagraph = useCallback(
    (startIdx: number, targetChapterIdx = chapterIdx) => {
      if (!ttsSupported) return;
      const chap = readerItems[targetChapterIdx];
      if (!chap || chap.paragraphs.length === 0) return;

      window.speechSynthesis.cancel();
      stopFlagRef.current = false;
      setIsSpeaking(true);
      setIsPaused(false);

      const speakOne = (idx: number) => {
        if (stopFlagRef.current) return;
        if (idx >= chap.paragraphs.length) {
          if (prefs.autoAdvance && targetChapterIdx < readerItems.length - 1) {
            const nextCh = targetChapterIdx + 1;
            setChapterIdx(nextCh);
            scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
            window.setTimeout(() => speakFromParagraph(0, nextCh), 350);
          } else {
            setIsSpeaking(false);
            setIsPaused(false);
            setActiveParaIdx(null);
          }
          return;
        }

        const spokenText = stripMarkdownForSpeech(chap.paragraphs[idx]);
        if (!spokenText) {
          speakOne(idx + 1);
          return;
        }

        setActiveParaIdx(idx);
        const el = paraRefs.current[idx];
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });

        const utt = new SpeechSynthesisUtterance(spokenText);
        utt.rate = prefs.ttsRate;
        const chosenVoice = voices.find((v) => v.voiceURI === selectedVoiceUri);
        if (chosenVoice) utt.voice = chosenVoice;

        utt.onend = () => {
          if (!stopFlagRef.current) speakOne(idx + 1);
        };
        utt.onerror = () => {
          if (!stopFlagRef.current) {
            setIsSpeaking(false);
            setIsPaused(false);
          }
        };

        window.speechSynthesis.speak(utt);
      };

      speakOne(Math.max(0, startIdx));
    },
    [chapterIdx, prefs.autoAdvance, prefs.ttsRate, readerItems, selectedVoiceUri, ttsSupported, voices]
  );

  const togglePlayPause = () => {
    if (!ttsSupported) return;
    if (isSpeaking && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    } else if (isSpeaking && isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      const startAt =
        activeParaIdx ??
        (bookmark?.chapterId === activeChapter.id ? bookmark.paragraphIdx : 0);
      speakFromParagraph(startAt);
    }
  };

  const goToChapter = (idx: number) => {
    stopSpeech();
    const clamped = Math.max(0, Math.min(readerItems.length - 1, idx));
    setChapterIdx(clamped);
    setShowToc(false);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleBookmarkParagraph = (pIdx: number) => {
    const isSame = bookmark?.chapterId === activeChapter.id && bookmark.paragraphIdx === pIdx;
    const next: ReaderBookmark | null = isSame
      ? null
      : { chapterId: activeChapter.id, paragraphIdx: pIdx, savedAt: new Date().toISOString() };
    setBookmark(next);
    saveBookmarkStorage(story.id, next);
  };

  const themeClasses =
    prefs.theme === 'dark'
      ? {
          shell: 'bg-[#0f172a] text-slate-200',
          bar: 'border-slate-800 bg-[#0b1120]/95 text-slate-200',
          paper: 'bg-[#131c31] border-slate-800 text-slate-200',
          muted: 'text-slate-400',
          highlight: 'bg-indigo-500/20 ring-1 ring-indigo-400/50',
        }
      : prefs.theme === 'sepia'
      ? {
          shell: 'bg-[#efe6d5] text-[#2c2219]',
          bar: 'border-[#dfd2ba] bg-[#f7f0e2]/95 text-[#2c2219]',
          paper: 'bg-[#fbf6ea] border-[#e2d6bf] text-[#2c2219]',
          muted: 'text-[#786550]',
          highlight: 'bg-amber-200/50 ring-1 ring-amber-400/70',
        }
      : {
          shell: 'bg-[#faf9f6] text-slate-800',
          bar: 'border-stone-200 bg-white/95 text-slate-800',
          paper: 'bg-white border-stone-200 text-slate-800',
          muted: 'text-slate-500',
          highlight: 'bg-indigo-50 ring-1 ring-indigo-300',
        };

  const fontFamilyStyle =
    prefs.font === 'serif'
      ? 'Georgia, "Times New Roman", serif'
      : prefs.font === 'mono'
      ? 'var(--font-mono)'
      : 'var(--font-sans)';

  const maxWidthClass =
    prefs.width === 'narrow'
      ? 'max-w-xl'
      : prefs.width === 'wide'
      ? 'max-w-4xl'
      : 'max-w-2xl';

  const progressPct = Math.round(((chapterIdx + 1) / Math.max(1, readerItems.length)) * 100);

  return (
    <div className={`fixed inset-0 z-50 flex flex-col ${themeClasses.shell}`}>
      {/* Thin Top Reading Progress Bar */}
      <div className="h-1 w-full bg-black/10">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 to-sky-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Top Reader Toolbar */}
      <header
        className={`flex items-center justify-between gap-2 border-b px-3 py-2.5 backdrop-blur-md sm:px-5 ${themeClasses.bar}`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setShowToc((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-current/15 px-2.5 py-1.5 text-xs font-semibold hover:bg-indigo-500/10"
          >
            <List className="h-4 w-4" />
            <span className="hidden sm:inline">Chapters ({readerItems.length})</span>
          </button>
          <div className="min-w-0">
            <div className="truncate font-display text-xs font-bold sm:text-sm">
              {story.blueprint.title}
            </div>
            <div className={`truncate text-[11px] ${themeClasses.muted}`}>
              {activeChapter.label}: {activeChapter.title}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Paper Theme Quick Pills */}
          <div className="hidden items-center gap-1 rounded-xl border border-current/15 p-0.5 sm:flex">
            {(
              [
                { id: 'light', label: 'Light' },
                { id: 'sepia', label: 'Sepia' },
                { id: 'dark', label: 'Dark' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, theme: t.id }))}
                className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                  prefs.theme === t.id ? 'bg-indigo-600 text-white' : 'opacity-70 hover:opacity-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAudioBar((v) => !v)}
            title="Toggle Audiobook Narration Bar"
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
              showAudioBar || isSpeaking
                ? 'border-indigo-500 bg-indigo-600 text-white'
                : 'border-current/15 hover:bg-indigo-500/10'
            }`}
          >
            <Headphones className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Audiobook</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTypography((v) => !v)}
            title="Typography Settings"
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
              showTypography
                ? 'border-indigo-500 bg-indigo-600 text-white'
                : 'border-current/15 hover:bg-indigo-500/10'
            }`}
          >
            <Type className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Aa</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onClose();
            }}
            aria-label="Close reader"
            className="rounded-xl border border-current/15 p-1.5 hover:bg-rose-500/15 hover:text-rose-500"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Collapsible Typography Bar */}
      {showTypography && (
        <div
          className={`flex flex-wrap items-center justify-center gap-4 border-b px-4 py-2.5 text-xs ${themeClasses.bar}`}
        >
          <div className="flex items-center gap-1 sm:hidden">
            {(['light', 'sepia', 'dark'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, theme: t }))}
                className={`rounded-lg px-2 py-1 capitalize font-semibold ${
                  prefs.theme === t ? 'bg-indigo-600 text-white' : 'border border-current/15'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <span className={`font-semibold ${themeClasses.muted}`}>Font:</span>
            {(['serif', 'sans', 'mono'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, font: f }))}
                className={`rounded-lg px-2 py-1 capitalize font-semibold ${
                  prefs.font === f ? 'bg-indigo-600 text-white' : 'border border-current/15'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className={`font-semibold ${themeClasses.muted}`}>Size:</span>
            <button
              type="button"
              onClick={() => setPrefs((p) => ({ ...p, fontSize: Math.max(14, p.fontSize - 1) }))}
              className="rounded-lg border border-current/15 px-2 py-0.5 font-bold"
            >
              A-
            </button>
            <span className="w-8 text-center font-mono">{prefs.fontSize}</span>
            <button
              type="button"
              onClick={() => setPrefs((p) => ({ ...p, fontSize: Math.min(26, p.fontSize + 1) }))}
              className="rounded-lg border border-current/15 px-2 py-0.5 font-bold"
            >
              A+
            </button>
          </div>

          <div className="flex items-center gap-1">
            <span className={`font-semibold ${themeClasses.muted}`}>Width:</span>
            {(['narrow', 'standard', 'wide'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, width: w }))}
                className={`rounded-lg px-2 py-1 capitalize font-semibold ${
                  prefs.width === w ? 'bg-indigo-600 text-white' : 'border border-current/15'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Free Audiobook (Web Speech TTS) Bar */}
      {showAudioBar && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2.5 border-b px-4 py-2 text-xs ${themeClasses.bar}`}
        >
          {!ttsSupported ? (
            <span className={themeClasses.muted}>
              Browser Text-to-Speech is not supported in this browser environment.
            </span>
          ) : (
            <>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => speakFromParagraph(Math.max(0, (activeParaIdx ?? 1) - 1))}
                  title="Previous paragraph"
                  className="rounded-lg border border-current/15 p-1.5 hover:bg-indigo-500/10"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={togglePlayPause}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700"
                >
                  {isSpeaking && !isPaused ? (
                    <>
                      <Pause className="h-3.5 w-3.5" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" /> {isPaused ? 'Resume' : 'Listen Free'}
                    </>
                  )}
                </button>
                {isSpeaking && (
                  <button
                    type="button"
                    onClick={stopSpeech}
                    title="Stop narration"
                    className="rounded-lg border border-current/15 p-1.5 text-rose-500 hover:bg-rose-500/10"
                  >
                    <Square className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => speakFromParagraph((activeParaIdx ?? -1) + 1)}
                  title="Next paragraph"
                  className="rounded-lg border border-current/15 p-1.5 hover:bg-indigo-500/10"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={prefs.ttsRate}
                  onChange={(e) => setPrefs((p) => ({ ...p, ttsRate: Number(e.target.value) }))}
                  className="rounded-lg border border-current/20 bg-transparent px-2 py-1 text-xs font-semibold"
                  title="Narration speed"
                >
                  {[0.75, 0.9, 1.0, 1.15, 1.3, 1.5].map((r) => (
                    <option key={r} value={r} className="text-slate-900">
                      {r}x Speed
                    </option>
                  ))}
                </select>

                {voices.length > 0 && (
                  <select
                    value={selectedVoiceUri}
                    onChange={(e) => setSelectedVoiceUri(e.target.value)}
                    className="max-w-[180px] rounded-lg border border-current/20 bg-transparent px-2 py-1 text-xs font-medium"
                    title="Browser TTS Voice"
                  >
                    {voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI} className="text-slate-900">
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                )}

                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium">
                  <input
                    type="checkbox"
                    checked={prefs.autoAdvance}
                    onChange={(e) => setPrefs((p) => ({ ...p, autoAdvance: e.target.checked }))}
                    className="accent-indigo-600"
                  />
                  Auto-next chapter
                </label>
              </div>
            </>
          )}
        </div>
      )}

      {/* Main Content Area + Slide-Over TOC */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* Table of Contents Drawer */}
        {showToc && (
          <aside
            className={`absolute inset-y-0 left-0 z-20 w-72 overflow-y-auto border-r p-4 shadow-xl sm:static sm:shadow-none ${themeClasses.bar}`}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
                Table of Contents
              </span>
              <button
                type="button"
                onClick={() => setShowToc(false)}
                className="rounded-lg p-1 opacity-60 hover:opacity-100 sm:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1">
              {readerItems.map((item, idx) => {
                const isCurrent = idx === chapterIdx;
                const hasBm = bookmark?.chapterId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToChapter(idx)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                      isCurrent
                        ? 'bg-indigo-600 font-bold text-white'
                        : 'hover:bg-indigo-500/10'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] opacity-75">{item.label}</div>
                      <div className="truncate">{item.title}</div>
                    </div>
                    {hasBm && <BookmarkCheck className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        {/* Scrollable Book Page */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-3 py-6 sm:px-6 sm:py-10">
          <article
            className={`mx-auto rounded-3xl border px-5 py-8 shadow-sm sm:px-12 sm:py-12 ${maxWidthClass} ${themeClasses.paper}`}
          >
            {/* Optional Story Cover on Chapter 1 */}
            {chapterIdx === 0 && coverSrc && (
              <div className="mb-8 flex justify-center border-b border-current/10 pb-8">
                <img
                  src={coverSrc}
                  alt={`${story.blueprint.title} Cover`}
                  className="max-h-96 rounded-2xl shadow-lg"
                />
              </div>
            )}

            <header className="mb-7 border-b border-current/10 pb-5 text-center">
              <div className="text-xs font-bold uppercase tracking-widest text-indigo-500">
                {activeChapter.label}
              </div>
              <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
                {activeChapter.title}
              </h1>
              {activeChapter.subtitle && (
                <p className={`mt-1.5 text-xs italic ${themeClasses.muted}`}>
                  {activeChapter.subtitle}
                </p>
              )}
              {ttsSupported && (
                <p className={`mt-2 text-[11px] ${themeClasses.muted}`}>
                  Tip: Tap any paragraph to bookmark it or click the headphone icon to start
                  audiobook narration from that line.
                </p>
              )}
            </header>

            {/* Attached Chapter Illustration Plate */}
            {chapterImgSrc && (
              <figure className="mb-8 text-center">
                <img
                  src={chapterImgSrc}
                  alt={activeChapter.imageCaption || activeChapter.title}
                  className="mx-auto max-h-[440px] rounded-2xl shadow-md"
                />
                {activeChapter.imageCaption && (
                  <figcaption className={`mt-2 text-xs italic ${themeClasses.muted}`}>
                    {activeChapter.imageCaption}
                  </figcaption>
                )}
              </figure>
            )}

            {/* Paragraphs */}
            <div
              className="space-y-4"
              style={{
                fontFamily: fontFamilyStyle,
                fontSize: `${prefs.fontSize}px`,
                lineHeight: prefs.lineHeight,
              }}
            >
              {activeChapter.paragraphs.map((block, pIdx) => {
                const isActiveSpoken = activeParaIdx === pIdx;
                const isBookmarked =
                  bookmark?.chapterId === activeChapter.id && bookmark.paragraphIdx === pIdx;

                if (block === '---' || block === '***') {
                  return <hr key={pIdx} className="mx-auto my-6 w-1/3 border-current/20" />;
                }

                const isHeading = block.startsWith('### ') || block.startsWith('## ');
                const displayText = block.replace(/^#{2,3}\s+/, '');

                return (
                  <div
                    key={pIdx}
                    ref={(el) => {
                      paraRefs.current[pIdx] = el;
                    }}
                    className={`group relative rounded-xl px-2.5 py-1.5 transition ${
                      isActiveSpoken ? themeClasses.highlight : 'hover:bg-current/[0.03]'
                    }`}
                  >
                    {isHeading ? (
                      <h3 className="font-display text-lg font-bold">{displayText}</h3>
                    ) : (
                      <p className="whitespace-pre-wrap">{displayText}</p>
                    )}

                    {/* Quick Paragraph Actions (Listen here / Bookmark) */}
                    <div
                      className={`mt-1 flex items-center justify-end gap-2 text-[11px] transition ${
                        isBookmarked || isActiveSpoken
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {ttsSupported && (
                        <button
                          type="button"
                          onClick={() => speakFromParagraph(pIdx)}
                          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-sans font-semibold text-indigo-500 hover:bg-indigo-500/10"
                        >
                          <Headphones className="h-3 w-3" />
                          Listen here
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleBookmarkParagraph(pIdx)}
                        className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-sans font-semibold ${
                          isBookmarked
                            ? 'text-amber-500'
                            : 'opacity-65 hover:text-amber-500 hover:opacity-100'
                        }`}
                      >
                        {isBookmarked ? (
                          <>
                            <BookmarkCheck className="h-3 w-3" /> Bookmarked
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3 w-3" /> Bookmark
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Prev / Next Chapter Navigation */}
            <footer className="mt-10 flex items-center justify-between gap-3 border-t border-current/10 pt-6 font-sans">
              <button
                type="button"
                disabled={chapterIdx === 0}
                onClick={() => goToChapter(chapterIdx - 1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-current/20 px-4 py-2 text-xs font-semibold transition hover:bg-indigo-500/10 disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              <span className={`text-xs font-medium ${themeClasses.muted}`}>
                {chapterIdx + 1} / {readerItems.length}
              </span>

              <button
                type="button"
                disabled={chapterIdx >= readerItems.length - 1}
                onClick={() => goToChapter(chapterIdx + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-35"
              >
                Next Chapter
                <ChevronRight className="h-4 w-4" />
              </button>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
