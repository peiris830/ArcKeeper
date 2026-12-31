import { dataUrlToBinary, resolveMediaDataUrl } from '../storage/mediaVault';
import {
  createId,
  getAffinityTier,
  type BookChapter,
  type BookFormat,
  type EpisodeRecord,
  type PlotDirection,
  type Story,
} from '../types/story';
import { generateEpubBlob, type EpubChapterInput, type EpubImageInput } from './epubBuilder';

export type BookGenerationScope = 'single-chapter' | 'whole-book' | 'multi-volume';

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
    id: 'web-novel',
    label: 'Serialized Web Novel',
    tagline: 'Addictive scroll-friendly pacing, crisp short paragraphs, system boxes & hooks',
    styleGuide:
      'Write in top-tier serialized Web Novel style (Royal Road / Syosetsu editorial quality): open immediately with a strong scene hook, use crisp 1–4 sentence paragraphs optimized for mobile/web reading, render clean bracketed [STATUS / SYSTEM] boxes when powers trigger, keep dialogue razor-sharp, and end every chapter on a compelling cliffhanger or reveal.',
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
  volumeNumber?: number;
  chapterGoal?: string;
  spotlightCharacter?: string;
  customDivergence?: string;
  targetWordCount?: number;
  includeExistingChaptersContext?: boolean;
  existingChaptersOverride?: BookChapter[];
  editorialQualityPass?: boolean;
}

export interface SeriesPromptPart {
  partIndex: number;
  totalParts: number;
  volumeNumber: number;
  volumeLabel: string;
  chapterRangeLabel: string;
  estOutputWords: number;
  prompt: string;
}

export interface CompileSeriesQueueOptions {
  scope: BookGenerationScope;
  format: BookFormat;
  plotDirection: PlotDirection;
  // Single chapter
  chapterNumber?: number;
  // Whole book & multi-volume
  totalVolumes: number;
  chaptersPerVolume: number;
  wordsPerChapter: number;
  maxWordsPerPrompt?: number; // Auto-splits into sequential prompts when exceeded!
  includeBranchingPaths: boolean;
  branchingPaths: string[];
  spotlightCharacter?: string;
  customDivergence?: string;
  chapterGoal?: string;
  continuityBridge?: string; // User pastes previous Volume/Part handoff summary here
  existingChaptersOverride?: BookChapter[];
  editorialQualityPass?: boolean;
}

function buildStoryBibleBlock(story: Story, episodes: EpisodeRecord[]): string {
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

  return [
    `## SOURCE STORY BIBLE`,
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
  ].join('\n');
}

const EDITORIAL_QUALITY_DIRECTIVE = `## PRO PROOFREADING & IMAGINATIVE CRAFT STANDARD (ALWAYS ACTIVE — ALL FORMATS)
Apply senior-editor proofreading AND imaginative creative elevation across every single page, scene, panel, or passage:
1. **Pro Proofreading & Copyediting:** Guarantee zero typos, strict tense consistency, flawless dialogue punctuation, crisp formatting for the chosen format, and zero accidental repeated or filler crutch words ("suddenly", "very", "just", "started to", "began to").
2. **Imaginative Storytelling & Originality:** Elevate every scene with inventive sensory detail, striking visual metaphors, clever tactical/conceptual uses of powers, surprising character chemistry, and fresh twists that richly pay off foreshadowing rather than falling back on generic clichés.
3. **Character Voice & Canon Fidelity:** Ensure every character speaks in their distinct voice/archetype and honors their exact affinity, secrets, and personal memories from the Story Bible.
4. **Rhythm & Readability:** Vary sentence and beat lengths for natural musicality; avoid bloated walls of text and keep transitions razor-sharp (` + '`---`' + `).`;

