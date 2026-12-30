import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  findBestHelpTopic,
  HELP_TOPICS,
  WELCOME_TOUR_STEPS,
  type HelpTopic,
} from '../../data/helpKnowledge';

interface ChatMessage {
  id: string;
  sender: 'guide' | 'user';
  text: string;
  steps?: string[];
}

export function WelcomeTourModal({ onClose }: { onClose: () => void }) {
  const [stepIdx, setStepIdx] = useState(0);
  const step = WELCOME_TOUR_STEPS[stepIdx];
  const isLast = stepIdx === WELCOME_TOUR_STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
        {/* Top gradient header */}
        <div className="relative bg-gradient-to-r from-indigo-600 via-sky-600 to-cyan-500 px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="absolute right-4 top-4 rounded-xl p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold backdrop-blur-xs">
            <Sparkles className="h-3 w-3" />
            {step.badge}
          </span>
          <h2 className="mt-3 font-display text-xl font-extrabold leading-snug">{step.title}</h2>
        </div>

        {/* Body */}
        <div className="p-6">
          <p className="text-sm leading-relaxed text-slate-700">{step.body}</p>

          <div className="mt-4 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-3.5 text-xs leading-relaxed text-indigo-900">
            <strong className="font-semibold">Tip:</strong> {step.tip}
          </div>

          {/* Progress Dots */}
          <div className="mt-6 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {WELCOME_TOUR_STEPS.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setStepIdx(i)}
                  aria-label={`Go to step ${i + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    i === stepIdx ? 'w-6 bg-indigo-600' : 'w-2 bg-stone-200 hover:bg-stone-300'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              {stepIdx > 0 ? (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => i - 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-stone-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Back
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-400 hover:text-slate-600"
                >
                  Skip
                </button>
              )}

              {isLast ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
                >
                  Start Creating
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => i + 1)}
                  className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface HelpAssistantDrawerProps {
  onClose: () => void;
  onReplayTour: () => void;
}

export function HelpAssistantDrawer({ onClose, onReplayTour }: HelpAssistantDrawerProps) {
  const [tab, setTab] = useState<'bot' | 'guide'>('bot');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'guide',
      text: 'Hi! I’m your built-in ArcKeeper Guide (works offline with zero API keys). Tap any quick question below or ask me how anything in the studio works!',
    },
  ]);

  const askTopic = (topic: HelpTopic) => {
    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, sender: 'user', text: topic.question },
      {
        id: `g_${Date.now() + 1}`,
        sender: 'guide',
        text: topic.answer,
        steps: topic.steps,
      },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput('');

    const match = findBestHelpTopic(trimmed);
    const reply: ChatMessage = match
      ? {
          id: `g_${Date.now() + 1}`,
          sender: 'guide',
          text: match.answer,
          steps: match.steps,
        }
      : {
          id: `g_${Date.now() + 1}`,
          sender: 'guide',
          text: 'I couldn’t find an exact match for that phrase—try asking about starting with Gemini/Claude, `/save` syncing, Slash Commands, Turn Chips, d20 rolls, Codex & Affinities, Rollbacks, Branching, or Local vs. Cloud sync!',
        };

    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, sender: 'user', text: trimmed },
      reply,
    ]);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col border-l border-stone-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-xs">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                ArcKeeper Guide &amp; Help
              </h2>
              <p className="text-[11px] text-slate-500">
                Instant interactive Q&amp;A &amp; studio walkthrough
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

        {/* Mode Tabs */}
        <div className="flex items-center justify-between border-b border-stone-100 bg-[#FAF9F6] px-4 py-2">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setTab('bot')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'bot'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-stone-200/70'
              }`}
            >
              <MessageCircleQuestion className="h-3.5 w-3.5" />
              Ask Guide Bot
            </button>
            <button
              type="button"
              onClick={() => setTab('guide')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'guide'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-stone-200/70'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Quick Reference
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onReplayTour();
            }}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            <RotateCcw className="h-3 w-3" />
            Replay Tour
          </button>
        </div>

        {/* TAB 1: Interactive Help Bot */}
        {tab === 'bot' ? (
          <>
            <div className="flex-1 space-y-3 overflow-auto p-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-indigo-600 text-white'
                        : 'border border-stone-200 bg-[#FAF9F6] text-slate-800'
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.steps && m.steps.length > 0 && (
                      <ol className="mt-2 list-decimal space-y-1 pl-4 text-slate-700">
                        {m.steps.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ol>
                    )}
                  </div>
                </div>
              ))}

              {/* Quick Topic Chips */}
              <div className="pt-2">
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Suggested Questions
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {HELP_TOPICS.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => askTopic(topic)}
                      className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700"
                    >
                      {topic.question}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-stone-200 bg-white p-3.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about /save, slash commands, rollback..."
                className="flex-1 rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700"
                aria-label="Ask question"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </>
        ) : (
          /* TAB 2: Quick Visual Reference Guide */
          <div className="flex-1 space-y-4 overflow-auto p-5 text-xs text-slate-700">
            <section className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
              <h3 className="font-display text-sm font-bold text-indigo-950">
                The 4-Step ArcKeeper Loop
              </h3>
              <ol className="mt-2.5 space-y-2 text-slate-700">
                <li>
                  <strong className="text-indigo-700">1. Prepare:</strong> Load a starter template
                  or customize your Blueprint, Character Sheet, and Codex.
                </li>
                <li>
                  <strong className="text-indigo-700">2. Launch / Resume:</strong> Click{' '}
                  <strong>Copy for AI Chat</strong> and paste into Gemini AI Pro or Claude Pro.
                </li>
                <li>
                  <strong className="text-indigo-700">3. Direct &amp; Play:</strong> Use{' '}
                  <strong>Turn Chips</strong>, slash commands, d20 rolls, and{' '}
                  <code className="rounded bg-white px-1 py-0.5 font-mono">[OOC: ...]</code> notes.
                </li>
                <li>
                  <strong className="text-indigo-700">4. Sync:</strong> Send{' '}
                  <code className="rounded bg-white px-1 py-0.5 font-mono">/save</code> in chat →
                  paste into <strong>Import /save</strong> to preview diffs and save a rollback
                  checkpoint.
                </li>
              </ol>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-4">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Favorite Slash Commands Cheat Sheet
              </h3>
              <div className="mt-2.5 space-y-1.5">
                {[
                  ['/save', 'Export strict JSON state to sync back into ArcKeeper'],
                  ['/Inner', 'Peek into an NPC’s raw unspoken inner thoughts'],
                  ['/POVSwitch', 'Replay the last scene through another character’s eyes'],
                  ['/Relations', 'View who feels what about you right now'],
                  ['/Audience', 'Watch imaginary anime viewers react to the scene'],
                  ['/Forum', 'Read an anonymous in-world board debating your exploits'],
                  ['/Advance', 'Break a lull by dropping a fresh event into the scene'],
                  ['/LuckyRoll', 'Roll fate d20—luck decides what happens next'],
                  ['[OOC: ...]', 'Send direct author/GM notes without breaking immersion'],
                ].map(([cmd, desc]) => (
                  <div key={cmd} className="flex items-start gap-2">
                    <code className="shrink-0 rounded-md bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-bold text-indigo-700">
                      {cmd}
                    </code>
                    <span className="text-slate-600">{desc}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-4">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Zero-Cost &amp; Privacy Guarantee
              </h3>
              <p className="mt-1.5 leading-relaxed text-slate-600">
                Guests automatically use <strong>Local Preview Mode</strong> (stored privately in
                their own browser). Export full <code className="font-mono">.json</code> backups
                anytime to keep permanent copies or transfer campaigns across devices.
              </p>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
