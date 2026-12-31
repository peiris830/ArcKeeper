import { buildStoredZip, type ZipEntry } from './epubBuilder';
import { getAffinityTier, type EpisodeRecord, type PlotDirection, type Story } from '../types/story';

export type MangaArtFinish = 'bw-screentone' | 'full-color' | 'vertical-webtoon';
export type MangaReadingDirection = 'rtl' | 'ltr';

export interface MangaVolumePromptOptions {
  volumeNumber: number;
  totalPages: number; // e.g., 6, 10, 12, 16, 20
  batchSize: 2 | 3; // Gemini sweet spot: 2–3 illustrated pages per turn
  artFinish: MangaArtFinish;
  readingDirection: MangaReadingDirection;
  plotDirection: PlotDirection;
  spotlightCharacter?: string;
  customDivergence?: string;
  volumeFocus?: string;
}

export interface MangaPromptTurn {
  turnIndex: number;
  totalTurns: number;
  label: string;
  pageRange: string;
  prompt: string;
}

export interface MangaUploadedPage {
  id: string;
  name: string;
  isCover: boolean;
  dataUrl: string;
  mimeType: string;
  bytes: Uint8Array;
}

const ART_FINISH_LABELS: Record<MangaArtFinish, { label: string; guide: string }> = {
  'bw-screentone': {
    label: 'Black-and-White Screentone Manga',
    guide:
      'Crisp Japanese shonen/seinen black-and-white ink linework, classic halftones & screentones, dynamic speedlines, high-contrast dramatic lighting, clean white speech bubbles with bold legible English lettering.',
  },
  'full-color': {
    label: 'Full-Color Anime Manga',
    guide:
      'Bright, luminous full-color anime manga illustration matching the story Visual Style, crisp cel-shaded linework, expressive anime eyes, radiant atmospheric bloom, clean white speech bubbles with bold legible lettering.',
  },
  'vertical-webtoon': {
    label: 'Full-Color Vertical Webtoon',
    guide:
      'Tall vertical-scroll full-color manhwa/webtoon layout with wide cinematic gutters, glowing magical effects, expressive close-ups, and clean readable speech bubbles spaced for mobile reading.',
  },
};