export function compileBookAdaptationPrompt(
  story: Story,
  episodes: EpisodeRecord[],
  options: CompileBookPromptOptions
): string {
  const formatMeta = BOOK_FORMATS.find((f) => f.id === options.format) ?? BOOK_FORMATS[0];
  const plotMeta =
    PLOT_DIRECTIONS.find((p) => p.id === options.plotDirection) ?? PLOT_DIRECTIONS[0];
  const existingChapters = [...(options.existingChaptersOverride ?? story.bookChapters ?? [])].sort(
    (a, b) => (a.volumeNumber ?? 1) - (b.volumeNumber ?? 1) || a.chapterNumber - b.chapterNumber
  );

  const prevChaptersBlock =
    options.includeExistingChaptersContext && existingChapters.length > 0
      ? [
          '',
          `## PREVIOUSLY DRAFTED BOOK CHAPTERS (${existingChapters.length})`,
          ...existingChapters.slice(-4).map(
            (ch) =>
              `- **${ch.volumeNumber ? `Vol. ${ch.volumeNumber} · ` : ''}Chapter ${ch.chapterNumber}: ${ch.title}** (${ch.format} / ${ch.plotDirection}) — ${ch.content
                .slice(0, 260)
                .replace(/\s+/g, ' ')}…`
          ),
        ].join('\n')
      : '';

  const lines = [
    `# ARCKEEPER BOOK & ADAPTATION STUDIO — ${
      options.volumeNumber ? `VOLUME ${options.volumeNumber} · ` : ''
    }CHAPTER ${options.chapterNumber}`,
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
    ...(options.editorialQualityPass !== false ? ['', EDITORIAL_QUALITY_DIRECTIVE] : []),
    '',
    buildStoryBibleBlock(story, episodes),
    prevChaptersBlock,
    '',
    `---`,
    `**OUTPUT INSTRUCTION:** Begin directly with \`## Chapter ${options.chapterNumber}: <Compelling Title>\` and deliver the complete, publication-ready chapter in **${formatMeta.label}** format following the **${plotMeta.label}** direction. *(If connected to ArcKeeper MCP, call \`save_book_chapter\` with \`storyId: "${story.id}"\` after drafting!)*`,
  ];

  return lines.filter((l) => l !== undefined).join('\n');
}

function getVolumeArcRole(vol: number, total: number): string {
  if (total === 1) {
    return 'Complete Standalone Book Arc (Opening Hook → Rising Trials → Midpoint Turn → Climax → Earned Resolution & Epilogue)';
  }
  if (vol === 1) {
    return 'Volume 1: Awakening, World Immersion, Cast Chemistry, First Major Confrontation & Series Hook';
  }
  if (vol === total) {
    return `Final Volume (Volume ${vol} of ${total}): Convergence of All Mysteries, Final Climax, Character Payoffs & Complete Series Finale`;
  }
  if (vol === 2 && total >= 3) {
    return `Volume ${vol} of ${total}: Escalation, Hidden Secrets Surfaced, Faction Intrigues & Major Turning Point`;
  }
  return `Volume ${vol} of ${total}: Deepening Consequences, All-Is-Lost Ordeal & Setup for the Final Convergence`;
}

/**
 * Generates an ordered Prompt Queue for:
 * - Single Chapter (1 prompt)
 * - Whole Finished Book (auto-chunked into safe Part 1 / Part 2 / ... prompts if total words exceed chat output limit!)
 * - Multi-Volume Series (clean Volume-by-Volume and Part-by-Part prompts with Continuity Handoff blocks + optional Branching Paths/Endings!)
 */
