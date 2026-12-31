import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  HelpCircle,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  findBestHelpTopic,
  GUIDED_PLAYBOOKS,
  HELP_TOPICS,
  WELCOME_TOUR_STEPS,
  WORKSPACE_TAB_MAP,
  type HelpCategory,
  type HelpTopic,
} from '../../data/helpKnowledge';

interface ChatMessage {
  id: string;
  sender: 'guide' | 'user';
  text: string;
  steps?: string[];
  followUps?: HelpTopic[];
}

export function WelcomeTourModal({ onClose }: { onClose: () => void }) {
  const [stepIdx, setStepIdx] = useState(0);
  const step = WELCOME_TOUR_STEPS[stepIdx];
  const isLast = stepIdx === WELCOME_TOUR_STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-xs sm:p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
        {/* Top gradient header */}
        <div className="relative bg-gradient-to-r from-indigo-600 via-sky-600 to-cyan-500 px-5 py-5 text-white sm:px-6">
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
          <h2 className="mt-3 font-display text-lg font-extrabold leading-snug sm:text-xl">
            {step.title}
          </h2>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6">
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
  initialTopicId?: string | null;
}

const CATEGORY_TABS: { id: HelpCategory; label: string }[] = [
  { id: 'start', label: 'Start Here' },
  { id: 'play', label: 'AI Play & /save' },
  { id: 'books', label: 'Books & Manga' },
  { id: 'safety', label: 'Sync & Backups' },
];

