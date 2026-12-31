import {
  getAffinityTier,
  type BookChapter,
  type BookFormat,
  type EpisodeRecord,
  type PlotDirection,
  type Story,
} from '../types/story';
import { generateEpubBlob, type EpubChapterInput } from './epubBuilder';

export interface BookFormatMeta {
  id: BookFormat;
  label: string;
  tagline: string;
  styleGuide: string;
}

export interface PlotDirectionMeta {
  id: PlotDirection;
  label: string;
  tagline: string;
  directionGuide: string;
}

export const BOOK_FORMATS: BookFormatMeta[] = [
  {
    id: 'light-novel',
    label: 'Light Novel Volume',
    tagline: 'Numbered LN chapters, expressive inner thoughts, illustration cues & epilogue',
    styleGuide:
      'Write in crisp, luminous Japanese light-novel prose: vivid dialogue, witty internal commentary, clean scene breaks (---), dramatic chapter hooks, and 1–2 bracketed [ILLUSTRATION CUE: ...] moments matching the story’s Visual Style.',
  },
  {
    id: 'epic-novel',
    label: 'Epic / Literary Novel',
    tagline: 'Rich third-person limited prose with deep worldbuilding and atmospheric pacing',
    styleGuide:
      'Write in polished, immersive third-person limited fantasy/sci-fi novel prose with layered sensory imagery, grounded character psychology, subtle foreshadowing, and literary chapter arcs.',
  },
  {
    id: 'anime-screenplay',
    label: 'Anime Episode Screenplay',
    tagline: 'Cold Open, OP cue, Act A/B, Eye-Catch, Sakuga beats & Next-Episode Preview',
    styleGuide:
      'Format as a prestige 24-minute anime episode script: [COLD OPEN], [OP THEME CUE], [ACT A], [EYE-CATCH], [ACT B], camera/sakuga action directions, expressive dialogue lines, [ED THEME CUE], and a punchy [NEXT EPISODE PREVIEW].',
  },
  {
    id: 'manga-storyboard',
    label: 'Manga / Webtoon Script',
    tagline: 'Page & panel breakdowns, camera angles, SFX lettering & speech bubbles',
    styleGuide:
      'Format as a page-by-page Manga/Webtoon storyboard script: Page headers, numbered Panels with camera framing (close-up, wide splash, Dutch angle), visual action, SFX lettering (e.g., *SHING!*), and crisp speech/thought bubbles.',
  },
  {
    id: 'cyoa-gamebook',
    label: 'CYOA Interactive Gamebook',
    tagline: 'Numbered branching passages, d20 skill checks & multiple earned endings',
    styleGuide:
      'Format as a classic Choose-Your-Own-Adventure interactive gamebook with numbered Sections ([Section 1], [Section 2]...), meaningful branching choices ("→ Turn to Section 4"), optional 1d20 + stat checks, and multiple distinct outcomes.',
  },
  {
    id: 'visual-novel-script',
    label: 'Visual Novel / Audio Drama',
    tagline: 'Speaker tags, expression/sprite shifts, BGM/SFX cues & route choices',
    styleGuide:
      'Format as an interactive Visual Novel / Audio Drama script with [SCENE], [BGM], [SFX], character expression cues (e.g., SERAPHINA [flustered, gripping hilt]: "..."), narration lines, and marked Route Choice points.',
  },
];

export const PLOT_DIRECTIONS: PlotDirectionMeta[] = [
  {
    id: 'canon-faithful',
    label: 'Canon Faithful',
    tagline: 'Adapt your actual recorded episodes, affinities & choices faithfully',
    directionGuide:
      'Stay strictly faithful to the canonical Episode Archive, protagonist stats/authorities, character affinities, and pinned World Memories. Elevate the prose without contradicting established canon.',
  },
  {
    id: 'dark-twist',
    label: 'High-Stakes / Dark Twist',
    tagline: 'Hidden secrets detonate early; betrayal, heavier costs & intense tension',
    directionGuide:
      'Steer this book adaptation down a high-stakes alternate timeline: surface character hidden secrets early, amplify faction betrayals and Authority causality costs, and force agonizing moral dilemmas while keeping characters true to their core.',
  },
  {
    id: 'romance-spotlight',
    label: 'Romance / Bond Spotlight',
    tagline: 'Elevate chemistry, dual-POV longing & emotional vulnerability with a lead',
    directionGuide:
      'Focus the narrative lens on emotional intimacy, slow-burn chemistry, unspoken inner thoughts, and dual-POV character moments between the protagonist and the spotlight character, weaving plot stakes around their bond.',
  },
  {
    id: 'slice-of-life',
    label: 'Slice-of-Life / Comedy Spin-Off',
    tagline: 'Sunlit festival, quiet café, or academy-day side volume with your cast',
    directionGuide:
      'Re-imagine this volume as a bright, heartwarming anime side-story / OVA volume: humorous misunderstandings, cozy worldbuilding, banter among your cast, and relaxing downtime between major battles.',
  },
  {
    id: 'rival-pov',
    label: 'Rival / Antagonist POV',
    tagline: 'Retell the story strictly through a rival, ally, or enemy faction’s eyes',
    directionGuide:
      'Tell the entire chapter/book strictly from the perspective of a focal NPC, rival, or antagonist—highlighting how terrifying, enigmatic, or inspiring the protagonist appears from the outside.',
  },
  {
    id: 'custom-divergence',
    label: 'Custom "What-If" Divergence',
    tagline: 'Write your own branching plot premise or alternate ending direction',
    directionGuide:
      'Diverge boldly from canon according to the author’s Custom Plot Direction below, organically rippling those changes through every character’s reaction, faction stance, and ending.',
  },
];

