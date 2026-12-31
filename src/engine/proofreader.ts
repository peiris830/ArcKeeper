import type { BookChapter, Story } from '../types/story';

export type EditorialPassMode =
  | 'pro-polish-imagination'
  | 'line-edit'
  | 'copyedit-proofread'
  | 'web-novel-pacing'
  | 'canon-continuity';

export interface ProofreadIssue {
  severity: 'warn' | 'tip';
  category: string;
  message: string;
}

export interface ChapterEditorialReport {
  words: number;
  paragraphs: number;
  sentences: number;
  readingMinutes: number;
  avgWordsPerSentence: number;
  dialoguePct: number;
  longParagraphCount: number;
  repeatedWords: string[];
  crutchWordHits: { word: string; count: number }[];
  unmatchedQuotes: boolean;
  pacingLabel: string;
  issues: ProofreadIssue[];
}

const CRUTCH_WORDS = [
  'suddenly',
  'very',
  'really',
  'just',
  'actually',
  'literally',
  'started to',
  'began to',
  'seemed to',
  'slightly',
  'somewhat',
];

export function analyzeChapterProse(content: string): ChapterEditorialReport {
  const normalized = content.replace(/\r\n/g, '\n').trim();
  const wordsArr = normalized ? normalized.split(/\s+/).filter(Boolean) : [];
  const words = wordsArr.length;
  const paragraphsArr = normalized
    ? normalized
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];
  const paragraphs = paragraphsArr.length;
  const sentencesArr = normalized
    ? normalized
        .split(/[.!?]+(?:\s|$)/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const sentences = Math.max(1, sentencesArr.length);
  const readingMinutes = Math.max(1, Math.round(words / 230));
  const avgWordsPerSentence = words > 0 ? Math.round((words / sentences) * 10) / 10 : 0;

  // Estimate dialogue ratio
  const dialogueMatches = normalized.match(/["“][^"”\n]{2,}["”]/g) ?? [];
  const dialogueWords = dialogueMatches.reduce(
    (sum, seg) => sum + seg.split(/\s+/).filter(Boolean).length,
    0
  );
  const dialoguePct = words > 0 ? Math.min(100, Math.round((dialogueWords / words) * 100)) : 0;

  // Detect wall-of-text paragraphs (> 95 words — especially heavy for web novels)
  const longParagraphCount = paragraphsArr.filter(
    (p) => p.split(/\s+/).filter(Boolean).length > 95
  ).length;

  // Detect adjacent duplicate words ("the the", "and and")
  const repeatedSet = new Set<string>();
  const dupRegex = /\b([a-z]{2,})\s+\1\b/gi;
  let dupMatch: RegExpExecArray | null;
  while ((dupMatch = dupRegex.exec(normalized)) !== null) {
    repeatedSet.add(`${dupMatch[1].toLowerCase()} ${dupMatch[1].toLowerCase()}`);
  }
  const repeatedWords = [...repeatedSet];

  // Count common crutch/filler words
  const crutchWordHits: { word: string; count: number }[] = [];
  for (const cw of CRUTCH_WORDS) {
    const re = new RegExp(`\\b${cw.replace(/\s+/g, '\\s+')}\\b`, 'gi');
    const hits = normalized.match(re)?.length ?? 0;
    if (hits >= 3) {
      crutchWordHits.push({ word: cw, count: hits });
    }
  }
  crutchWordHits.sort((a, b) => b.count - a.count);

  // Check straight quote parity
  const straightQuotes = (normalized.match(/"/g) ?? []).length;
  const unmatchedQuotes = straightQuotes % 2 !== 0;

  const issues: ProofreadIssue[] = [];
  if (unmatchedQuotes) {
    issues.push({
      severity: 'warn',
      category: 'Punctuation',
      message: 'Odd number of double quotes (") detected — check for an unclosed dialogue line.',
    });
  }
  if (repeatedWords.length > 0) {
    issues.push({
      severity: 'warn',
      category: 'Typo',
      message: `Duplicate adjacent word(s) found: ${repeatedWords.map((w) => `"${w}"`).join(', ')}.`,
    });
  }
  if (longParagraphCount > 0) {
    issues.push({
      severity: 'tip',
      category: 'Web-Novel Pacing',
      message: `${longParagraphCount} paragraph${
        longParagraphCount > 1 ? 's exceed' : ' exceeds'
      } 95 words. Consider splitting long blocks for crisp mobile & web-novel readability.`,
    });
  }
  if (avgWordsPerSentence > 24) {
    issues.push({
      severity: 'tip',
      category: 'Sentence Rhythm',
      message: `Average sentence length is ${avgWordsPerSentence} words. Mixing in shorter punchy sentences sharpens tension and dialogue flow.`,
    });
  }
  if (crutchWordHits.length > 0) {
    const top = crutchWordHits
      .slice(0, 4)
      .map((h) => `"${h.word}" (${h.count}x)`)
      .join(', ');
    issues.push({
      severity: 'tip',
      category: 'Crutch Words',
      message: `Frequent filler words spotted: ${top}. Trimming or replacing with stronger verbs boosts prose quality.`,
    });
  }

  let pacingLabel = 'Balanced Prose';
  if (avgWordsPerSentence <= 15 && dialoguePct >= 30) {
    pacingLabel = 'Snappy Web-Novel Flow';
  } else if (avgWordsPerSentence >= 22) {
    pacingLabel = 'Dense / Literary';
  } else if (dialoguePct >= 45) {
    pacingLabel = 'Dialogue-Driven';
  }

  return {
    words,
    paragraphs,
    sentences,
    readingMinutes,
    avgWordsPerSentence,
    dialoguePct,
    longParagraphCount,
    repeatedWords,
    crutchWordHits,
    unmatchedQuotes,
    pacingLabel,
    issues,
  };
}

/**
 * 1-click safe typography & formatting cleanup:
 * - Normalizes CRLF, collapses 3+ blank lines to 1 blank line
 * - Removes trailing spaces & accidental double spaces
 * - Converts `--` to proper em-dash `—` and `...` spacing cleanly
 * - Fixes accidental duplicate adjacent words ("the the" -> "the")
 */
export function autoPolishTypography(content: string): string {
  return content
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/([^\n ]) {2,}/g, '$1 ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\s--\s/g, ' — ')
    .replace(/([a-zA-Z])--([a-zA-Z])/g, '$1—$2')
    .replace(/\b([a-z]{2,})\s+\1\b/gi, '$1')
    .trim();
}

export const EDITORIAL_PASS_MODES: {
  id: EditorialPassMode;
  label: string;
  desc: string;
  instructions: string;
}[] = [
  {
    id: 'pro-polish-imagination',
    label: 'Pro Proofread + Imaginative Elevation (All Formats)',
    desc: 'Zero-typo proofreading paired with inventive imagery, sharper twists & vivid character voice',
    instructions:
      'Act as both a meticulous senior proofreader AND an imaginative creative fiction editor across this chapter’s exact format (novel, web novel, screenplay, manga script, CYOA, or VN). First eliminate every typo, tense slip, punctuation error, and weak crutch word; then elevate flat passages with inventive sensory imagery, sharper subtext, creative power/world choreography, and distinct character voices while honoring canon.',
  },
  {
    id: 'line-edit',
    label: 'Senior Line Edit & Prose Polish',
    desc: 'Elevate imagery, tighten verbs, sharpen dialogue subtext & emotional rhythm',
    instructions:
      'Act as a senior light-novel & web-novel line editor. Polish sentence cadence, replace weak/filler adverbs ("suddenly", "very", "started to") with vivid action, heighten emotional subtext and sensory clarity, and preserve the author’s exact plot beats and character voices.',
  },
  {
    id: 'copyedit-proofread',
    label: 'Strict Copyedit & Proofread',
    desc: 'Fix grammar, tense slips, punctuation, dialogue tags & typos without altering voice',
    instructions:
      'Act as a meticulous book proofreader and copyeditor. Fix every grammar error, tense inconsistency, missing/misplaced punctuation, dialogue formatting slip, repeated word, and awkward phrasing while leaving the author’s voice, scene structure, and story beats untouched.',
  },
  {
    id: 'web-novel-pacing',
    label: 'Web-Novel Pacing & Hook Boost',
    desc: 'Break up walls of text, tighten scroll rhythm, punch up opening hook & cliffhanger',
    instructions:
      'Act as a top serialized web-novel editor (Royal Road / Syosetsu editorial standard). Break dense walls of text into crisp, scannable 1–4 sentence paragraphs for mobile readers, sharpen the chapter’s opening hook, format any RPG/System boxes cleanly, and heighten the closing cliffhanger.',
  },
  {
    id: 'canon-continuity',
    label: 'Canon & Continuity Audit',
    desc: 'Cross-check names, stats, authorities, affinities, lore & world memories for errors',
    instructions:
      'Act as a continuity editor. Cross-check the chapter strictly against the ArcKeeper Story Bible below (character names, speech styles, current affinities, bound authorities/costs, faction stances, and pinned World Memories). Fix any lore/stat contradictions and list a brief Change Log of corrections made.',
  },
];

export function compileChapterProofreadPrompt(
  story: Story,
  chapter: BookChapter,
  mode: EditorialPassMode
): string {
  const passMeta = EDITORIAL_PASS_MODES.find((m) => m.id === mode) ?? EDITORIAL_PASS_MODES[0];

  const castRef =
    story.characters.length > 0
      ? story.characters
          .map(
            (c) =>
              `- **${c.name}** (${c.role}, Affinity ${c.affinity})${
                c.speechStyle ? ` · Voice: ${c.speechStyle}` : ''
              }`
          )
          .join('\n')
      : '- None listed.';

  return [
    `# ARCKEEPER EDITORIAL & PROOFREADER PASS — ${passMeta.label.toUpperCase()}`,
    '',
    `> **Story:** ${story.blueprint.title} (${story.blueprint.genre})`,
    `> **Target:** Vol. ${chapter.volumeNumber ?? 1} · ${
      chapter.routeLabel ? chapter.routeLabel : `Chapter ${chapter.chapterNumber}`
    }: **${chapter.title}**`,
    `> **Editorial Pass:** ${passMeta.label}`,
    '',
    `## EDITORIAL BRIEF`,
    passMeta.instructions,
    '',
    `## CANON REFERENCE (DO NOT CONTRADICT)`,
    `- **Protagonist:** ${story.protagonist.name} (${story.protagonist.title}, Lv. ${story.protagonist.level})`,
    `- **Tone:** ${story.blueprint.tone}`,
    `- **Authorities / Skills:** ${
      story.protagonist.abilities.map((a) => `${a.name} [${a.tier}]`).join(', ') || 'None'
    }`,
    `### Cast Voices`,
    castRef,
    '',
    `## DRAFT CHAPTER TO EDIT & PROOFREAD`,
    `## Chapter ${chapter.chapterNumber}: ${chapter.title}`,
    '',
    chapter.content,
    '',
    `---`,
    `**OUTPUT FORMAT:**`,
    `1. First, provide a brief **Editor's Summary** (3–5 bullet points of key improvements or continuity fixes).`,
    `2. Then output the complete **Polished Chapter** starting with \`## Chapter ${chapter.chapterNumber}: ${chapter.title}\` ready to paste back into ArcKeeper *(or if connected to ArcKeeper MCP, call \`save_book_chapter\` directly with \`storyId: "${story.id}"\`, \`volumeNumber: ${chapter.volumeNumber ?? 1}\`, \`chapterNumber: ${chapter.chapterNumber}\` to update it live!)*.`,
  ].join('\n');
}