export function compileBookPromptQueue(
  story: Story,
  episodes: EpisodeRecord[],
  options: CompileSeriesQueueOptions
): SeriesPromptPart[] {
  if (options.scope === 'single-chapter') {
    const chNum = Math.max(1, options.chapterNumber ?? 1);
    const prompt = compileBookAdaptationPrompt(story, episodes, {
      format: options.format,
      plotDirection: options.plotDirection,
      chapterNumber: chNum,
      spotlightCharacter: options.spotlightCharacter,
      customDivergence: options.customDivergence,
      chapterGoal: options.chapterGoal,
      targetWordCount: options.wordsPerChapter,
      includeExistingChaptersContext: true,
      existingChaptersOverride: options.existingChaptersOverride,
      editorialQualityPass: options.editorialQualityPass,
    });
    return [
      {
        partIndex: 1,
        totalParts: 1,
        volumeNumber: 1,
        volumeLabel: `Chapter ${chNum}`,
        chapterRangeLabel: `Chapter ${chNum}`,
        estOutputWords: options.wordsPerChapter,
        prompt,
      },
    ];
  }

  const formatMeta = BOOK_FORMATS.find((f) => f.id === options.format) ?? BOOK_FORMATS[0];
  const plotMeta =
    PLOT_DIRECTIONS.find((p) => p.id === options.plotDirection) ?? PLOT_DIRECTIONS[0];

  const totalVolumes = options.scope === 'whole-book' ? 1 : Math.max(2, Math.min(12, options.totalVolumes));
  const chaptersPerVolume = Math.max(1, Math.min(60, options.chaptersPerVolume));
  const wordsPerChapter = Math.max(600, options.wordsPerChapter);
  // Safe single-reply output budget so Gemini / Claude never truncate mid-chapter
  const safeMaxWordsPerReply = options.maxWordsPerPrompt ?? 3800;
  const chaptersPerChunk = Math.max(1, Math.floor(safeMaxWordsPerReply / wordsPerChapter));

  const storyBible = buildStoryBibleBlock(story, episodes);
  const activePaths = options.includeBranchingPaths
    ? options.branchingPaths.map((p) => p.trim()).filter(Boolean)
    : [];

  interface ChunkPlan {
    volumeNumber: number;
    startChapter: number;
    endChapter: number;
    isFirstInVolume: boolean;
    isLastInVolume: boolean;
    isFinalOverall: boolean;
  }

  const plans: ChunkPlan[] = [];
  for (let vol = 1; vol <= totalVolumes; vol++) {
    for (let start = 1; start <= chaptersPerVolume; start += chaptersPerChunk) {
      const end = Math.min(chaptersPerVolume, start + chaptersPerChunk - 1);
      plans.push({
        volumeNumber: vol,
        startChapter: start,
        endChapter: end,
        isFirstInVolume: start === 1,
        isLastInVolume: end === chaptersPerVolume,
        isFinalOverall: vol === totalVolumes && end === chaptersPerVolume,
      });
    }
  }

  const totalParts = plans.length;

  return plans.map((plan, idx) => {
    const partIndex = idx + 1;
    const volRole = getVolumeArcRole(plan.volumeNumber, totalVolumes);
    const chapterRangeLabel =
      plan.startChapter === plan.endChapter
        ? `Chapter ${plan.startChapter}`
        : `Chapters ${plan.startChapter}–${plan.endChapter}`;
    const volumeLabel =
      totalVolumes === 1
        ? totalParts === 1
          ? 'Complete Finished Book'
          : `Complete Book · Part ${partIndex}/${totalParts}`
        : `Volume ${plan.volumeNumber}${
            chaptersPerChunk < chaptersPerVolume ? ` · ${chapterRangeLabel}` : ''
          }`;

    const estOutputWords = (plan.endChapter - plan.startChapter + 1) * wordsPerChapter;

    const pathsBlock =
      activePaths.length > 0
        ? [
            '',
            `## BRANCHING PATHS & ALTERNATE ENDINGS`,
            plan.isFinalOverall
              ? `This is the **FINALE** prompt! After completing the main climax, write dedicated, distinct **Alternate Path / Ending Sections** using \`## Path A: ...\`, \`## Path B: ...\` headers for EVERY route below:`
              : `Foreshadow the divergence points for these planned story routes (the full alternate endings will pay off in the Finale prompt):`,
            ...activePaths.map((p, i) => `${i + 1}. **Path ${String.fromCharCode(65 + i)}:** ${p}`),
          ].join('\n')
        : '';

    const bridgeBlock =
      partIndex > 1
        ? [
            '',
            `## CONTINUITY BRIDGE FROM PREVIOUS PART / VOLUME`,
            options.continuityBridge?.trim()
              ? options.continuityBridge.trim()
              : `*(Paste the [CONTINUITY HANDOFF] summary printed at the end of Part ${partIndex - 1} here if starting in a fresh chat; if continuing in the same chat thread, pick up seamlessly right after the last line!)*`,
          ].join('\n')
        : '';

    const handoffInstruction = !plan.isFinalOverall
      ? `\n\n**MANDATORY HANDOFF FOOTER (FOR MULTI-PART / MULTI-VOLUME CONTINUITY):** At the very end of your reply, append a concise 1-paragraph \`[CONTINUITY HANDOFF — END OF PART ${partIndex}/${totalParts}]\` summarizing exact character locations, affinity changes, revealed secrets, and the immediate hook so the next prompt can continue seamlessly even in a brand-new chat!`
      : `\n\n**FINALE INSTRUCTION:** Bring the entire story to a resonant, completely finished conclusion${
          activePaths.length > 0
            ? ' — including EVERY requested Alternate Path / Ending cleanly separated with `## Path ...` headers!'
            : ' with an earned Epilogue!'
        }`;

    const prompt = [
      `# ARCKEEPER ${
        totalVolumes > 1
          ? `MULTI-VOLUME SERIES (${totalVolumes} VOLUMES)`
          : 'COMPLETE FINISHED BOOK'
      } — PROMPT ${partIndex} OF ${totalParts}`,
      '',
      `> **Current Deliverable:** **${volumeLabel}** (${chapterRangeLabel} of ${chaptersPerVolume} in Volume ${plan.volumeNumber})`,
      `> - **Volume Arc Role:** ${volRole}`,
      `> - **Book Format:** ${formatMeta.label}`,
      `> - **Plot Direction:** ${plotMeta.label}`,
      `> - **Target Length for This Reply:** ~${estOutputWords.toLocaleString()} words (~${wordsPerChapter.toLocaleString()} words per chapter — do NOT rush or summarize chapters!)`,
      `> - **Output Language:** ${story.blueprint.outputLanguage || 'English'}`,
      ...(options.spotlightCharacter?.trim()
        ? [`> - **Spotlight / POV Character:** ${options.spotlightCharacter.trim()}`]
        : []),
      ...(options.customDivergence?.trim()
        ? [`> - **Custom "What-If" Divergence:** ${options.customDivergence.trim()}`]
        : []),
      ...(options.chapterGoal?.trim()
        ? [`> - **Series / Volume Direction Notes:** ${options.chapterGoal.trim()}`]
        : []),
      '',
      `## FORMAT & STYLE RULES (${formatMeta.label.toUpperCase()})`,
      formatMeta.styleGuide,
      '',
      `## PLOT DIRECTION (${plotMeta.label.toUpperCase()})`,
      plotMeta.directionGuide,
      ...(options.editorialQualityPass !== false ? ['', EDITORIAL_QUALITY_DIRECTIVE] : []),
      pathsBlock,
      '',
      storyBible,
      bridgeBlock,
      '',
      `---`,
      `**FORMATTING FOR 1-CLICK ARCKEEPER IMPORT:** Start every chapter with a clear Markdown heading \`## Chapter N: Chapter Title\` (and \`## Path A: ...\` for alternate endings) so ArcKeeper’s Bulk Chapter Importer splits and formats every chapter automatically into EPUB/PDF! *(If connected to ArcKeeper MCP, call \`save_book_chapter\` for each completed chapter with \`storyId: "${story.id}"\` and \`volumeNumber: ${plan.volumeNumber}\`.)*${handoffInstruction}`,
    ]
      .filter((line) => line !== undefined)
      .join('\n');

    return {
      partIndex,
      totalParts,
      volumeNumber: plan.volumeNumber,
      volumeLabel,
      chapterRangeLabel,
      estOutputWords,
      prompt,
    };
  });
}

