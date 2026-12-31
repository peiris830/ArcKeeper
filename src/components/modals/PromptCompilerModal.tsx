import {
  Check,
  Copy,
  FileText,
  PlugZap,
  Rocket,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { buildMcpLiveSessionPrompt } from '../../engine/mcpPromptGenerator';
import {
  compileStoryPrompt,
  estimateTokens,
  type CodexFilterMode,
  type PromptMode,
  type TargetAiChat,
} from '../../engine/promptCompiler';
import type { EpisodeRecord, Story } from '../../types/story';

interface PromptCompilerModalProps {
  story: Story;
  episodes: EpisodeRecord[];
  initialMode?: PromptMode;
  onClose: () => void;
}

export function PromptCompilerModal({
  story,
  episodes,
  initialMode,
  onClose,
}: PromptCompilerModalProps) {
  const [mode, setMode] = useState<PromptMode | 'mcp'>(
    initialMode ?? (episodes.length > 0 && story.currentEpisode > 1 ? 'resume' : 'launch')
  );
  const [mcpActionMode, setMcpActionMode] = useState<'launch' | 'resume'>(
    episodes.length > 0 && story.currentEpisode > 1 ? 'resume' : 'launch'
  );
  const [targetAi, setTargetAi] = useState<TargetAiChat>('universal');
  const [codexMode, setCodexMode] = useState<CodexFilterMode>('all');
  const [includeSecrets, setIncludeSecrets] = useState(true);
  const [maxEpisodes, setMaxEpisodes] = useState(8);
  const [copied, setCopied] = useState(false);

  const compiled = useMemo(() => {
    if (mode === 'mcp') {
      return buildMcpLiveSessionPrompt(story, {
        mode: mcpActionMode,
        codexMode,
        includeSecrets,
      });
    }
    return compileStoryPrompt(story, episodes, {
      mode,
      targetAi,
      codexMode,
      includeSecrets,
      maxEpisodes,
    });
  }, [story, episodes, mode, mcpActionMode, targetAi, codexMode, includeSecrets, maxEpisodes]);

  const stats = useMemo(() => estimateTokens(compiled), [compiled]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(compiled);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-2 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                AI Prompt Compiler (Gemini / Claude)
              </h2>
              <p className="text-xs text-slate-500">
                Zero API keys required — copy and paste straight into Gemini AI Pro or Claude Pro.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-stone-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Controls */}
        <div className="space-y-3 border-b border-stone-100 bg-[#FAF9F6] px-4 py-3 sm:px-6 sm:py-4">
          {/* Mode Switch */}
          <div className="grid gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setMode('launch')}
              className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                mode === 'launch'
                  ? 'border-indigo-300 bg-white shadow-xs ring-2 ring-indigo-100'
                  : 'border-stone-200 bg-white/60 hover:bg-white'
              }`}
            >
              <Rocket
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  mode === 'launch' ? 'text-indigo-600' : 'text-slate-400'
                }`}
              />
              <div>
                <div className="text-xs font-bold text-slate-900">New Story Launch</div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  Full blueprint, stats, opening scene &amp; `/save` for manual chats.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode('resume')}
              className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                mode === 'resume'
                  ? 'border-indigo-300 bg-white shadow-xs ring-2 ring-indigo-100'
                  : 'border-stone-200 bg-white/60 hover:bg-white'
              }`}
            >
              <RotateCw
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  mode === 'resume' ? 'text-indigo-600' : 'text-slate-400'
                }`}
              />
              <div>
                <div className="text-xs font-bold text-slate-900">Resume in New Chat</div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  Full sheet, codex, recaps &amp; cliffhanger for manual chats.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode('mcp')}
              className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                mode === 'mcp'
                  ? 'border-emerald-400 bg-emerald-50/70 shadow-xs ring-2 ring-emerald-100'
                  : 'border-stone-200 bg-white/60 hover:bg-white'
              }`}
            >
              <PlugZap
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  mode === 'mcp' ? 'text-emerald-600' : 'text-slate-400'
                }`}
              />
              <div>
                <div className="text-xs font-bold text-slate-900">MCP Live Command</div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  Compact ~120-token command for Claude/Gemini with ArcKeeper MCP!
                </div>
              </div>
            </button>
          </div>

          {/* Fine-tuning bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              {mode === 'mcp' ? (
                <div className="flex items-center gap-1.5">
                  <PlugZap className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="font-semibold text-slate-600">MCP Session:</span>
                  <select
                    value={mcpActionMode}
                    onChange={(e) => setMcpActionMode(e.target.value as 'launch' | 'resume')}
                    className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
                  >
                    <option value="resume">Resume Current Episode ({story.currentEpisode})</option>
                    <option value="launch">Launch Fresh Episode 1</option>
                  </select>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-semibold text-slate-600">Target:</span>
                  <select
                    value={targetAi}
                    onChange={(e) => setTargetAi(e.target.value as TargetAiChat)}
                    className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
                  >
                    <option value="universal">Universal (Gemini &amp; Claude)</option>
                    <option value="gemini">Gemini AI Pro</option>
                    <option value="claude">Claude Pro</option>
                  </select>
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-600">Codex:</span>
                <select
                  value={codexMode}
                  onChange={(e) => setCodexMode(e.target.value as CodexFilterMode)}
                  className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
                >
                  <option value="all">Full Codex ({story.codex.length})</option>
                  <option value="smart">Smart: Pinned + Active Keywords</option>
                </select>
              </div>

              {mode === 'resume' && (
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-600">Recaps:</span>
                  <select
                    value={maxEpisodes}
                    onChange={(e) => setMaxEpisodes(Number(e.target.value))}
                    className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
                  >
                    <option value={3}>Last 3 Episodes</option>
                    <option value={8}>Last 8 Episodes</option>
                    <option value={25}>All Recent (25)</option>
                  </select>
                </div>
              )}

              <label className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={includeSecrets}
                  onChange={(e) => setIncludeSecrets(e.target.checked)}
                  className="rounded accent-indigo-600"
                />
                Include GM Secrets
              </label>
            </div>

            {/* Token & Char Counter */}
            <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1 font-mono text-[11px] font-semibold text-slate-600">
              <FileText className="h-3.5 w-3.5 text-indigo-500" />
              <span>{stats.chars.toLocaleString()} chars</span>
              <span className="text-stone-300">|</span>
              <span className="text-indigo-700">~{stats.approxTokens.toLocaleString()} tokens</span>
            </div>
          </div>
        </div>

        {/* Compiled Prompt Preview */}
        <div className="min-h-0 flex-1 overflow-auto bg-slate-50 p-3 sm:p-5">
          <pre className="break-words whitespace-pre-wrap rounded-2xl border border-stone-200 bg-white p-3.5 font-mono text-[11px] leading-relaxed text-slate-800 shadow-2xs sm:p-4 sm:text-xs">
            {compiled}
          </pre>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-stone-200 bg-white px-4 py-3 sm:px-6 sm:py-4">
          <p className="text-xs text-slate-500">
            Tip: At the end of your session, type{' '}
            <code className="rounded bg-stone-100 px-1.5 py-0.5 font-semibold text-indigo-700">
              /save
            </code>{' '}
            in chat, then import the JSON block back into ArcKeeper.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-stone-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold text-white shadow-sm transition ${
                copied
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied to Clipboard!' : 'Copy Prompt to Clipboard'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
