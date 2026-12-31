import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  Layers,
  PlugZap,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  compileWorldbuildingPrompt,
  createScaffoldCardsForMissingPillars,
  evaluateWorldbuildingCoverage,
  WORLDBUILDING_PILLARS,
  type WorldbuildingPromptMode,
} from '../../data/worldbuildingTemplate';
import { buildMcpWorldbuildingCommandPrompt } from '../../engine/mcpPromptGenerator';
import type { CodexEntry, Story } from '../../types/story';

interface WorldbuildingTemplateModalProps {
  story: Story;
  onClose: () => void;
  onScaffoldCards: (newCards: CodexEntry[]) => void;
}

export function WorldbuildingTemplateModal({
  story,
  onClose,
  onScaffoldCards,
}: WorldbuildingTemplateModalProps) {
  const coverage = useMemo(() => evaluateWorldbuildingCoverage(story), [story]);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    WORLDBUILDING_PILLARS.map((p) => p.id)
  );
  const [mode, setMode] = useState<WorldbuildingPromptMode | 'mcp-live'>('expand-save-json');
  const [customNotes, setCustomNotes] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [scaffoldMsg, setScaffoldMsg] = useState<string | null>(null);

  const compiledPrompt = useMemo(() => {
    if (mode === 'mcp-live') {
      return buildMcpWorldbuildingCommandPrompt(story, {
        selectedPillarIds: selectedIds,
        customNotes,
      });
    }
    return compileWorldbuildingPrompt(story, {
      mode,
      selectedPillarIds: selectedIds,
      customNotes,
    });
  }, [story, mode, selectedIds, customNotes]);

  const missingCount = WORLDBUILDING_PILLARS.length - coverage.coveredIds.size;

  const togglePillar = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectMissingOnly = () => {
    const missing = WORLDBUILDING_PILLARS.filter((p) => !coverage.coveredIds.has(p.id)).map(
      (p) => p.id
    );
    setSelectedIds(missing.length > 0 ? missing : WORLDBUILDING_PILLARS.map((p) => p.id));
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(compiledPrompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setShowPreview(true);
    }
  };

  const handleScaffold = () => {
    const cards = createScaffoldCardsForMissingPillars(story, selectedIds);
    if (cards.length === 0) {
      setScaffoldMsg('All selected pillars already exist in your Codex!');
      window.setTimeout(() => setScaffoldMsg(null), 2600);
      return;
    }
    onScaffoldCards(cards);
    setScaffoldMsg(`Added ${cards.length} structured Codex pillar card${cards.length === 1 ? '' : 's'} to your story!`);
    window.setTimeout(() => setScaffoldMsg(null), 3200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-2.5 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-indigo-600 via-sky-600 to-cyan-500 px-5 py-4 text-white sm:px-6 sm:py-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close worldbuilding blueprint"
            className="absolute right-4 top-4 rounded-xl p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold backdrop-blur-xs">
            <Layers className="h-3.5 w-3.5" />
            Extensive Codex &amp; Worldbuilding Blueprint (10–14+ Cards)
          </span>
          <h2 className="mt-2 font-display text-lg font-extrabold sm:text-xl">
            Deep Worldbuilding Template &amp; AI Expansion Prompt
          </h2>
          <p className="mt-1 text-xs text-white/85">
            Ensure every story feels vivid with Economy/Currency &amp; Price Anchors, 3–4 Sensory
            Locations, Politics, Culture, Bestiary, Artifacts, and Factions.
          </p>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {/* Live Story Coverage Meter */}
          <div className="grid gap-2.5 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 sm:grid-cols-4">
            <div>
              <div className="text-[10px] font-bold uppercase text-indigo-700">Codex Pillars</div>
              <div className="mt-0.5 font-display text-lg font-extrabold text-slate-900">
                {coverage.coveredIds.size} / {WORLDBUILDING_PILLARS.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-indigo-700">Locations</div>
              <div className="mt-0.5 font-display text-lg font-extrabold text-slate-900">
                {coverage.locationCount}{' '}
                <span className="text-xs font-medium text-slate-500">(target 3–4)</span>
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-indigo-700">Factions</div>
              <div className="mt-0.5 font-display text-lg font-extrabold text-slate-900">
                {coverage.factionCount}{' '}
                <span className="text-xs font-medium text-slate-500">(target 3–5)</span>
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-indigo-700">Total Codex Cards</div>
              <div className="mt-0.5 font-display text-lg font-extrabold text-slate-900">
                {coverage.codexCount}{' '}
                <span className="text-xs font-medium text-slate-500">(target 10–14+)</span>
              </div>
            </div>
          </div>

          {/* Prompt Mode Toggle */}
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Choose How to Use This Blueprint
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setMode('expand-save-json')}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  mode === 'expand-save-json'
                    ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-100'
                    : 'border-stone-200 bg-[#FAF9F6] hover:bg-white'
                }`}
              >
                <div className="text-xs font-bold text-slate-900">
                  Expand via `/save` JSON
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                  For manual chats: generates missing pillars as a ready-to-import <code>/save</code>{' '}
                  JSON block.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('mcp-live')}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  mode === 'mcp-live'
                    ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-100'
                    : 'border-stone-200 bg-[#FAF9F6] hover:bg-white'
                }`}
              >
                <div className="inline-flex items-center gap-1 text-xs font-bold text-emerald-900">
                  <PlugZap className="h-3.5 w-3.5 text-emerald-600" />
                  MCP Live Expand
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                  Compact command for Claude/Gemini MCP to call{' '}
                  <code>get_worldbuilding_template</code> &amp; save directly to Firestore!
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('new-world-blueprint')}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  mode === 'new-world-blueprint'
                    ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-100'
                    : 'border-stone-200 bg-[#FAF9F6] hover:bg-white'
                }`}
              >
                <div className="text-xs font-bold text-slate-900">
                  New-World Master Spec
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                  Reusable spec to paste into any fresh chat to blueprint a vivid new world from
                  scratch.
                </p>
              </button>
            </div>
          </div>

          {/* 10 Pillars Checklist */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Select Worldbuilding Pillars ({selectedIds.length}/{WORLDBUILDING_PILLARS.length})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedIds(WORLDBUILDING_PILLARS.map((p) => p.id))}
                  className="rounded-lg bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  Select All
                </button>
                {missingCount > 0 && (
                  <button
                    type="button"
                    onClick={selectMissingOnly}
                    className="rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    Missing Only ({missingCount})
                  </button>
                )}
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {WORLDBUILDING_PILLARS.map((pillar) => {
                const checked = selectedIds.includes(pillar.id);
                const covered = coverage.coveredIds.has(pillar.id);
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => togglePillar(pillar.id)}
                    className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition ${
                      checked
                        ? 'border-indigo-300 bg-indigo-50/40'
                        : 'border-stone-200 bg-[#FAF9F6] opacity-75 hover:opacity-100'
                    }`}
                  >
                    {checked ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-indigo-100">
                          {pillar.category}
                        </span>
                        {pillar.recommendedPinned && (
                          <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                            Pin
                          </span>
                        )}
                        <span
                          className={`ml-auto text-[10px] font-bold ${
                            covered ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        >
                          {covered ? '✓ Present' : 'Missing'}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-bold text-slate-900">{pillar.title}</div>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                        {pillar.shortDesc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Worldbuilding Directives */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              3. Custom World Rules / Economic Details (Optional)
            </label>
            <textarea
              rows={2}
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="e.g., Dual currency: Silver Sols + Soul Shards; airship sky-guilds; 3 moons; harsh winter festival coming in 10 days..."
              className="w-full rounded-2xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2 text-xs leading-relaxed text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
            />
          </div>

          {scaffoldMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
              {scaffoldMsg}
            </div>
          )}

          {/* Collapsible Prompt Preview */}
          <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6]">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-2.5 text-xs font-bold text-slate-700"
            >
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                Preview Compiled Worldbuilding Template Prompt
              </span>
              {showPreview ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>
            {showPreview && (
              <pre className="max-h-64 overflow-auto border-t border-stone-200 bg-slate-900 p-4 font-mono text-[11px] leading-relaxed text-slate-100 whitespace-pre-wrap">
                {compiledPrompt}
              </pre>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-[#FAF9F6] px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={handleScaffold}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            <Wand2 className="h-3.5 w-3.5" />
            Scaffold Missing Cards Into Codex
          </button>

          <button
            type="button"
            onClick={() => void handleCopyPrompt()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-sky-700"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied Blueprint Prompt!' : 'Copy Blueprint Prompt for Gemini / Claude'}
          </button>
        </div>
      </div>
    </div>
  );
}