export function compileMangaMiniVolumeQueue(
  story: Story,
  episodes: EpisodeRecord[],
  options: MangaVolumePromptOptions
): MangaPromptTurn[] {
  const totalPages = Math.max(4, Math.min(30, options.totalPages));
  const batchSize = options.batchSize;
  const finish = ART_FINISH_LABELS[options.artFinish];
  const dirLabel =
    options.readingDirection === 'rtl'
      ? 'Right-to-Left (Traditional Japanese Manga panel flow)'
      : 'Left-to-Right (Western Comic / Webtoon panel flow)';

  const castVisuals = [
    `- **Protagonist — ${story.protagonist.name}** (${story.protagonist.title}): ${
      story.protagonist.appearance || 'Expressive anime protagonist matching the story genre.'
    }`,
    ...story.characters.slice(0, 6).map(
      (c) =>
        `- **${c.name}** (${c.role}, ${c.faction || 'Unaffiliated'}, Affinity ${c.affinity} / ${
          getAffinityTier(c.affinity).label
        }): ${c.archetype ? `${c.archetype}. ` : ''}${c.notes || 'Distinct silhouette and outfit.'}`
    ),
  ].join('\n');

  const epContext =
    episodes.length > 0
      ? [...episodes]
          .sort((a, b) => a.episodeNumber - b.episodeNumber)
          .slice(-4)
          .map((e) => `- Ep. ${e.episodeNumber} (${e.title}): ${e.summary}`)
          .join('\n')
      : `- Opening Scene: ${story.blueprint.openingIntro}`;

  // Calculate batch turns for pages 1..totalPages
  const pageBatches: { start: number; end: number }[] = [];
  for (let p = 1; p <= totalPages; p += batchSize) {
    pageBatches.push({ start: p, end: Math.min(totalPages, p + batchSize - 1) });
  }

  const totalTurns = 1 + pageBatches.length;
  const turns: MangaPromptTurn[] = [];

  // TURN 1: Complete Storyboard + Character Reference Sheet + Volume Cover
  const turn1Prompt = [
    `# ARCKEEPER ILLUSTRATED MANGA MINI-VOLUME — VOLUME ${options.volumeNumber} (${totalPages} PAGES)`,
    `## TURN 1 OF ${totalTurns}: STORYBOARD SCRIPT, CHARACTER REFERENCE SHEET & VOLUME COVER`,
    '',
    `> **Workflow:** We are creating a complete **${totalPages}-page illustrated manga mini-volume** in small, consistent batches (Turn 1 = Storyboard + Cast Sheet + Cover; Turns 2–${totalTurns} = ${batchSize} illustrated pages per turn).`,
    `> - **Title:** ${story.blueprint.title} — Volume ${options.volumeNumber}`,
    `> - **Genre & Tone:** ${story.blueprint.genre} | ${story.blueprint.tone}`,
    `> - **Art Finish:** ${finish.label}`,
    `> - **Reading Direction:** ${dirLabel}`,
    `> - **Plot Direction:** ${options.plotDirection}`,
    ...(options.spotlightCharacter?.trim()
      ? [`> - **Spotlight Character:** ${options.spotlightCharacter.trim()}`]
      : []),
    ...(options.customDivergence?.trim()
      ? [`> - **Custom "What-If" Divergence:** ${options.customDivergence.trim()}`]
      : []),
    ...(options.volumeFocus?.trim()
      ? [`> - **Volume Focus / Arc Beats:** ${options.volumeFocus.trim()}`]
      : []),
    '',
    `### Visual, Proofreading & Imaginative Direction`,
    `- **Story Visual Style:** ${story.blueprint.visualStyle}`,
    `- **Rendering Style:** ${finish.guide}`,
    `- **Pro Proofreading & Imaginative Craft (Mandatory):** Invent visually unforgettable panel choreography, expressive anime micro-reactions, and imaginative background worldbuilding; proofread every single speech bubble and SFX line so all text is 100% typo-free, natural, punchy, and crystal-clear.`,
    '',
    `### Cast Visual Lock`,
    castVisuals,
    '',
    `### Story Context`,
    `- **Premise:** ${story.blueprint.premise}`,
    `- **Power System:** ${story.blueprint.powerSystem}`,
    epContext,
    '',
    `---`,
    `### YOUR TASKS FOR TURN 1 ONLY (Do NOT generate pages 1–${totalPages} yet!):`,
    `1. **Write the complete ${totalPages}-Page Panel-by-Panel Storyboard Script** (\`Page 1\` through \`Page ${totalPages}\`), with 3–5 panels per page, exact camera framing, SFX, and short crisp speech bubbles (zero walls of text so text renders cleanly inside manga art).`,
    `2. **Generate Image 1 — Character Reference Sheet:** A clean turnaround / expression sheet locking the exact hair, eyes, and outfits of **${story.protagonist.name}** and the main co-leads so every subsequent page stays visually consistent.`,
    `3. **Generate Image 2 — Volume ${options.volumeNumber} Cover:** A striking anime manga tankobon cover featuring "${story.blueprint.title} — Vol. ${options.volumeNumber}" in **${finish.label}**.`,
    `4. Pause after Turn 1 and wait for my Turn 2 prompt so I can inspect the Cast Sheet and Cover first!`,
  ].join('\n');

  turns.push({
    turnIndex: 1,
    totalTurns,
    label: 'Turn 1: Storyboard + Cast Sheet + Cover',
    pageRange: `Script (1–${totalPages}) + Cover`,
    prompt: turn1Prompt,
  });

  // TURNS 2..N: Small 2-3 Page Image Batches
  pageBatches.forEach((batch, idx) => {
    const turnIndex = idx + 2;
    const isFinal = turnIndex === totalTurns;
    const rangeStr =
      batch.start === batch.end ? `Page ${batch.start}` : `Pages ${batch.start}–${batch.end}`;

    const batchPrompt = [
      `# ARCKEEPER MANGA VOL. ${options.volumeNumber} — TURN ${turnIndex} OF ${totalTurns}: GENERATE ${rangeStr.toUpperCase()}`,
      '',
      `Using the exact **Storyboard Script** and **Character Reference Sheet** from Turn 1, generate high-resolution illustrated manga images for **${rangeStr}** (one separate image per page).`,
      '',
      `### Strict Consistency Checklist`,
      `- **Art Finish:** ${finish.label} (${finish.guide})`,
      `- **Panel Flow:** ${dirLabel}`,
      `- **Character Lock:** Match faces, hair, eyes, and outfits strictly to the Turn 1 Character Reference Sheet (zero outfit drift).`,
      `- **Speech Bubbles & Proofreading:** Proofread every speech bubble, thought box, and SFX label—keep text crisp, well-spaced, high-contrast, grammatically flawless, and 100% typo-free.`,
      `- **Imaginative Choreography:** Use dynamic manga camera angles, expressive visual storytelling, and imaginative lighting/composition that elevates every beat.`,
      `- **Page Numbering:** Clearly label each generated image (${rangeStr}) so I can download and drop them straight into the ArcKeeper Manga Assembler.`,
      ...(isFinal
        ? [
            `- **Volume Finale Beat:** Deliver an unforgettable final panel on Page ${totalPages} with a crisp "END OF VOLUME ${options.volumeNumber}" / "TO BE CONTINUED..." caption!`,
          ]
        : [
            `- Pause after **Page ${batch.end}** so I can inspect panel order and dialogue before we run Turn ${turnIndex + 1}.`,
          ]),
    ].join('\n');

    turns.push({
      turnIndex,
      totalTurns,
      label: `Turn ${turnIndex}: Illustrate ${rangeStr}`,
      pageRange: rangeStr,
      prompt: batchPrompt,
    });
  });

  return turns;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function extFromMime(mime: string, filename: string): string {
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';
  const dot = filename.lastIndexOf('.');
  return dot >= 0 ? filename.slice(dot + 1).toLowerCase() : 'png';
}

function safeSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'arckeeper-manga'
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

/**
 * Exports assembled Manga Cover + Pages as a standard .cbz (Comic Book ZIP) with ComicInfo.xml.
 * Opens cleanly in Mihon/Tachiyomi, Panels, YACReader, Calibre, and Kindle Comic Converter.
 */
export function exportMangaAsCbz(
  story: Story,
  pages: MangaUploadedPage[],
  options: { volumeNumber: number; readingDirection: MangaReadingDirection }
): void {
  const enc = new TextEncoder();
  const ordered = [
    ...pages.filter((p) => p.isCover),
    ...pages.filter((p) => !p.isCover),
  ];

  const comicInfoXml = `<?xml version="1.0" encoding="utf-8"?>
<ComicInfo xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <Title>${escapeXml(story.blueprint.title)} — Volume ${options.volumeNumber}</Title>
  <Series>${escapeXml(story.blueprint.title)}</Series>
  <Number>${options.volumeNumber}</Number>
  <Summary>${escapeXml(story.blueprint.premise)}</Summary>
  <Genre>${escapeXml(story.blueprint.genre)}</Genre>
  <Manga>${options.readingDirection === 'rtl' ? 'YesAndRightToLeft' : 'Yes'}</Manga>
  <PageCount>${ordered.length}</PageCount>
</ComicInfo>`;

  const entries: ZipEntry[] = [
    { name: 'ComicInfo.xml', data: enc.encode(comicInfoXml) },
    ...ordered.map((page, idx) => {
      const ext = extFromMime(page.mimeType, page.name);
      const prefix = String(idx).padStart(3, '0');
      const tag = page.isCover ? 'cover' : `page-${String(idx).padStart(2, '0')}`;
      return {
        name: `${prefix}-${tag}.${ext}`,
        data: page.bytes,
      };
    }),
  ];

  const zipBytes = buildStoredZip(entries);
  const ab = zipBytes.buffer.slice(
    zipBytes.byteOffset,
    zipBytes.byteOffset + zipBytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([ab], { type: 'application/vnd.comicbook+zip' });
  triggerDownload(blob, `${safeSlug(story.blueprint.title)}-vol${options.volumeNumber}.cbz`);
}

function buildMangaReaderHtml(
  story: Story,
  pages: MangaUploadedPage[],
  options: { volumeNumber: number; readingDirection: MangaReadingDirection; autoPrint: boolean }
): string {
  const ordered = [
    ...pages.filter((p) => p.isCover),
    ...pages.filter((p) => !p.isCover),
  ];
  const fullTitle = `${story.blueprint.title} — Volume ${options.volumeNumber}`;
  const pagesJson = JSON.stringify(
    ordered.map((p, i) => ({
      src: p.dataUrl,
      label: p.isCover ? 'Cover' : `Page ${i}`,
    }))
  );

  const printImages = ordered
    .map(
      (p, i) =>
        `<div class="print-sheet"><img src="${p.dataUrl}" alt="${
          p.isCover ? 'Cover' : `Page ${i}`
        }" /></div>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeXml(fullTitle)} — Manga Reader</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #f8fafc; min-height: 100vh; display: flex; flex-direction: column; }
    body.light { background: #faf9f6; color: #1e293b; }
    .bar { position: sticky; top: 0; z-index: 20; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 18px; background: rgba(15,23,42,0.92); backdrop-filter: blur(8px); border-bottom: 1px solid rgba(148,163,184,0.2); }
    body.light .bar { background: rgba(255,255,255,0.92); border-bottom-color: #e2e8f0; }
    .bar button { border: 1px solid rgba(148,163,184,0.35); background: transparent; color: inherit; border-radius: 8px; padding: 6px 11px; font-size: 12px; font-weight: 600; cursor: pointer; }
    .bar button:hover { background: rgba(99,102,241,0.2); }
    .stage { flex: 1; display: flex; align-items: center; justify-content: center; padding: 18px; gap: 8px; }
    .stage img { max-height: calc(100vh - 96px); max-width: 100%; border-radius: 10px; box-shadow: 0 20px 50px rgba(0,0,0,0.45); object-fit: contain; }
    .stage.spread img { max-width: 49%; }
    .print-only { display: none; }
    @media print {
      body { background: #fff !important; }
      .bar, .stage { display: none !important; }
      .print-only { display: block !important; }
      .print-sheet { page-break-after: always; display: flex; align-items: center; justify-content: center; width: 100vw; height: 100vh; }
      .print-sheet img { max-width: 100%; max-height: 100%; object-fit: contain; }
      @page { margin: 0; }
    }
  </style>
</head>
<body>
  <div class="bar">
    <div><strong>${escapeXml(fullTitle)}</strong> · <span id="counter"></span></div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;">
      <button onclick="prev()">◀ Prev</button>
      <button onclick="next()">Next ▶</button>
      <button onclick="toggleSpread()" id="spreadBtn">Spread: Off</button>
      <button onclick="toggleDir()" id="dirBtn">Flow: ${options.readingDirection.toUpperCase()}</button>
      <button onclick="document.body.classList.toggle('light')">Light/Dark</button>
      <button onclick="window.print()">Print / Save PDF</button>
    </div>
  </div>
  <div class="stage" id="stage"></div>
  <div class="print-only">${printImages}</div>
  <script>
    const PAGES = ${pagesJson};
    let idx = 0;
    let spread = false;
    let rtl = ${options.readingDirection === 'rtl'};

    function render() {
      const stage = document.getElementById('stage');
      stage.className = 'stage' + (spread ? ' spread' : '');
      const counter = document.getElementById('counter');
      if (!PAGES.length) { stage.innerHTML = '<p>No pages loaded.</p>'; return; }
      if (spread && idx > 0 && idx + 1 < PAGES.length) {
        const pair = rtl ? [PAGES[idx + 1], PAGES[idx]] : [PAGES[idx], PAGES[idx + 1]];
        stage.innerHTML = pair.map(p => '<img src="' + p.src + '" alt="' + p.label + '" />').join('');
        counter.textContent = PAGES[idx].label + '–' + PAGES[idx + 1].label + ' of ' + PAGES.length;
      } else {
        stage.innerHTML = '<img src="' + PAGES[idx].src + '" alt="' + PAGES[idx].label + '" />';
        counter.textContent = PAGES[idx].label + ' (' + (idx + 1) + ' / ' + PAGES.length + ')';
      }
    }
    function next() { const step = (spread && idx > 0) ? 2 : 1; idx = Math.min(PAGES.length - 1, idx + step); render(); }
    function prev() { const step = spread ? 2 : 1; idx = Math.max(0, idx - step); render(); }
    function toggleSpread() { spread = !spread; document.getElementById('spreadBtn').textContent = 'Spread: ' + (spread ? 'On' : 'Off'); render(); }
    function toggleDir() { rtl = !rtl; document.getElementById('dirBtn').textContent = 'Flow: ' + (rtl ? 'RTL' : 'LTR'); render(); }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') rtl ? prev() : next();
      if (e.key === 'ArrowLeft') rtl ? next() : prev();
    });
    render();
    ${options.autoPrint ? 'window.addEventListener("load", () => setTimeout(() => window.print(), 300));' : ''}
  </script>
</body>
</html>`;
}

export function exportMangaAsHtmlReader(
  story: Story,
  pages: MangaUploadedPage[],
  options: { volumeNumber: number; readingDirection: MangaReadingDirection }
): void {
  const html = buildMangaReaderHtml(story, pages, { ...options, autoPrint: false });
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerDownload(
    blob,
    `${safeSlug(story.blueprint.title)}-vol${options.volumeNumber}-manga-reader.html`
  );
}

export function openPrintableMangaPdf(
  story: Story,
  pages: MangaUploadedPage[],
  options: { volumeNumber: number; readingDirection: MangaReadingDirection }
): void {
  const html = buildMangaReaderHtml(story, pages, { ...options, autoPrint: true });
  const win = window.open('', '_blank');
  if (!win) {
    exportMangaAsHtmlReader(story, pages, options);
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
