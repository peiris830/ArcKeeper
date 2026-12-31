import {
  BookDown,
  BookOpenText,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileCode2,
  FileText,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BOOK_FORMATS,
  compileBookAdaptationPrompt,
  exportBookAsEpub,
  exportBookAsHtml,
  exportBookAsMarkdown,
  formatBookChapterBadge,
  openPrintableBookPdf,
  PLOT_DIRECTIONS,
  type ExportBookOptions,
} from '../../engine/bookStudio';
import { estimateTokens } from '../../engine/promptCompiler';
import {
  createId,
  type BookChapter,
  type BookFormat,
  type EpisodeRecord,
  type PlotDirection,
  type Story,
} from '../../types/story';

interface BookStudioTabProps {
  story: Story;
  episodes: EpisodeRecord[];
  onChange: (updater: (prev: Story) => Story) => void;
}

export function BookStudioTab({ story, episodes, onChange }: BookStudioTabProps) {
  const chapters = useMemo(
    () => [...(story.bookChapters ?? [])].sort((a, b) => a.chapterNumber - b.chapterNumber),
    [story.bookChapters]
  );

  // Adaptation Prompt Builder state
  const [format, setFormat] = useState<BookFormat>('light-novel');
  const [plotDirection, setPlotDirection] = useState<PlotDirection>('canon-faithful');
  const [chapterNum, setChapterNum] = useState<number>(() =>
    chapters.length > 0 ? Math.max(...chapters.map((c) => c.chapterNumber)) + 1 : 1
  );
  const [spotlightCharacter, setSpotlightCharacter] = useState('');
  const [customDivergence, setCustomDivergence] = useState('');
  const [chapterGoal, setChapterGoal] = useState('');
  const [targetWordCount, setTargetWordCount] = useState(1800);
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Export state
  const [exportSource, setExportSource] = useState<ExportBookOptions['source']>(
    chapters.length > 0 ? 'chapters' : 'episodes'
  );
  const [authorName, setAuthorName] = useState('');
  const [includeCastAppendix, setIncludeCastAppendix] = useState(true);
  const [includeCodexAppendix, setIncludeCodexAppendix] = useState(true);
  const [exportToast, setExportToast] = useState<string | null>(null);

  // New chapter paste box
  const [showAddChapter, setShowAddChapter] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');

  const compiledPrompt = useMemo(
    () =>
      compileBookAdaptationPrompt(story, episodes, {
        format,
        plotDirection,
        chapterNumber: chapterNum,
        spotlightCharacter,
        customDivergence,
        chapterGoal,
        targetWordCount,
        includeExistingChaptersContext: true,
      }),
    [
      story,
      episodes,
      format,
      plotDirection,
      chapterNum,
      spotlightCharacter,
      customDivergence,
      chapterGoal,
      targetWordCount,
    ]
  );

  const tokenStats = useMemo(() => estimateTokens(compiledPrompt), [compiledPrompt]);

  const totalBookWords = useMemo(
    () =>
      chapters.reduce((sum, ch) => {
        const w = ch.content.trim() ? ch.content.trim().split(/\s+/).length : 0;
        return sum + w;
      }, 0),
    [chapters]
  );

  const notifyExport = (msg: string) => {
    setExportToast(msg);
    window.setTimeout(() => setExportToast(null), 2600);
  };

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(compiledPrompt);
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const currentExportOptions: ExportBookOptions = {
    source: exportSource,
    authorName,
    includeCastAppendix,
    includeCodexAppendix,
  };

  const saveNewChapter = () => {
    if (!draftContent.trim()) return;
    const now = new Date().toISOString();
    const nextNum =
      chapters.length > 0 ? Math.max(...chapters.map((c) => c.chapterNumber)) + 1 : chapterNum;
    const nextChapter: BookChapter = {
      id: createId('ch'),
      chapterNumber: nextNum,
      title: draftTitle.trim() || `Chapter ${nextNum}`,
      format,
      plotDirection,
      divergenceNote: customDivergence.trim() || spotlightCharacter.trim() || undefined,
      content: draftContent.trim(),
      createdAt: now,
      updatedAt: now,
    };
    onChange((prev) => ({
      ...prev,
      bookChapters: [...(prev.bookChapters ?? []), nextChapter],
    }));
    setDraftTitle('');
    setDraftContent('');
    setChapterNum(nextNum + 1);
    setExportSource('chapters');
    setShowAddChapter(false);
  };

  const updateChapter = (id: string, patch: Partial<BookChapter>) => {
    onChange((prev) => ({
      ...prev,
      bookChapters: (prev.bookChapters ?? []).map((c) =>
        c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
      ),
    }));
  };

  const deleteChapter = (id: string) => {
    onChange((prev) => ({
      ...prev,
      bookChapters: (prev.bookChapters ?? []).filter((c) => c.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Top Grid: Adaptation Prompt Compiler (7 cols) + Multi-Format Book Exporter (5 cols) */}
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-12">
        {/* Left: Varying Plot Direction & Format Studio */}
        <section className="min-w-0 space-y-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Wand2 className="h-4 w-4 text-indigo-600" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Book &amp; Adaptation Prompt Studio
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Spin your story into a Light Novel, Anime Screenplay, Manga Script, or CYOA Gamebook
                with any plot direction — via copy-paste or live MCP in Claude/Gemini.
              </p>
            </div>
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-indigo-700">
              ~{tokenStats.approxTokens.toLocaleString()} tokens
            </span>
          </div>

          {/* 1. Format Picker */}
          <div>
            <span className="text-xs font-bold text-slate-700">1. Choose Book Format</span>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {BOOK_FORMATS.map((f) => {
                const active = format === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormat(f.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-indigo-400 bg-indigo-50/70 ring-1 ring-indigo-200'
                        : 'border-stone-200 bg-[#FAF9F6] hover:border-indigo-200 hover:bg-white'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">{f.label}</div>
                    <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                      {f.tagline}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Plot Direction Picker */}
          <div>
            <span className="text-xs font-bold text-slate-700">2. Choose Plot Direction</span>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {PLOT_DIRECTIONS.map((p) => {
                const active = plotDirection === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlotDirection(p.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-sky-400 bg-sky-50/70 ring-1 ring-sky-200'
                        : 'border-stone-200 bg-[#FAF9F6] hover:border-sky-200 hover:bg-white'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">{p.label}</div>
                    <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                      {p.tagline}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Fine-Tuning Options */}
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Chapter #</span>
              <input
                type="number"
                min={1}
                value={chapterNum}
                onChange={(e) => setChapterNum(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 font-mono text-xs font-bold text-slate-800"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Target Words</span>
              <select
                value={targetWordCount}
                onChange={(e) => setTargetWordCount(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value={1000}>~1,000 words (Crisp)</option>
                <option value={1800}>~1,800 words (LN Chapter)</option>
                <option value={3000}>~3,000 words (Full Chapter)</option>
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">
                Spotlight / POV Character
              </span>
              <input
                type="text"
                list="arckeeper-cast-list"
                value={spotlightCharacter}
                onChange={(e) => setSpotlightCharacter(e.target.value)}
                placeholder="Optional character..."
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-slate-800"
              />
              <datalist id="arckeeper-cast-list">
                {story.characters.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">
                Custom &ldquo;What-If&rdquo; Twist / Divergence (Optional)
              </span>
              <input
                type="text"
                value={customDivergence}
                onChange={(e) => setCustomDivergence(e.target.value)}
                placeholder="e.g., What if Ren rejected the 5th Authority?"
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">
                Chapter Focus / Key Beats (Optional)
              </span>
              <input
                type="text"
                value={chapterGoal}
                onChange={(e) => setChapterGoal(e.target.value)}
                placeholder="e.g., End on the arrival at Skyport Valen"
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:outline-none"
              />
            </label>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-4">
            <button
              type="button"
              onClick={() => setShowPromptPreview((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-stone-50"
            >
              {showPromptPreview ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
              {showPromptPreview ? 'Hide Prompt' : 'Preview Prompt'}
            </button>

            <button
              type="button"
              onClick={() => void handleCopyPrompt()}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs transition ${
                copiedPrompt ? 'bg-emerald-600' : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {copiedPrompt ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedPrompt ? 'Copied Book Prompt!' : 'Copy Chapter Prompt for AI Chat'}
            </button>
          </div>

          {showPromptPreview && (
            <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-2xl border border-stone-200 bg-slate-50 p-4 font-mono text-[11px] leading-relaxed text-slate-800">
              {compiledPrompt}
            </pre>
          )}
        </section>

        {/* Right: Multi-Format Instant Book Exporter */}
        <section className="flex min-w-0 flex-col justify-between space-y-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6 lg:col-span-5">
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2">
                <BookDown className="h-4 w-4 text-sky-600" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Publish &amp; Export Book
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Compile your story into a real e-book, printable PDF, Markdown manuscript, or
                shareable HTML reader — 100% client-side, \$0 cost.
              </p>
            </div>

            {exportToast && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                {exportToast}
              </div>
            )}

            <div className="space-y-3 rounded-2xl border border-stone-100 bg-[#FAF9F6] p-4">
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Book Content Source
                </span>
                <select
                  value={exportSource}
                  onChange={(e) =>
                    setExportSource(e.target.value as ExportBookOptions['source'])
                  }
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                >
                  <option value="chapters">
                    Written Book Chapters ({chapters.length} saved)
                  </option>
                  <option value="episodes">
                    Episode Archive Chronicle ({episodes.length} episodes)
                  </option>
                  <option value="both">
                    Both Book Chapters + Episode Archive
                  </option>
                </select>
              </label>

              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Author Credit (Title Page)
                </span>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder={`${story.protagonist.name} / ArcKeeper Studio`}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs text-slate-800"
                />
              </label>

              <div className="flex flex-col gap-2 pt-1 text-xs text-slate-700">
                <label className="inline-flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={includeCastAppendix}
                    onChange={(e) => setIncludeCastAppendix(e.target.checked)}
                    className="rounded accent-indigo-600"
                  />
                  Include Cast &amp; Protagonist Appendix
                </label>
                <label className="inline-flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={includeCodexAppendix}
                    onChange={(e) => setIncludeCodexAppendix(e.target.checked)}
                    className="rounded accent-indigo-600"
                  />
                  Include World Codex Glossary Appendix
                </label>
              </div>
            </div>

            {/* 4 Format Export Buttons */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  exportBookAsEpub(story, episodes, currentExportOptions);
                  notifyExport('Downloaded .epub e-book!');
                }}
                className="flex flex-col items-start gap-1 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-left transition hover:bg-indigo-600 hover:text-white group"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-800 group-hover:text-white">
                  <BookOpenText className="h-4 w-4" />
                  EPUB 3 E-Book
                </span>
                <span className="text-[11px] text-indigo-700/80 group-hover:text-indigo-100">
                  Kindle, Apple Books, Calibre
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  openPrintableBookPdf(story, episodes, currentExportOptions);
                  notifyExport('Opened printable light-novel PDF view.');
                }}
                className="flex flex-col items-start gap-1 rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5 text-left transition hover:bg-sky-600 hover:text-white group"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 group-hover:text-white">
                  <Printer className="h-4 w-4" />
                  Print / Save PDF
                </span>
                <span className="text-[11px] text-sky-700/80 group-hover:text-sky-100">
                  Typeset light-novel layout
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  exportBookAsHtml(story, episodes, currentExportOptions);
                  notifyExport('Downloaded standalone HTML Web Book!');
                }}
                className="flex flex-col items-start gap-1 rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3.5 text-left transition hover:border-indigo-300 hover:bg-white"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <FileCode2 className="h-4 w-4 text-indigo-600" />
                  Web Book (.html)
                </span>
                <span className="text-[11px] text-slate-500">
                  Offline reader with theme toggle
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  exportBookAsMarkdown(story, episodes, currentExportOptions);
                  notifyExport('Downloaded Markdown manuscript (.md)!');
                }}
                className="flex flex-col items-start gap-1 rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3.5 text-left transition hover:border-indigo-300 hover:bg-white"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <FileText className="h-4 w-4 text-sky-600" />
                  Markdown (.md)
                </span>
                <span className="text-[11px] text-slate-500">
                  Obsidian, Notion, GitHub
                </span>
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 text-[11px] leading-relaxed text-indigo-900">
            <strong className="inline-flex items-center gap-1 font-semibold">
              <Sparkles className="h-3 w-3" /> MCP Live Book Drafting:
            </strong>{' '}
            In Claude Pro or Gemini connected to ArcKeeper MCP, ask the AI to adapt this story in
            any format &amp; plot direction — it can call{' '}
            <code className="rounded bg-white px-1 py-0.5 font-mono">save_book_chapter</code> so
            chapters appear automatically below!
          </div>
        </section>
      </div>

      {/* Bottom Section: Saved Book Chapters Manuscript */}
      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Book Manuscript Chapters ({chapters.length})
            </h2>
            <p className="text-xs text-slate-500">
              {totalBookWords.toLocaleString()} total words drafted · Paste chapters from Gemini /
              Claude or sync live via MCP.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddChapter((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            {showAddChapter ? 'Cancel' : 'Add / Paste Chapter'}
          </button>
        </div>

        {/* Add Chapter Form */}
        {showAddChapter && (
          <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/30 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder={`Chapter ${chapterNum} Title (e.g., The White Interval)`}
                className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-400 focus:outline-none"
              />
              <div className="flex items-center text-xs font-medium text-indigo-700">
                Tagged as:{' '}
                <strong className="ml-1">
                  {BOOK_FORMATS.find((f) => f.id === format)?.label} ·{' '}
                  {PLOT_DIRECTIONS.find((p) => p.id === plotDirection)?.label}
                </strong>
              </div>
            </div>
            <textarea
              rows={8}
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              placeholder="Paste the full chapter prose, screenplay, manga script, or CYOA passages generated by Gemini or Claude..."
              className="w-full rounded-xl border border-stone-200 bg-white p-3.5 text-sm leading-relaxed text-slate-800 focus:border-indigo-400 focus:outline-none"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={!draftContent.trim()}
                onClick={saveNewChapter}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
              >
                Save Chapter to Book
              </button>
            </div>
          </div>
        )}

        {/* Saved Chapters List */}
        {chapters.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-[#FAF9F6] p-10 text-center text-sm text-slate-500">
            No written book chapters saved yet. Pick a Format &amp; Plot Direction above to copy a
            chapter prompt for Gemini/Claude, click <strong>Add / Paste Chapter</strong>, or export
            your <strong>Episode Archive Chronicle</strong> directly!
          </div>
        ) : (
          <div className="space-y-4">
            {chapters.map((ch) => {
              const wordCount = ch.content.trim() ? ch.content.trim().split(/\s+/).length : 0;
              return (
                <article
                  key={ch.id}
                  className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                      <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">
                        Ch. {ch.chapterNumber}
                      </span>
                      <input
                        type="text"
                        value={ch.title}
                        onChange={(e) => updateChapter(ch.id, { title: e.target.value })}
                        className="min-w-0 flex-1 rounded-lg bg-transparent px-1 font-display text-sm font-bold text-slate-900 focus:bg-white focus:outline-none"
                      />
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-100">
                        {formatBookChapterBadge(ch)}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        {wordCount.toLocaleString()} words
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteChapter(ch.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {ch.divergenceNote && (
                    <div className="mt-1.5 text-[11px] font-medium text-sky-700">
                      Divergence / Focus: {ch.divergenceNote}
                    </div>
                  )}

                  <textarea
                    rows={7}
                    value={ch.content}
                    onChange={(e) => updateChapter(ch.id, { content: e.target.value })}
                    className="mt-2.5 w-full rounded-xl border border-stone-200 bg-white p-3 text-xs leading-relaxed text-slate-800 focus:border-indigo-400 focus:outline-none"
                  />
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
