/**
 * Compact MCP Action Prompt Generators for Claude & Gemini connected to ArcKeeper MCP.
 * Instead of pasting thousands of tokens of story state, these copy crisp 6–12 line
 * instructions telling the AI the exact ArcKeeper MCP tool calls and parameters to run.
 */

import { BOOK_FORMATS, PLOT_DIRECTIONS, type BookGenerationScope } from './bookStudio';
import type { MangaArtFinish, MangaReadingDirection } from './mangaStudio';
import { WORLDBUILDING_PILLARS } from '../data/worldbuildingTemplate';
import type { BookFormat, PlotDirection, Story } from '../types/story';
import type { CodexFilterMode } from './promptCompiler';

export function buildMcpLiveSessionPrompt(
  story: Story,
  options: {
    mode: 'launch' | 'resume';
    codexMode: CodexFilterMode;
    includeSecrets: boolean;
  }
): string {
  const modeLabel = options.mode === 'launch' ? 'launch' : 'resume';
  return [
    `Use my connected ArcKeeper MCP server to ${modeLabel} my interactive RPG story "${story.blueprint.title}" (\`storyId\`: \`${story.id}\`).`,
    '',
    `1. Call \`get_story_context\` with:`,
    `   - \`storyId\`: \`"${story.id}"\``,
    `   - \`mode\`: \`"${modeLabel}"\``,
    `   - \`codexMode\`: \`"${options.codexMode}"\``,
    `   - \`includeSecrets\`: \`${options.includeSecrets}\``,
    `2. Follow all RPG rules, active slash commands, sensory/economic grounding, and Pro Proofreading & Imaginative Craft standards returned by the tool.`,
    `3. During play: use \`roll_stat_check\` for risky d20 actions, \`query_codex\` whenever checking lore/NPCs/prices, and whenever I type \`/save\`, call \`commit_save_snapshot\` directly (no need to make me copy-paste JSON!).`,
    '',
    `Begin right now by loading the context and presenting ${
      modeLabel === 'launch'
        ? `Episode ${story.currentEpisode}’s opening scene`
        : `the seamless continuation from Episode ${story.currentEpisode} (${story.location})`
    }, then wait for my first action as ${story.protagonist.name}.`,
  ].join('\n');
}

export function buildMcpBookCommandPrompt(
  story: Story,
  options: {
    scope: BookGenerationScope;
    format: BookFormat;
    plotDirection: PlotDirection;
    chapterNumber: number;
    totalVolumes: number;
    chaptersPerVolume: number;
    wordsPerChapter: number;
    includeBranchingPaths: boolean;
    branchingPaths: string[];
    spotlightCharacter?: string;
    customDivergence?: string;
    chapterGoal?: string;
  }
): string {
  const fmtLabel = BOOK_FORMATS.find((f) => f.id === options.format)?.label ?? options.format;
  const dirLabel =
    PLOT_DIRECTIONS.find((p) => p.id === options.plotDirection)?.label ?? options.plotDirection;
  const validBranches = options.branchingPaths.map((b) => b.trim()).filter(Boolean);

  const paramLines = [
    `   - \`storyId\`: \`"${story.id}"\``,
    `   - \`scope\`: \`"${options.scope}"\``,
    `   - \`format\`: \`"${options.format}"\` (${fmtLabel})`,
    `   - \`plotDirection\`: \`"${options.plotDirection}"\` (${dirLabel})`,
    `   - \`wordsPerChapter\`: \`${options.wordsPerChapter}\``,
    `   - \`editorialQualityPass\`: \`true\``,
  ];

  if (options.scope === 'single-chapter') {
    paramLines.push(`   - \`chapterNumber\`: \`${options.chapterNumber}\``);
  } else {
    paramLines.push(`   - \`chaptersPerVolume\`: \`${options.chaptersPerVolume}\``);
    if (options.scope === 'multi-volume') {
      paramLines.push(`   - \`totalVolumes\`: \`${options.totalVolumes}\``);
    }
    if (options.includeBranchingPaths && validBranches.length > 0) {
      paramLines.push(`   - \`includeBranchingPaths\`: \`true\``);
      paramLines.push(`   - \`branchingPaths\`: ${JSON.stringify(validBranches)}`);
    }
  }

  if (options.spotlightCharacter?.trim()) {
    paramLines.push(`   - \`spotlightCharacter\`: ${JSON.stringify(options.spotlightCharacter.trim())}`);
  }
  if (options.customDivergence?.trim()) {
    paramLines.push(`   - \`customDivergence\`: ${JSON.stringify(options.customDivergence.trim())}`);
  }
  if (options.chapterGoal?.trim()) {
    paramLines.push(`   - \`chapterGoal\`: ${JSON.stringify(options.chapterGoal.trim())}`);
  }

  const scopeInstruction =
    options.scope === 'single-chapter'
      ? `Draft Chapter ${options.chapterNumber} in full with Pro Proofreading & Imaginative Craft, then call \`save_book_chapter\` to save it straight to my ArcKeeper Cloud Library.`
      : `Draft in clean, unhurried batches (1–2 full chapters per reply so nothing gets rushed or truncated). After writing each chapter, immediately call \`save_book_chapter\` with the matching \`volumeNumber\`, \`chapterNumber\`, and optional \`routeLabel\` (for branching endings), then pause and ask me "Continue to the next chapters?" until the ${
          options.scope === 'multi-volume'
            ? `${options.totalVolumes}-volume series`
            : `${options.chaptersPerVolume}-chapter finished book`
        } is complete.`;

  return [
    `Use my connected ArcKeeper MCP server to write a ${fmtLabel} (${dirLabel}) for "${story.blueprint.title}" (\`storyId\`: \`${story.id}\`).`,
    '',
    `1. First call \`list_book_chapters\` (\`storyId\`: \`"${story.id}"\`) to check existing progress, then call \`prepare_book_adaptation\` with:`,
    ...paramLines,
    `2. ${scopeInstruction}`,
    `3. Maintain publication-grade Pro Proofreading & Imaginative Craft throughout (crisp dialogue, zero typos, no crutch words, vivid sensory & economic grounding).`,
  ].join('\n');
}