export function HelpAssistantDrawer({
  onClose,
  onReplayTour,
  initialTopicId,
}: HelpAssistantDrawerProps) {
  const [tab, setTab] = useState<'bot' | 'playbooks' | 'reference'>('bot');
  const [topicCategory, setTopicCategory] = useState<HelpCategory>('start');
  const [openPlaybookId, setOpenPlaybookId] = useState<string>(GUIDED_PLAYBOOKS[0].id);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const initialTopic = initialTopicId
      ? HELP_TOPICS.find((t) => t.id === initialTopicId)
      : undefined;
    if (initialTopic) {
      const followUps = (initialTopic.followUpIds ?? [])
        .map((id) => HELP_TOPICS.find((t) => t.id === id))
        .filter((t): t is HelpTopic => Boolean(t));
      return [
        { id: 'u_init', sender: 'user', text: initialTopic.question },
        {
          id: 'g_init',
          sender: 'guide',
          text: initialTopic.answer,
          steps: initialTopic.steps,
          followUps,
        },
      ];
    }
    return [
      {
        id: 'welcome',
        sender: 'guide',
        text: 'Welcome! Feeling overwhelmed? Totally okay — tap "I feel overwhelmed — what is the simplest 60-second way to start?" below, switch to "Playbooks" for step-by-step checklists, or type any question!',
        followUps: HELP_TOPICS.filter((t) =>
          ['overwhelmed-start', 'book-studio', 'manga-studio'].includes(t.id)
        ),
      },
    ];
  });

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const resolveFollowUps = (ids?: string[]): HelpTopic[] => {
    if (!ids || ids.length === 0) return [];
    return ids
      .map((id) => HELP_TOPICS.find((t) => t.id === id))
      .filter((t): t is HelpTopic => Boolean(t));
  };

  const askTopic = (topic: HelpTopic) => {
    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, sender: 'user', text: topic.question },
      {
        id: `g_${Date.now() + 1}`,
        sender: 'guide',
        text: topic.answer,
        steps: topic.steps,
        followUps: resolveFollowUps(topic.followUpIds),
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
          followUps: resolveFollowUps(match.followUpIds),
        }
      : {
          id: `g_${Date.now() + 1}`,
          sender: 'guide',
          text: 'I couldn’t find an exact match for that phrase — try one of the quick guides below, or switch to the "Playbooks" tab for step-by-step checklists!',
          followUps: HELP_TOPICS.filter((t) =>
            ['overwhelmed-start', 'save-sync', 'book-studio', 'manga-studio'].includes(t.id)
          ),
        };

    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, sender: 'user', text: trimmed },
      reply,
    ]);
  };

  const filteredTopics = HELP_TOPICS.filter((t) => t.category === topicCategory);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col border-l border-stone-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-xs">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                ArcKeeper Guide &amp; Coach
              </h2>
              <p className="text-[11px] text-slate-500">
                Step-by-step playbooks, Q&amp;A bot &amp; tab map (100% free)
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 bg-[#FAF9F6] px-3 py-2 sm:px-4">
          <div className="flex gap-1">
            {[
              { id: 'bot' as const, label: 'Ask Bot', icon: MessageCircleQuestion },
              { id: 'playbooks' as const, label: 'Playbooks', icon: Compass },
              { id: 'reference' as const, label: 'Tab Map', icon: BookOpen },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  tab === id
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-stone-200/70'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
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
            Tour
          </button>
        </div>

        {/* TAB 1: Interactive Help Bot */}
        {tab === 'bot' && (
          <>
            <div className="flex-1 space-y-3 overflow-auto p-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-indigo-600 text-white'
                        : 'border border-stone-200 bg-[#FAF9F6] text-slate-800'
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.steps && m.steps.length > 0 && (
                      <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-slate-700">
                        {m.steps.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ol>
                    )}
                    {m.followUps && m.followUps.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-stone-200/70 pt-2">
                        {m.followUps.map((fu) => (
                          <button
                            key={fu.id}
                            type="button"
                            onClick={() => askTopic(fu)}
                            className="rounded-lg border border-indigo-200 bg-white px-2 py-1 text-left text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-600 hover:text-white"
                          >
                            → {fu.question}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Categorized Question Browser */}
              <div className="rounded-2xl border border-stone-200 bg-white p-3">
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Browse Help by Topic
                </div>
                <div className="mb-2.5 flex flex-wrap gap-1">
                  {CATEGORY_TABS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setTopicCategory(c.id)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        topicCategory === c.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-stone-100 text-slate-600 hover:bg-stone-200'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-1.5">
                  {filteredTopics.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => askTopic(topic)}
                      className="rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700"
                    >
                      {topic.question}
                    </button>
                  ))}
                </div>
              </div>
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-stone-200 bg-white p-3.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about books, manga, /save, proofreader, themes..."
                className="flex-1 rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700"
                aria-label="Ask question"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </>
        )}

        {/* TAB 2: Step-by-Step Goal Playbooks */}
        {tab === 'playbooks' && (
          <div className="flex-1 space-y-3 overflow-auto p-4">
            <p className="text-xs leading-relaxed text-slate-600">
              Pick what you want to accomplish right now and follow the checklist step by step:
            </p>
            {GUIDED_PLAYBOOKS.map((pb) => {
              const open = openPlaybookId === pb.id;
              return (
                <div
                  key={pb.id}
                  className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenPlaybookId(open ? '' : pb.id)}
                    className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-[#FAF9F6]"
                  >
                    <div className="min-w-0">
                      <span className="inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                        {pb.badge}
                      </span>
                      <h3 className="mt-1 font-display text-sm font-bold text-slate-900">
                        {pb.title}
                      </h3>
                      <p className="text-[11px] text-slate-500">{pb.subtitle}</p>
                    </div>
                    {open ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                  </button>

                  {open && (
                    <ol className="space-y-2.5 border-t border-stone-100 bg-[#FAF9F6] p-4">
                      {pb.steps.map((s, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-mono text-[10px] font-bold text-white">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="font-bold text-slate-900">{s.title}</div>
                            <p className="mt-0.5 leading-relaxed text-slate-600">{s.detail}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: Workspace Tab Map & Slash Command Cheat Sheet */}
        {tab === 'reference' && (
          <div className="flex-1 space-y-4 overflow-auto p-4 text-xs text-slate-700">
            <section className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
              <h3 className="font-display text-sm font-bold text-indigo-950">
                What Every Workspace Tab Does
              </h3>
              <ul className="mt-2.5 space-y-2">
                {WORKSPACE_TAB_MAP.map((item) => (
                  <li key={item.name} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                    <div>
                      <strong className="text-slate-900">{item.name}:</strong>{' '}
                      <span className="text-slate-600">{item.purpose}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-4">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Most Popular Slash Commands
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
                This Guide &amp; Coach runs 100% offline in your browser (zero AI API costs).
                Visitors start automatically in private <strong>Local Preview Mode</strong> and can
                export full <code className="font-mono">.json</code> backups anytime.
              </p>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
