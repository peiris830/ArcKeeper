import { Check, Copy, Image, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { BGM_PRESETS } from '../../engine/bgmSynth';
import { buildIllustratePrompt } from '../../engine/promptCompiler';
import type { Story, StoryBlueprint } from '../../types/story';

interface OverviewTabProps {
  story: Story;
  onChange: (updater: (prev: Story) => Story) => void;
}

const LANGUAGES = ['English', 'Japanese', 'Korean', 'Chinese', 'Spanish', 'French', 'German'];
const POV_OPTIONS = [
  '2nd Person ("You")',
  '1st Person ("I")',
  '3rd Person Limited (Protagonist)',
  'Light-Novel Ensemble (Multi-POV)',
];
const LENGTH_OPTIONS = [
  'Concise Visual Novel (Fast dialogue & crisp beats)',
  'Balanced Light Novel (3–5 vivid paragraphs + dialogue)',
  'Rich Literary Chapter (Deep immersion & sensory detail)',
];

export function OverviewTab({ story, onChange }: OverviewTabProps) {
  const [extraSceneNote, setExtraSceneNote] = useState('');
  const [copiedIllust, setCopiedIllust] = useState(false);

  const bp = story.blueprint;

  const updateBlueprint = <K extends keyof StoryBlueprint>(key: K, value: StoryBlueprint[K]) => {
    onChange((prev) => ({
      ...prev,
      blueprint: {
        ...prev.blueprint,
        [key]: value,
      },
    }));
  };

  const handleCopyIllustrate = async () => {
    const prompt = buildIllustratePrompt(story, extraSceneNote);
    await navigator.clipboard.writeText(prompt);
    setCopiedIllust(true);
    window.setTimeout(() => setCopiedIllust(false), 2000);
  };

  return (
    <div className="grid gap-5 sm:gap-6 lg:grid-cols-3">
      {/* Main Blueprint Editor (2 cols) */}
      <div className="min-w-0 space-y-6 lg:col-span-2">
        <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-6">
          <h2 className="font-display text-base font-bold text-slate-900">Story Blueprint</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Core identity compiled at the top of every Launch and Resume prompt.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Story Title</span>
              <input
                type="text"
                value={bp.title}
                onChange={(e) => updateBlueprint('title', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm font-medium text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Genre &amp; Subgenres</span>
              <input
                type="text"
                value={bp.genre}
                onChange={(e) => updateBlueprint('genre', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
          </div>

          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Tone &amp; Pacing</span>
              <input
                type="text"
                value={bp.tone}
                onChange={(e) => updateBlueprint('tone', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Visual Style (Light-Novel &amp; Illustration Guide)
              </span>
              <textarea
                rows={2}
                value={bp.visualStyle}
                onChange={(e) => updateBlueprint('visualStyle', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm leading-relaxed text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Core Premise</span>
              <textarea
                rows={3}
                value={bp.premise}
                onChange={(e) => updateBlueprint('premise', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm leading-relaxed text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Power System / World Laws
              </span>
              <textarea
                rows={3}
                value={bp.powerSystem}
                onChange={(e) => updateBlueprint('powerSystem', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm leading-relaxed text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Opening Introduction (Episode 1 Launch Scene)
              </span>
              <textarea
                rows={6}
                value={bp.openingIntro}
                onChange={(e) => updateBlueprint('openingIntro', e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
          </div>
        </section>
      </div>

      {/* Right Rail: AI Director Controls & Art Prompt */}
      <div className="min-w-0 space-y-6">
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <h3 className="font-display text-sm font-bold text-slate-900">
              AI Narrator &amp; Format Controls
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Fine-tune output language, perspective, and pacing for Gemini &amp; Claude.
          </p>

          <div className="mt-4 space-y-3.5">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Output Language</span>
              <select
                value={bp.outputLanguage || 'English'}
                onChange={(e) => updateBlueprint('outputLanguage', e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Narrative POV</span>
              <select
                value={bp.narrativePov || POV_OPTIONS[0]}
                onChange={(e) => updateBlueprint('narrativePov', e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              >
                {POV_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Response Pacing</span>
              <select
                value={bp.responseLength || LENGTH_OPTIONS[1]}
                onChange={(e) => updateBlueprint('responseLength', e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              >
                {LENGTH_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Default BGM Mood</span>
              <select
                value={bp.bgmPreset || 'white-void'}
                onChange={(e) => updateBlueprint('bgmPreset', e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              >
                {BGM_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Custom Author / GM Directives
              </span>
              <textarea
                rows={3}
                value={bp.customSystemRules ?? ''}
                onChange={(e) => updateBlueprint('customSystemRules', e.target.value)}
                placeholder="e.g., Keep dialogue snappy, track secret factions, avoid dark grimdark tones..."
                className="mt-1 w-full rounded-xl border border-stone-200 bg-[#FAF9F6] px-3 py-2 text-xs leading-relaxed text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
            </label>
          </div>
        </section>

        {/* Quick /illustrate Scene Visual Prompt Builder */}
        <section className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/70 via-white to-indigo-50/60 p-5 shadow-2xs">
          <div className="flex items-center gap-2">
            <Image className="h-4 w-4 text-sky-600" />
            <h3 className="font-display text-sm font-bold text-slate-900">
              Quick `/illustrate` Prompt
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Generate a bright light-novel key visual prompt matched to your current scene &amp;
            Visual Style.
          </p>
          <input
            type="text"
            value={extraSceneNote}
            onChange={(e) => setExtraSceneNote(e.target.value)}
            placeholder="Optional focus (e.g., Seraphina drawing her sword)"
            className="mt-3 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-sky-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void handleCopyIllustrate()}
            className={`mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              copiedIllust
                ? 'bg-emerald-600 text-white'
                : 'bg-sky-600 text-white hover:bg-sky-700'
            }`}
          >
            {copiedIllust ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedIllust ? 'Copied /illustrate Prompt!' : 'Copy Scene Visual Prompt'}
          </button>
        </section>
      </div>
    </div>
  );
}