export function buildMcpMangaCommandPrompt(
  story: Story,
  options: {
    volumeNumber: number;
    totalPages: number;
    batchSize: 2 | 3;
    artFinish: MangaArtFinish;
    readingDirection: MangaReadingDirection;
    plotDirection: PlotDirection;
    spotlightCharacter?: string;
    customDivergence?: string;
    volumeFocus?: string;
  }
): string {
  const paramLines = [
    `   - \`storyId\`: \`"${story.id}"\``,
    `   - \`volumeNumber\`: \`${options.volumeNumber}\``,
    `   - \`totalPages\`: \`${options.totalPages}\``,
    `   - \`batchSize\`: \`${options.batchSize}\``,
    `   - \`artFinish\`: \`"${options.artFinish}"\``,
    `   - \`readingDirection\`: \`"${options.readingDirection}"\``,
    `   - \`plotDirection\`: \`"${options.plotDirection}"\``,
  ];
  if (options.spotlightCharacter?.trim()) {
    paramLines.push(`   - \`spotlightCharacter\`: ${JSON.stringify(options.spotlightCharacter.trim())}`);
  }
  if (options.customDivergence?.trim()) {
    paramLines.push(`   - \`customDivergence\`: ${JSON.stringify(options.customDivergence.trim())}`);
  }
  if (options.volumeFocus?.trim()) {
    paramLines.push(`   - \`volumeFocus\`: ${JSON.stringify(options.volumeFocus.trim())}`);
  }

  return [
    `Use my connected ArcKeeper MCP server to create Illustrated Manga Volume ${options.volumeNumber} (${options.totalPages} pages, ${options.artFinish}) for "${story.blueprint.title}" (\`storyId\`: \`${story.id}\`).`,
    '',
    `1. Call \`prepare_manga_volume\` with:`,
    ...paramLines,
    `2. Execute Turn 1 right now: write the complete ${options.totalPages}-page panel-by-panel storyboard script (with Proofread speech bubbles) and generate the **Character Reference Sheet** + **Volume ${options.volumeNumber} Cover**.`,
    `3. Pause after Turn 1 so I can confirm character faces/outfits before we generate pages in ${options.batchSize}-page batches.`,
  ].join('\n');
}

export function buildMcpWorldbuildingCommandPrompt(
  story: Story,
  options: {
    selectedPillarIds: string[];
    customNotes?: string;
  }
): string {
  const chosenNames = WORLDBUILDING_PILLARS.filter((p) =>
    options.selectedPillarIds.includes(p.id)
  ).map((p) => `${p.title} ([${p.category}])`);

  return [
    `Use my connected ArcKeeper MCP server to deeply enrich the worldbuilding & Codex of "${story.blueprint.title}" (\`storyId\`: \`${story.id}\`).`,
    '',
    `1. Call \`get_worldbuilding_template\` with \`storyId\`: \`"${story.id}"\` to audit what is currently missing.`,
    `2. Call \`get_story_context\` (\`storyId\`: \`"${story.id}"\`, \`mode\`: \`"resume"\`) so every new detail fits seamlessly with existing canon.`,
    `3. Generate vivid, sensory-rich Codex entries and 3–5 Factions covering these selected pillars:`,
    ...chosenNames.map((n) => `   - ${n}`),
    ...(options.customNotes?.trim()
      ? [`4. Honor these custom author worldbuilding notes: ${options.customNotes.trim()}`]
      : []),
    `5. Save all new Codex cards & Factions directly into my ArcKeeper Cloud Library using \`commit_save_snapshot\` (preserving my current Episode ${story.currentEpisode}, HP, stats, abilities, and inventory intact).`,
  ].join('\n');
}