export interface CompileBookPromptOptions {
  format: BookFormat;
  plotDirection: PlotDirection;
  chapterNumber: number;
  chapterGoal?: string;
  spotlightCharacter?: string;
  customDivergence?: string;
  targetWordCount?: number;
  includeExistingChaptersContext?: boolean;
}

export function compileBookAdaptationPrompt(
  story: Story,
  episodes: EpisodeRecord[],
  options: CompileBookPromptOptions
): string {
  const formatMeta = BOOK_FORMATS.find((f) => f.id === options.format) ?? BOOK_FORMATS[0];
  const plotMeta =
    PLOT_DIRECTIONS.find((p) => p.id === options.plotDirection) ?? PLOT_DIRECTIONS[0];
  const existingChapters = [...(story.bookChapters ?? [])].sort(
    (a, b) => a.chapterNumber - b.chapterNumber
  );

  const castSummary =
    story.characters.length > 0
      ? story.characters
          .map(
            (c) =>
              `- **${c.name}** (${c.role}, ${c.faction || 'Unaffiliated'}) — Affinity ${
                c.affinity > 0 ? `+${c.affinity}` : c.affinity
              } (${getAffinityTier(c.affinity).label})${c.archetype ? ` · ${c.archetype}` : ''}${
                c.speechStyle ? ` · Voice: ${c.speechStyle}` : ''
              }${c.secret ? ` · Hidden Secret: ${c.secret}` : ''}`
          )
          .join('\n')
      : '- Cast to be expanded organically.';

  const episodesSummary =
    episodes.length > 0
      ? [...episodes]
          .sort((a, b) => a.episodeNumber - b.episodeNumber)
          .map(
            (e) =>
              `- **Ep. ${e.episodeNumber}: ${e.title}** — ${e.summary}${
                e.cliffhanger ? ` *(Cliffhanger: ${e.cliffhanger})*` : ''
              }`
          )
          .join('\n')
      : `- Opening Intro: ${story.blueprint.openingIntro}`;

  const prevChaptersBlock =
    options.includeExistingChaptersContext && existingChapters.length > 0
      ? [
          '',
          `## PREVIOUSLY DRAFTED BOOK CHAPTERS (${existingChapters.length})`,
          ...existingChapters.slice(-4).map(
            (ch) =>
              `- **Chapter ${ch.chapterNumber}: ${ch.title}** (${ch.format} / ${ch.plotDirection}) — ${ch.content.slice(0, 260).replace(/\s+/g, ' ')}…`
          ),
        ].join('\n')
      : '';

  const lines = [
    `# ARCKEEPER BOOK & ADAPTATION STUDIO — CHAPTER ${options.chapterNumber}`,
    '',
    `> **Assignment:** Write **Chapter ${options.chapterNumber}** of a book adaptation based on **${story.blueprint.title}**.`,
    `> - **Book Format:** ${formatMeta.label}`,
    `> - **Plot Direction:** ${plotMeta.label}`,
    ...(options.spotlightCharacter?.trim()
      ? [`> - **Spotlight / POV Character:** ${options.spotlightCharacter.trim()}`]
      : []),
    ...(options.customDivergence?.trim()
      ? [`> - **Custom "What-If" Divergence:** ${options.customDivergence.trim()}`]
      : []),
    ...(options.chapterGoal?.trim()
      ? [`> - **Chapter Focus / Beats to Hit:** ${options.chapterGoal.trim()}`]
      : []),
    `> - **Target Length:** ~${options.targetWordCount ?? 1800} words`,
    `> - **Output Language:** ${story.blueprint.outputLanguage || 'English'}`,
    '',
    `## 1. FORMAT & STYLE RULES (${formatMeta.label.toUpperCase()})`,
    formatMeta.styleGuide,
    '',
    `## 2. PLOT DIRECTION (${plotMeta.label.toUpperCase()})`,
    plotMeta.directionGuide,
    '',
    `## 3. SOURCE STORY BIBLE`,
    `- **Title:** ${story.blueprint.title} (${story.blueprint.genre})`,
    `- **Tone:** ${story.blueprint.tone}`,
    `- **Visual Style:** ${story.blueprint.visualStyle}`,
    `- **Premise:** ${story.blueprint.premise}`,
    `- **Power System:** ${story.blueprint.powerSystem}`,
    `- **Protagonist:** ${story.protagonist.name} — *${story.protagonist.title}* (Lv. ${story.protagonist.level})`,
    `- **Signature Authorities / Skills:** ${
      story.protagonist.abilities.map((a) => `${a.name} [${a.tier}]`).join(', ') || 'None yet'
    }`,
    '',
    `### Key Cast`,
    castSummary,
    '',
    `### World Memories & Consequences`,
    (story.worldMemories ?? []).length > 0
      ? (story.worldMemories ?? [])
          .map((m) => `- **${m.title}:** ${m.choice} → ${m.consequence}`)
          .join('\n')
      : '- None recorded yet.',
    '',
    `### Canonical Episode Arc`,
    episodesSummary,
    prevChaptersBlock,
    '',
    `---`,
    `**OUTPUT INSTRUCTION:** Begin directly with a compelling **Chapter ${options.chapterNumber} Title** and deliver the complete, publication-ready chapter in **${formatMeta.label}** format following the **${plotMeta.label}** direction. *(If connected to ArcKeeper MCP, call \`save_book_chapter\` with \`storyId: "${story.id}"\` after drafting!)*`,
  ];

  return lines.filter((l) => l !== undefined).join('\n');
}

