import { Check, Copy, Dices, Sparkles, Terminal, X } from 'lucide-react';
import { useState } from 'react';
import { calcD20Modifier, formatModifier, type Story } from '../../types/story';

interface TurnComposerDrawerProps {
  story: Story;
  onClose: () => void;
}

/**
 * OOC-inspired Slash Command Chip Composer & Quick Turn Builder.
 * Click any active slash command chip, add your in-character action or OOC note,
 * optionally roll a d20 stat check, and 1-click copy for Gemini or Claude.
 */
export function TurnComposerDrawer({ story, onClose }: TurnComposerDrawerProps) {
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const [actionText, setActionText] = useState('');
  const [oocNote, setOocNote] = useState('');
  const [rollLine, setRollLine] = useState('');
  const [copied, setCopied] = useState(false);

  const activeCommands = story.slashCommands.filter((c) => c.enabled);

  const toggleChip = (cmd: string) => {
    setSelectedChips((prev) =>
      prev.includes(cmd) ? prev.filter((c) => c !== cmd) : [...prev, cmd]
    );
  };

  const quickRoll = (stat: string, score: number) => {
    const d20 = Math.floor(Math.random() * 20) + 1;
    const mod = calcD20Modifier(score);
    const total = d20 + mod;
    const crit = d20 === 20 ? ' (NAT 20!)' : d20 === 1 ? ' (NAT 1!)' : '';
    setRollLine(`/roll ${stat}: 1d20 (${d20}) ${formatModifier(mod)} = ${total}${crit}`);
  };

  const assembledMessage = [
    selectedChips.join(' '),
    actionText.trim(),
    rollLine.trim(),
    oocNote.trim() ? `[OOC: ${oocNote.trim()}]` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const handleCopy = async () => {
    if (!assembledMessage) return;
    await navigator.clipboard.writeText(assembledMessage);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-stone-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Terminal className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                OOC Turn &amp; Chip Composer
              </h2>
              <p className="text-[11px] text-slate-500">
                Tap slash command chips + action + d20 roll to copy straight into chat.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-stone-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-auto p-5">
          {/* Slash Command Chips */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                Slash Command Chips ({activeCommands.length} active)
              </span>
              {selectedChips.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedChips([])}
                  className="text-[11px] font-semibold text-indigo-600 hover:underline"
                >
                  Clear chips
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activeCommands.map((cmd) => {
                const active = selectedChips.includes(cmd.command);
                return (
                  <button
                    key={cmd.id}
                    type="button"
                    title={cmd.description}
                    onClick={() => toggleChip(cmd.command)}
                    className={`rounded-full border px-2.5 py-1 font-mono text-xs font-semibold transition ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xs'
                        : 'border-stone-200 bg-[#FAF9F6] text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700'
                    }`}
                  >
                    {cmd.command}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick d20 Stat Roller */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Dices className="h-3.5 w-3.5 text-sky-600" />
              Attach Instant d20 Check
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(story.protagonist.stats).map(([stat, score]) => (
                <button
                  key={stat}
                  type="button"
                  onClick={() => quickRoll(stat, score)}
                  className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                >
                  {stat} {formatModifier(calcD20Modifier(score))}
                </button>
              ))}
              {rollLine && (
                <button
                  type="button"
                  onClick={() => setRollLine('')}
                  className="rounded-lg px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
                >
                  Clear Roll
                </button>
              )}
            </div>
            {rollLine && (
              <div className="mt-2 rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-1.5 font-mono text-xs font-semibold text-sky-900">
                {rollLine}
              </div>
            )}
          </div>

          {/* In-Character Action */}
          <label className="block">
            <span className="text-xs font-bold text-slate-700">
              In-Character Action / Dialogue
            </span>
            <textarea
              rows={3}
              value={actionText}
              onChange={(e) => setActionText(e.target.value)}
              placeholder={`What does ${story.protagonist.name} say or do next?`}
              className="mt-1.5 w-full rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3 text-sm text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
            />
          </label>

          {/* OOC Director Note */}
          <label className="block">
            <span className="text-xs font-bold text-slate-700">
              Optional [OOC: ...] Director Note
            </span>
            <input
              type="text"
              value={oocNote}
              onChange={(e) => setOocNote(e.target.value)}
              placeholder="e.g., Lean into comedic banter and hint at Seraphina’s cracked crest"
              className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
            />
          </label>

          {/* Live Preview */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              Ready-to-Paste Turn Preview
            </div>
            <pre className="min-h-[92px] whitespace-pre-wrap rounded-2xl border border-stone-200 bg-slate-50 p-3 font-mono text-xs text-slate-800">
              {assembledMessage || 'Tap a slash chip or type an action above...'}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-stone-200 px-5 py-4">
          <button
            type="button"
            onClick={() => {
              setSelectedChips([]);
              setActionText('');
              setOocNote('');
              setRollLine('');
            }}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            Reset All
          </button>
          <button
            type="button"
            disabled={!assembledMessage}
            onClick={() => void handleCopy()}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition disabled:opacity-40 ${
              copied ? 'bg-emerald-600' : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied Turn!' : 'Copy Turn for AI Chat'}
          </button>
        </div>
      </div>
    </div>
  );
}
