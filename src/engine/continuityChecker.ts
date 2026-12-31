/**
 * 100% Offline Cross-Chapter Continuity & Lore Checker.
 * Scans all saved Book Chapters against your Story's Protagonist Sheet, Character Codex,
 * Factions, Skills, Economy card, and Chapter numbering to flag misspellings,
 * forgotten cast members, leftover prompt artifacts, and structural gaps.
 */

import type { BookChapter, Story } from '../types/story';

export interface ContinuityFinding {
  severity: 'warn' | 'info';
  category: 'Name Typo' | 'Structure' | 'Cast Coverage' | 'Artifact Cleanup' | 'Economy';
  chapterLabel?: string;
  message: string;
}

export interface CastAppearanceRow {
  name: string;
  role: string;
  affinity: number;
  chaptersPresent: string[];
}

export interface ContinuityAuditReport {
  chaptersScanned: number;
  totalWords: number;
  findings: ContinuityFinding[];
  castMatrix: CastAppearanceRow[];
  healthScore: number; // 0-100
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

const COMMON_CAPITALIZED_IGNORE = new Set([
  'The', 'This', 'That', 'There', 'Their', 'They', 'Then', 'When', 'Where', 'What', 'With',
  'From', 'Into', 'Over', 'Under', 'After', 'Before', 'While', 'Could', 'Would', 'Should',
  'Chapter', 'Volume', 'Episode', 'Path', 'Section', 'System', 'Status', 'Level', 'Rank',
  'Silver', 'Gold', 'Copper', 'Lord', 'Lady', 'Master', 'Elder', 'Captain', 'King', 'Queen',
  'Morning', 'Night', 'Light', 'Dark', 'White', 'Black', 'Blue', 'Crimson', 'Void', 'Crown',
]);

export function runContinuityAudit(story: Story, chapters: BookChapter[]): ContinuityAuditReport {
  const findings: ContinuityFinding[] = [];
  const totalWords = chapters.reduce(
    (sum, c) => sum + (c.content.trim() ? c.content.trim().split(/\s+/).length : 0),
    0
  );

  // Build canonical name dictionary (protagonist + characters, first/last tokens >= 4 chars)
  const canonicalTokens = new Map<string, string>(); // lower -> Canonical Display
  const addNameTokens = (fullName: string) => {
    for (const part of fullName.split(/\s+/)) {
      const clean = part.replace(/[^A-Za-z'-]/g, '');
      if (clean.length >= 4) {
        canonicalTokens.set(clean.toLowerCase(), clean);
      }
    }
  };
  addNameTokens(story.protagonist.name);
  for (const ch of story.characters) addNameTokens(ch.name);

  // 1. Check Volume/Chapter numbering gaps & duplicates
  const byVol = new Map<number, BookChapter[]>();
  for (const ch of chapters) {
    const v = ch.volumeNumber ?? 1;
    const arr = byVol.get(v) ?? [];
    arr.push(ch);
    byVol.set(v, arr);
  }

  for (const [vol, list] of byVol.entries()) {
    const mainOnly = list.filter((c) => !c.routeLabel).sort((a, b) => a.chapterNumber - b.chapterNumber);
    const seenNums = new Set<number>();
    for (let i = 0; i < mainOnly.length; i++) {
      const num = mainOnly[i].chapterNumber;
      if (seenNums.has(num)) {
        findings.push({
          severity: 'warn',
          category: 'Structure',
          chapterLabel: `Vol.${vol} Ch.${num}`,
          message: `Duplicate chapter number ${num} in Volume ${vol} ("${mainOnly[i].title}").`,
        });
      }
      seenNums.add(num);
      if (i > 0 && num > mainOnly[i - 1].chapterNumber + 1) {
        findings.push({
          severity: 'warn',
          category: 'Structure',
          chapterLabel: `Vol.${vol}`,
          message: `Chapter numbering gap between Ch.${mainOnly[i - 1].chapterNumber} and Ch.${num} in Volume ${vol}.`,
        });
      }
    }
  }

  // 2. Scan each chapter for typos, stubs, and leftover AI prompt artifacts
  for (const ch of chapters) {
    const label = `${(ch.volumeNumber ?? 1) > 1 ? `Vol.${ch.volumeNumber} ` : ''}${
      ch.routeLabel || `Ch.${ch.chapterNumber}`
    }`;
    const words = ch.content.trim() ? ch.content.trim().split(/\s+/).length : 0;

    if (words < 200) {
      findings.push({
        severity: 'info',
        category: 'Structure',
        chapterLabel: label,
        message: `"${ch.title}" is very short (${words} words) — check if it was truncated or left as a stub.`,
      });
    }

    if (/\[CONTINUITY HANDOFF\]|\[END OF PART/i.test(ch.content)) {
      findings.push({
        severity: 'warn',
        category: 'Artifact Cleanup',
        chapterLabel: label,
        message: `Leftover AI handoff footer detected inside "${ch.title}" — remove before publishing EPUB/PDF.`,
      });
    }

    if (/```json|\/save\b/i.test(ch.content)) {
      findings.push({
        severity: 'warn',
        category: 'Artifact Cleanup',
        chapterLabel: label,
        message: `Possible RPG JSON or \`/save\` snippet found inside chapter prose of "${ch.title}".`,
      });
    }

    // Near-miss proper-noun typo scan against Canonical Cast
    const capMatches = ch.content.match(/\b[A-Z][a-z]{3,18}\b/g) ?? [];
    const seenWords = new Set<string>();
    const flaggedInChap = new Set<string>();

    for (const word of capMatches) {
      if (COMMON_CAPITALIZED_IGNORE.has(word) || seenWords.has(word)) continue;
      seenWords.add(word);
      const lower = word.toLowerCase();
      if (canonicalTokens.has(lower)) continue;

      for (const [canonLower, canonDisplay] of canonicalTokens.entries()) {
        if (Math.abs(canonLower.length - lower.length) > 1) continue;
        if (canonLower[0] !== lower[0]) continue;
        const maxDist = canonLower.length >= 6 ? 2 : 1;
        const dist = levenshtein(lower, canonLower);
        if (dist > 0 && dist <= maxDist && !flaggedInChap.has(`${word}->${canonDisplay}`)) {
          flaggedInChap.add(`${word}->${canonDisplay}`);
          findings.push({
            severity: 'warn',
            category: 'Name Typo',
            chapterLabel: label,
            message: `Possible character name typo "${word}" — did you mean "${canonDisplay}"?`,
          });
        }
      }
    }
  }

  // 3. Cast Appearance Matrix
  const castMatrix: CastAppearanceRow[] = story.characters.map((npc) => {
    const firstName = npc.name.split(/\s+/)[0]?.toLowerCase() ?? '';
    const fullLower = npc.name.toLowerCase();
    const present: string[] = [];

    for (const ch of chapters) {
      const hay = `${ch.title} ${ch.content}`.toLowerCase();
      if (
        (fullLower.length >= 3 && hay.includes(fullLower)) ||
        (firstName.length >= 3 && new RegExp(`\\b${firstName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(hay))
      ) {
        present.push(
          `${(ch.volumeNumber ?? 1) > 1 ? `V${ch.volumeNumber}:` : ''}${ch.routeLabel || `Ch.${ch.chapterNumber}`}`
        );
      }
    }

    if (chapters.length >= 2 && npc.affinity >= 40 && present.length === 0) {
      findings.push({
        severity: 'info',
        category: 'Cast Coverage',
        message: `High-affinity ally "${npc.name}" (Affinity +${npc.affinity}) hasn’t appeared in any drafted chapter yet.`,
      });
    }

    return {
      name: npc.name,
      role: npc.role,
      affinity: npc.affinity,
      chaptersPresent: present,
    };
  });

  // 4. Economy consistency reminder if Economy card exists
  const economyCard = story.codex.find((c) => c.category === 'Economy');
  if (economyCard && chapters.length > 0) {
    const allText = chapters.map((c) => c.content).join(' ').toLowerCase();
    const mentionsMoney = /\b(gold|silver|copper|credits|yen|spirit stone|coin|marks|crown|merit)\b/i.test(
      allText
    );
    if (mentionsMoney) {
      findings.push({
        severity: 'info',
        category: 'Economy',
        message: `Currency is mentioned in your chapters — double-check prices against your [${economyCard.title}] Codex card for exact exchange rates.`,
      });
    }
  }

  const warnCount = findings.filter((f) => f.severity === 'warn').length;
  const healthScore = Math.max(25, Math.min(100, 100 - warnCount * 12));

  return {
    chaptersScanned: chapters.length,
    totalWords,
    findings,
    castMatrix,
    healthScore,
  };
}

export function compileAiContinuityAuditPrompt(
  story: Story,
  chapters: BookChapter[],
  report: ContinuityAuditReport
): string {
  const castLines = story.characters
    .map((c) => `- ${c.name} (${c.role}, ${c.faction}, Affinity ${c.affinity})`)
    .join('\n');
  const codexLines = story.codex
    .slice(0, 14)
    .map((c) => `- [${c.category}] ${c.title}: ${c.summary}`)
    .join('\n');
  const findingLines =
    report.findings.length > 0
      ? report.findings
          .map((f) => `- [${f.severity.toUpperCase()} · ${f.category}${f.chapterLabel ? ` · ${f.chapterLabel}` : ''}] ${f.message}`)
          .join('\n')
      : '- No automated structural or spelling issues detected.';
  const chapterExcerpts = chapters
    .map(
      (c) =>
        `### Vol.${c.volumeNumber ?? 1} ${c.routeLabel || `Ch.${c.chapterNumber}`}: ${c.title}\n${c.content.slice(0, 900)}${c.content.length > 900 ? '\n...(truncated for overview)...' : ''}`
    )
    .join('\n\n');

  return `# ARCKEEPER — SENIOR CONTINUITY & LORE AUDIT BRIEF

Act as a meticulous Light-Novel & Series Continuity Editor for **"${story.blueprint.title}"**.

## Official Story Bible
- **Protagonist:** ${story.protagonist.name} (${story.protagonist.title})
- **Skills / Authorities:** ${story.protagonist.abilities.map((a) => a.name).join(', ') || 'None'}
- **Cast:**
${castLines || '- (None)'}
- **Codex & World Rules:**
${codexLines || '- (None)'}

## Automated Pre-Scan Findings (Health ${report.healthScore}/100)
${findingLines}

## Drafted Chapters Overview (${chapters.length} Chapters · ${report.totalWords.toLocaleString()} words)
${chapterExcerpts}

## Your Audit Task
1. Identify any plot-hole, timeline contradiction, character-voice drift, power-scaling slip, or currency/economy inconsistency across chapters.
2. Confirm every spelling fix needed for character, location, and skill names.
3. Provide a concise, actionable bulleted fix list organized by Chapter #.`;
}