export interface ExportBookOptions {
  source: 'chapters' | 'episodes' | 'both';
  authorName?: string;
  includeCastAppendix: boolean;
  includeCodexAppendix: boolean;
}

function buildBookChaptersForExport(
  story: Story,
  episodes: EpisodeRecord[],
  options: ExportBookOptions
): EpubChapterInput[] {
  const result: EpubChapterInput[] = [];
  const bookChapters = [...(story.bookChapters ?? [])].sort(
    (a, b) => a.chapterNumber - b.chapterNumber
  );
  const sortedEps = [...episodes].sort((a, b) => a.episodeNumber - b.episodeNumber);

  const useChapters =
    (options.source === 'chapters' || options.source === 'both') && bookChapters.length > 0;
  const useEpisodes =
    options.source === 'episodes' ||
    options.source === 'both' ||
    (options.source === 'chapters' && bookChapters.length === 0);

  if (useChapters) {
    for (const ch of bookChapters) {
      const fLabel = BOOK_FORMATS.find((f) => f.id === ch.format)?.label ?? ch.format;
      const pLabel = PLOT_DIRECTIONS.find((p) => p.id === ch.plotDirection)?.label ?? ch.plotDirection;
      result.push({
        id: ch.id,
        title: `Chapter ${ch.chapterNumber}: ${ch.title}`,
        subtitle: `${fLabel} · ${pLabel}${ch.divergenceNote ? ` — ${ch.divergenceNote}` : ''}`,
        bodyText: ch.content,
      });
    }
  }

  if (useEpisodes) {
    if (sortedEps.length === 0) {
      result.push({
        id: 'prologue',
        title: 'Prologue: Opening Scene',
        subtitle: story.location,
        bodyText: story.blueprint.openingIntro,
      });
    } else {
      for (const ep of sortedEps) {
        const sections = [ep.summary];
        if (ep.keyChoices.length > 0) {
          sections.push(`### Key Choices\n${ep.keyChoices.map((c) => `- ${c}`).join('\n')}`);
        }
        if (ep.savedExcerpts.length > 0) {
          sections.push(`### Featured Scenes\n${ep.savedExcerpts.join('\n\n---\n\n')}`);
        }
        if (ep.cliffhanger) {
          sections.push(`---\n*Cliffhanger:* ${ep.cliffhanger}`);
        }
        result.push({
          id: ep.id,
          title: `Episode ${ep.episodeNumber}: ${ep.title}`,
          subtitle: 'Chronicle Recap',
          bodyText: sections.join('\n\n'),
        });
      }
    }
  }

  if (options.includeCastAppendix && (story.characters.length > 0 || story.factions.length > 0)) {
    const lines: string[] = [
      `## Protagonist: ${story.protagonist.name} — ${story.protagonist.title} (Lv. ${story.protagonist.level})`,
    ];
    if (story.protagonist.appearance) lines.push(story.protagonist.appearance);
    if (story.protagonist.abilities.length > 0) {
      lines.push(
        `### Bound Authorities & Skills\n${story.protagonist.abilities
          .map((a) => `**${a.name}** [${a.tier}]: ${a.description}`)
          .join('\n\n')}`
      );
    }
    if (story.characters.length > 0) {
      lines.push(
        `## Characters\n${story.characters
          .map(
            (c) =>
              `**${c.name}** — ${c.role} (${c.faction || 'Unaffiliated'}) | Affinity: ${c.affinity} (${
                getAffinityTier(c.affinity).label
              })\n${c.notes}`
          )
          .join('\n\n')}`
      );
    }
    if (story.factions.length > 0) {
      lines.push(
        `## Factions\n${story.factions
          .map((f) => `**${f.name}** (${f.stance}, Rep ${f.reputation})\n${f.notes}`)
          .join('\n\n')}`
      );
    }
    result.push({
      id: 'appendix_cast',
      title: 'Appendix I: Dramatis Personae',
      subtitle: 'Protagonist, Characters & Factions',
      bodyText: lines.join('\n\n'),
    });
  }

  if (options.includeCodexAppendix && story.codex.length > 0) {
    const codexText = story.codex
      .map((c) => `### [${c.category}] ${c.title}\n${c.summary}`)
      .join('\n\n');
    result.push({
      id: 'appendix_codex',
      title: 'Appendix II: World Codex & Lore',
      subtitle: `${story.codex.length} Unlocked Entries`,
      bodyText: codexText,
    });
  }

  return result;
}

function safeFileSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'arckeeper-book'
  );
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportBookAsEpub(
  story: Story,
  episodes: EpisodeRecord[],
  options: ExportBookOptions
): void {
  const chapters = buildBookChaptersForExport(story, episodes, options);
  const blob = generateEpubBlob({
    identifier: `urn:arckeeper:${story.id}`,
    title: story.blueprint.title,
    subtitle: story.blueprint.genre,
    author: options.authorName?.trim() || `${story.protagonist.name} / ArcKeeper Studio`,
    language: 'en',
    description: story.blueprint.premise,
    chapters,
  });
  triggerDownload(blob, `${safeFileSlug(story.blueprint.title)}.epub`);
}

export function exportBookAsMarkdown(
  story: Story,
  episodes: EpisodeRecord[],
  options: ExportBookOptions
): void {
  const chapters = buildBookChaptersForExport(story, episodes, options);
  const md = [
    `# ${story.blueprint.title}`,
    `*${story.blueprint.genre}*`,
    '',
    `> ${story.blueprint.premise}`,
    '',
    '---',
    '',
    ...chapters.flatMap((c) => [
      `## ${c.title}`,
      ...(c.subtitle ? [`*${c.subtitle}*`, ''] : ['']),
      c.bodyText,
      '',
      '---',
      '',
    ]),
  ].join('\n');

  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${safeFileSlug(story.blueprint.title)}.md`);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function bodyToHtml(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((block) => {
      if (block.startsWith('### ')) return `<h3>${escapeHtml(block.slice(4))}</h3>`;
      if (block.startsWith('## ')) return `<h2>${escapeHtml(block.slice(3))}</h2>`;
      if (block === '---' || block === '***') return '<hr />';
      const formatted = escapeHtml(block)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br />');
      return `<p>${formatted}</p>`;
    })
    .join('\n');
}

function buildStandaloneBookHtml(
  story: Story,
  episodes: EpisodeRecord[],
  options: ExportBookOptions,
  autoPrint: boolean
): string {
  const chapters = buildBookChaptersForExport(story, episodes, options);
  const tocLinks = chapters
    .map((c, idx) => `<li><a href="#ch-${idx + 1}">${escapeHtml(c.title)}</a></li>`)
    .join('\n');

  const chapterHtml = chapters
    .map(
      (c, idx) => `
      <section class="chapter" id="ch-${idx + 1}">
        <h2>${escapeHtml(c.title)}</h2>
        ${c.subtitle ? `<p class="ch-sub">${escapeHtml(c.subtitle)}</p>` : ''}
        <div class="prose">${bodyToHtml(c.bodyText)}</div>
      </section>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(story.blueprint.title)} — ArcKeeper Book</title>
  <style>
    :root { --bg: #faf9f6; --card: #ffffff; --ink: #1e293b; --muted: #64748b; --accent: #4f46e5; --border: #e7e5e4; }
    body.sepia { --bg: #f5efe2; --card: #fffdf8; --border: #e6dac4; }
    body.dark { --bg: #0f172a; --card: #1e293b; --ink: #e2e8f0; --muted: #94a3b8; --accent: #818cf8; --border: #334155; }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--ink); font-family: Georgia, "Times New Roman", serif; line-height: 1.8; }
    .toolbar { position: sticky; top: 0; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 20px; background: var(--card); border-bottom: 1px solid var(--border); font-family: system-ui, sans-serif; font-size: 12px; z-index: 10; }
    .toolbar button { border: 1px solid var(--border); background: var(--bg); color: var(--ink); border-radius: 8px; padding: 5px 10px; cursor: pointer; font-weight: 600; }
    .book { max-width: 740px; margin: 36px auto 80px; background: var(--card); border: 1px solid var(--border); border-radius: 18px; padding: 52px 56px; box-shadow: 0 12px 36px rgba(15,23,42,0.06); }
    .cover { text-align: center; padding: 36px 0 42px; border-bottom: 1px solid var(--border); }
    .cover h1 { font-family: system-ui, sans-serif; font-size: 34px; margin: 0 0 8px; line-height: 1.2; }
    .cover .genre { color: var(--accent); font-family: system-ui, sans-serif; font-weight: 700; font-size: 13px; letter-spacing: 0.04em; text-transform: uppercase; }
    .cover .premise { color: var(--muted); font-style: italic; max-width: 560px; margin: 16px auto 0; font-size: 15px; }
    .toc { padding: 28px 0; border-bottom: 1px solid var(--border); font-family: system-ui, sans-serif; }
    .toc h3 { margin: 0 0 12px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
    .toc ol { margin: 0; padding-left: 20px; }
    .toc a { color: var(--accent); text-decoration: none; font-size: 14px; }
    .chapter { padding-top: 38px; page-break-before: always; }
    .chapter h2 { font-family: system-ui, sans-serif; font-size: 24px; margin: 0 0 4px; }
    .ch-sub { margin: 0 0 22px; color: var(--muted); font-family: system-ui, sans-serif; font-size: 12px; }
    .prose p { margin: 0 0 1.05em; font-size: 16.5px; }
    .prose hr { border: 0; border-top: 1px solid var(--border); width: 35%; margin: 28px auto; }
    @media (max-width: 640px) { .book { margin: 12px; padding: 28px 22px; } }
    @media print {
      .toolbar { display: none !important; }
      body { background: #fff !important; }
      .book { border: 0; box-shadow: none; margin: 0; padding: 0; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <strong>${escapeHtml(story.blueprint.title)}</strong>
    <div>
      <button onclick="document.body.className=''">Light</button>
      <button onclick="document.body.className='sepia'">Parchment</button>
      <button onclick="document.body.className='dark'">Dark</button>
      <button onclick="window.print()">Print / Save PDF</button>
    </div>
  </div>
  <main class="book">
    <header class="cover">
      <div class="genre">${escapeHtml(story.blueprint.genre)}</div>
      <h1>${escapeHtml(story.blueprint.title)}</h1>
      <p class="premise">${escapeHtml(story.blueprint.premise)}</p>
    </header>
    <nav class="toc">
      <h3>Table of Contents</h3>
      <ol>${tocLinks}</ol>
    </nav>
    ${chapterHtml}
  </main>
  ${autoPrint ? '<script>window.addEventListener("load", () => setTimeout(() => window.print(), 250));</script>' : ''}
</body>
</html>`;
}

export function exportBookAsHtml(
  story: Story,
  episodes: EpisodeRecord[],
  options: ExportBookOptions
): void {
  const html = buildStandaloneBookHtml(story, episodes, options, false);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, `${safeFileSlug(story.blueprint.title)}-book.html`);
}

export function openPrintableBookPdf(
  story: Story,
  episodes: EpisodeRecord[],
  options: ExportBookOptions
): void {
  const html = buildStandaloneBookHtml(story, episodes, options, true);
  const win = window.open('', '_blank');
  if (!win) {
    // Fallback to downloading HTML if popup blocked
    exportBookAsHtml(story, episodes, options);
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}

export function formatBookChapterBadge(ch: BookChapter): string {
  const f = BOOK_FORMATS.find((x) => x.id === ch.format)?.label ?? ch.format;
  const p = PLOT_DIRECTIONS.find((x) => x.id === ch.plotDirection)?.label ?? ch.plotDirection;
  return `${f} · ${p}`;
}