/**
 * Smart multi-chapter parser: splits a pasted AI reply containing multiple chapters
 * (e.g. `## Chapter 1: ...`, `## Chapter 2: ...`, `## Path B: ...`, `## Epilogue: ...`)
 * into individual BookChapter records in 1 click!
 */
export function parseBulkChaptersFromText(
  rawText: string,
  defaults: {
    volumeNumber: number;
    volumeTitle?: string;
    startingChapterNumber: number;
    format: BookFormat;
    plotDirection: PlotDirection;
    divergenceNote?: string;
  }
): BookChapter[] {
  const cleaned = rawText
    .replace(/\r\n/g, '\n')
    // Strip trailing [CONTINUITY HANDOFF...] block if user copied the whole message
    .replace(/\n*\[CONTINUITY HANDOFF[\s\S]*$/i, '')
    .trim();

  if (!cleaned) return [];

  const now = new Date().toISOString();

  // Match Markdown headings like `## Chapter 1: Title`, `# Chapter 2 - Title`, `## Prologue`, `## Epilogue`, `## Path A: ...`, `## Route B: ...`, `## Ending 2: ...`
  const headingRegex =
    /^#{1,3}\s+(?:(?:Volume\s+\d+\s*[-:·]\s*)?(?:Chapter\s+(\d+)|Prologue|Epilogue|Interlude|Path\s+[A-Z0-9]+|Route\s+[A-Z0-9]+|Ending\s+[A-Z0-9]+|Alternate\s+Ending[^\n]*))\s*[:\-—–]?\s*(.*)$/gim;

  const matches: {
    index: number;
    fullMatch: string;
    explicitNum?: number;
    rawHeading: string;
    routeLabel?: string;
  }[] = [];

  let m: RegExpExecArray | null;
  while ((m = headingRegex.exec(cleaned)) !== null) {
    const rawLine = m[0].replace(/^#{1,3}\s+/, '').trim();
    const explicitNum = m[1] ? Number(m[1]) : undefined;
    const isRoute = /^(Path|Route|Ending|Alternate\s+Ending)/i.test(rawLine);
    matches.push({
      index: m.index,
      fullMatch: m[0],
      explicitNum,
      rawHeading: rawLine,
      routeLabel: isRoute ? rawLine.split(/[:\-—–]/)[0].trim() : undefined,
    });
  }

  // Fallback: single chapter if no multiple headings found
  if (matches.length <= 1) {
    const first = matches[0];
    const body = first
      ? cleaned.slice(first.index + first.fullMatch.length).trim()
      : cleaned;
    const title = first
      ? first.rawHeading.replace(/^Chapter\s+\d+\s*[:\-—–]?\s*/i, '').trim() || first.rawHeading
      : `Chapter ${defaults.startingChapterNumber}`;
    return [
      {
        id: createId('ch'),
        volumeNumber: defaults.volumeNumber,
        volumeTitle: defaults.volumeTitle,
        chapterNumber: first?.explicitNum ?? defaults.startingChapterNumber,
        title,
        format: defaults.format,
        plotDirection: defaults.plotDirection,
        routeLabel: first?.routeLabel,
        divergenceNote: defaults.divergenceNote,
        content: body || cleaned,
        createdAt: now,
        updatedAt: now,
      },
    ];
  }

  let nextNum = defaults.startingChapterNumber;
  const chapters: BookChapter[] = [];

  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const next = matches[i + 1];
    const bodyStart = cur.index + cur.fullMatch.length;
    const bodyEnd = next ? next.index : cleaned.length;
    const body = cleaned.slice(bodyStart, bodyEnd).trim();
    if (!body) continue;

    const chNum = cur.explicitNum ?? nextNum;
    nextNum = Math.max(nextNum + 1, chNum + 1);

    const cleanTitle =
      cur.rawHeading.replace(/^Chapter\s+\d+\s*[:\-—–]?\s*/i, '').trim() || cur.rawHeading;

    chapters.push({
      id: createId('ch'),
      volumeNumber: defaults.volumeNumber,
      volumeTitle: defaults.volumeTitle,
      chapterNumber: chNum,
      title: cleanTitle,
      format: defaults.format,
      plotDirection: defaults.plotDirection,
      routeLabel: cur.routeLabel,
      divergenceNote: defaults.divergenceNote,
      content: body,
      createdAt: now,
      updatedAt: now,
    });
  }

  return chapters;
}

export interface ExportBookOptions {
  source: 'chapters' | 'episodes' | 'both';
  volumeFilter?: 'all' | number;
  authorName?: string;
  includeCastAppendix: boolean;
  includeCodexAppendix: boolean;
  chaptersOverride?: BookChapter[];
}

function buildBookChaptersForExport(
  story: Story,
  episodes: EpisodeRecord[],
  options: ExportBookOptions
): EpubChapterInput[] {
  const result: EpubChapterInput[] = [];
  const allBookChapters = [...(options.chaptersOverride ?? story.bookChapters ?? [])].sort(
    (a, b) => (a.volumeNumber ?? 1) - (b.volumeNumber ?? 1) || a.chapterNumber - b.chapterNumber
  );
  const bookChapters =
    options.volumeFilter && options.volumeFilter !== 'all'
      ? allBookChapters.filter((c) => (c.volumeNumber ?? 1) === options.volumeFilter)
      : allBookChapters;

  const sortedEps = [...episodes].sort((a, b) => a.episodeNumber - b.episodeNumber);

  const useChapters =
    (options.source === 'chapters' || options.source === 'both') && bookChapters.length > 0;
  const useEpisodes =
    options.source === 'episodes' ||
    options.source === 'both' ||
    (options.source === 'chapters' && bookChapters.length === 0);

  if (useChapters) {
    const distinctVolumes = new Set(bookChapters.map((c) => c.volumeNumber ?? 1));
    const showVolPrefix = distinctVolumes.size > 1;

    for (const ch of bookChapters) {
      const fLabel = BOOK_FORMATS.find((f) => f.id === ch.format)?.label ?? ch.format;
      const pLabel = PLOT_DIRECTIONS.find((p) => p.id === ch.plotDirection)?.label ?? ch.plotDirection;
      const volPrefix = showVolPrefix ? `Vol. ${ch.volumeNumber ?? 1} · ` : '';
      const headingPrefix = ch.routeLabel ? `${ch.routeLabel}: ` : `Chapter ${ch.chapterNumber}: `;
      result.push({
        id: ch.id,
        title: `${volPrefix}${headingPrefix}${ch.title}`,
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

function safeFileSlug(title: string, volumeFilter?: 'all' | number): string {
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'arckeeper-book';
  return volumeFilter && volumeFilter !== 'all' ? `${base}-vol${volumeFilter}` : base;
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

async function resolveChaptersWithMedia(
  story: Story,
  episodes: EpisodeRecord[],
  options: ExportBookOptions
): Promise<{
  chapters: EpubChapterInput[];
  coverDataUrl: string | null;
  coverImage?: EpubImageInput;
}> {
  const baseChapters = buildBookChaptersForExport(story, episodes, options);
  const allChapters = options.chaptersOverride ?? story.bookChapters ?? [];
  const chById = new Map(allChapters.map((c) => [c.id, c]));
  const epById = new Map(episodes.map((e) => [e.id, e]));

  const coverDataUrl = await resolveMediaDataUrl(story.blueprint.coverImageUrl);
  const coverBin = coverDataUrl ? dataUrlToBinary(coverDataUrl) : null;
  const coverImage: EpubImageInput | undefined = coverBin
    ? { bytes: coverBin.bytes, mimeType: coverBin.mimeType, ext: coverBin.ext }
    : undefined;

  const enriched: EpubChapterInput[] = [];
  for (const ch of baseChapters) {
    const bookCh = chById.get(ch.id);
    const epRec = epById.get(ch.id);
    const ref = bookCh?.illustrationUrl ?? epRec?.sceneImageUrl;
    const caption = bookCh?.illustrationCaption || (epRec?.sceneImageUrl ? `Episode ${epRec.episodeNumber}: ${epRec.title}` : undefined);
    const dataUrl = await resolveMediaDataUrl(ref);
    const bin = dataUrl ? dataUrlToBinary(dataUrl) : null;
    enriched.push({
      ...ch,
      imageDataUrl: dataUrl ?? undefined,
      image: bin
        ? { bytes: bin.bytes, mimeType: bin.mimeType, ext: bin.ext, caption }
        : undefined,
    });
  }

  return { chapters: enriched, coverDataUrl, coverImage };
}

export async function exportBookAsEpub(
  story: Story,
  episodes: EpisodeRecord[],
  options: ExportBookOptions
): Promise<void> {
  const { chapters, coverImage } = await resolveChaptersWithMedia(story, episodes, options);
  const volSuffix =
    options.volumeFilter && options.volumeFilter !== 'all'
      ? ` — Volume ${options.volumeFilter}`
      : '';
  const blob = generateEpubBlob({
    identifier: `urn:arckeeper:${story.id}${volSuffix ? `:v${options.volumeFilter}` : ''}`,
    title: `${story.blueprint.title}${volSuffix}`,
    subtitle: story.blueprint.genre,
    author: options.authorName?.trim() || `${story.protagonist.name} / ArcKeeper Studio`,
    language: 'en',
    description: story.blueprint.premise,
    coverImage,
    chapters,
  });
  triggerDownload(blob, `${safeFileSlug(story.blueprint.title, options.volumeFilter)}.epub`);
}

export function exportBookAsMarkdown(
  story: Story,
  episodes: EpisodeRecord[],
  options: ExportBookOptions
): void {
  const chapters = buildBookChaptersForExport(story, episodes, options);
  const volSuffix =
    options.volumeFilter && options.volumeFilter !== 'all'
      ? ` — Volume ${options.volumeFilter}`
      : '';
  const md = [
    `# ${story.blueprint.title}${volSuffix}`,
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
  triggerDownload(blob, `${safeFileSlug(story.blueprint.title, options.volumeFilter)}.md`);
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

async function buildStandaloneBookHtml(
  story: Story,
  episodes: EpisodeRecord[],
  options: ExportBookOptions,
  autoPrint: boolean
): Promise<string> {
  const { chapters, coverDataUrl } = await resolveChaptersWithMedia(story, episodes, options);
  const volSuffix =
    options.volumeFilter && options.volumeFilter !== 'all'
      ? ` — Volume ${options.volumeFilter}`
      : '';
  const fullTitle = `${story.blueprint.title}${volSuffix}`;
  const tocLinks = chapters
    .map((c, idx) => `<li><a href="#ch-${idx + 1}">${escapeHtml(c.title)}</a></li>`)
    .join('\n');

  const chapterHtml = chapters
    .map(
      (c, idx) => `
      <section class="chapter" id="ch-${idx + 1}">
        <h2>${escapeHtml(c.title)}</h2>
        ${c.subtitle ? `<p class="ch-sub">${escapeHtml(c.subtitle)}</p>` : ''}
        ${
          c.imageDataUrl
            ? `<figure class="plate"><img src="${c.imageDataUrl}" alt="${escapeHtml(c.image?.caption || c.title)}" />${
                c.image?.caption ? `<figcaption>${escapeHtml(c.image.caption)}</figcaption>` : ''
              }</figure>`
            : ''
        }
        <div class="prose">${bodyToHtml(c.bodyText)}</div>
      </section>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(fullTitle)} — ArcKeeper Book</title>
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
    .cover-img { max-width: 340px; width: 100%; border-radius: 14px; margin: 0 auto 22px; display: block; box-shadow: 0 14px 30px rgba(15,23,42,0.14); }
    .plate { margin: 18px 0 26px; text-align: center; }
    .plate img { max-width: 100%; max-height: 520px; border-radius: 12px; box-shadow: 0 8px 24px rgba(15,23,42,0.08); }
    .plate figcaption { margin-top: 8px; font-family: system-ui, sans-serif; font-size: 12px; font-style: italic; color: var(--muted); }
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
    <strong>${escapeHtml(fullTitle)}</strong>
    <div>
      <button onclick="document.body.className=''">Light</button>
      <button onclick="document.body.className='sepia'">Parchment</button>
      <button onclick="document.body.className='dark'">Dark</button>
      <button onclick="window.print()">Print / Save PDF</button>
    </div>
  </div>
  <main class="book">
    <header class="cover">
      ${coverDataUrl ? `<img class="cover-img" src="${coverDataUrl}" alt="${escapeHtml(fullTitle)} Cover" />` : ''}
      <div class="genre">${escapeHtml(story.blueprint.genre)}</div>
      <h1>${escapeHtml(fullTitle)}</h1>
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

export async function exportBookAsHtml(
  story: Story,
  episodes: EpisodeRecord[],
  options: ExportBookOptions
): Promise<void> {
  const html = await buildStandaloneBookHtml(story, episodes, options, false);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, `${safeFileSlug(story.blueprint.title, options.volumeFilter)}-book.html`);
}

export async function openPrintableBookPdf(
  story: Story,
  episodes: EpisodeRecord[],
  options: ExportBookOptions
): Promise<void> {
  const html = await buildStandaloneBookHtml(story, episodes, options, true);
  const win = window.open('', '_blank');
  if (!win) {
    await exportBookAsHtml(story, episodes, options);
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
