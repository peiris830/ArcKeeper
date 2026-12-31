/**
 * Playable Interactive CYOA (.html) Game Exporter.
 * Converts CYOA Gamebook chapters (or branching book chapters / episodes) into a
 * single, self-contained, shareable clickable HTML game with d20 stat rolls,
 * live HP & inventory tracking, undo history, and unlockable endings.
 */

import { resolveMediaDataUrl } from '../storage/mediaVault';
import {
  calcD20Modifier,
  formatModifier,
  type BookChapter,
  type EpisodeRecord,
  type Story,
} from '../types/story';

export interface CyoaChoice {
  label: string;
  targetId: string;
  statCheck?: { stat: string; dc: number };
}

export interface CyoaNode {
  id: string;
  title: string;
  body: string;
  choices: CyoaChoice[];
  isEnding: boolean;
  endingTag?: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractStatCheck(text: string): { stat: string; dc: number } | undefined {
  const m = text.match(/\b(STR|DEX|CON|INT|WIS|CHA|LCK)\b[^0-9]{0,18}(?:DC\s*)(\d{1,2})/i);
  if (m) {
    return { stat: m[1].toUpperCase(), dc: Number(m[2]) };
  }
  const m2 = text.match(/(?:DC\s*)(\d{1,2})[^A-Za-z]{0,12}\b(STR|DEX|CON|INT|WIS|CHA|LCK)\b/i);
  if (m2) {
    return { stat: m2[2].toUpperCase(), dc: Number(m2[1]) };
  }
  return undefined;
}

/**
 * Parses numbered [Section N] / ### Section N / **Section N** CYOA blocks
 * OR falls back smoothly to chapter-by-chapter / branching route nodes.
 */
export function parseCyoaNodesFromStory(
  story: Story,
  chapters: BookChapter[],
  episodes: EpisodeRecord[]
): CyoaNode[] {
  const combinedCyoaText = chapters
    .map((c) => `## ${c.routeLabel ? `${c.routeLabel}: ` : ''}${c.title}\n\n${c.content}`)
    .join('\n\n');

  // 1. Detect explicit CYOA [Section N] / ### Section N markers
  const sectionRegex =
    /(?:^|\n)(?:#{1,4}\s*)?(?:\[|\*\*)?Section\s+(\d+)(?:\]|\*\*)?(?:\s*[:—–-]\s*([^\n\]]*))?/gi;
  const matches = [...combinedCyoaText.matchAll(sectionRegex)];

  if (matches.length >= 2) {
    const rawNodes: { num: string; title: string; rawBody: string }[] = [];
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      const num = m[1];
      const titleSuffix = (m[2] ?? '').replace(/[\]*]+$/g, '').trim();
      const start = (m.index ?? 0) + m[0].length;
      const end = i + 1 < matches.length ? (matches[i + 1].index ?? combinedCyoaText.length) : combinedCyoaText.length;
      rawNodes.push({
        num,
        title: titleSuffix ? `Section ${num}: ${titleSuffix}` : `Section ${num}`,
        rawBody: combinedCyoaText.slice(start, end).trim(),
      });
    }

    const validIds = new Set(rawNodes.map((n) => `sec-${n.num}`));

    return rawNodes.map((rn) => {
      const lines = rn.rawBody.split('\n');
      const proseLines: string[] = [];
      const choices: CyoaChoice[] = [];

      for (const line of lines) {
        const turnMatch = line.match(
          /(?:→|->|⇒|\bturn\s+to|\bgo\s+to|\bproceed\s+to)\s*(?:Section\s*)?(\d+)/i
        );
        if (turnMatch && validIds.has(`sec-${turnMatch[1]}`)) {
          const cleanLabel = line
            .replace(/^[-*•\d.)\s]+/, '')
            .replace(/\*\*/g, '')
            .trim();
          choices.push({
            label: cleanLabel || `Turn to Section ${turnMatch[1]}`,
            targetId: `sec-${turnMatch[1]}`,
            statCheck: extractStatCheck(line),
          });
        } else {
          proseLines.push(line);
        }
      }

      const body = proseLines.join('\n').trim();
      const endingHint = /ending|epilogue|the end|victory|defeat|finale/i.test(
        `${rn.title} ${body.slice(-160)}`
      );
      const isEnding = choices.length === 0 || endingHint;
      return {
        id: `sec-${rn.num}`,
        title: rn.title,
        body: body || rn.rawBody,
        choices,
        isEnding: choices.length === 0,
        endingTag: isEnding && choices.length === 0 ? rn.title : undefined,
      };
    });
  }

  // 2. Fallback: Convert Book Chapters (including Branching Paths / Alternate Endings!) into playable nodes
  if (chapters.length > 0) {
    const mainChapters = chapters.filter((c) => !c.routeLabel);
    const routeChapters = chapters.filter((c) => Boolean(c.routeLabel));
    const nodes: CyoaNode[] = [];

    mainChapters.forEach((ch, idx) => {
      const nextMain = mainChapters[idx + 1];
      const choices: CyoaChoice[] = [];

      if (nextMain) {
        choices.push({
          label: `Continue to Chapter ${nextMain.chapterNumber}: ${nextMain.title}`,
          targetId: nextMain.id,
        });
      } else if (routeChapters.length > 0) {
        for (const r of routeChapters) {
          choices.push({
            label: `Choose ${r.routeLabel}: ${r.title}`,
            targetId: r.id,
            statCheck: extractStatCheck(r.title + ' ' + (r.divergenceNote ?? '')),
          });
        }
      }

      nodes.push({
        id: ch.id,
        title: `${(ch.volumeNumber ?? 1) > 1 ? `Vol.${ch.volumeNumber} · ` : ''}Chapter ${ch.chapterNumber}: ${ch.title}`,
        body: ch.content,
        choices,
        isEnding: choices.length === 0,
        endingTag: choices.length === 0 ? ch.title : undefined,
      });
    });

    for (const r of routeChapters) {
      nodes.push({
        id: r.id,
        title: `${r.routeLabel}: ${r.title}`,
        body: r.content,
        choices: [],
        isEnding: true,
        endingTag: `${r.routeLabel}: ${r.title}`,
      });
    }

    return nodes;
  }

  // 3. Fallback: Episode Archive or Prologue
  const sortedEps = [...episodes].sort((a, b) => a.episodeNumber - b.episodeNumber);
  if (sortedEps.length > 0) {
    return sortedEps.map((ep, idx) => {
      const next = sortedEps[idx + 1];
      const bodyParts = [ep.summary, ...ep.savedExcerpts];
      if (ep.cliffhanger) bodyParts.push(`Cliffhanger: ${ep.cliffhanger}`);
      return {
        id: ep.id,
        title: `Episode ${ep.episodeNumber}: ${ep.title}`,
        body: bodyParts.filter(Boolean).join('\n\n'),
        choices: next
          ? [{ label: `Advance to Episode ${next.episodeNumber}: ${next.title}`, targetId: next.id }]
          : [],
        isEnding: !next,
        endingTag: !next ? `Episode ${ep.episodeNumber} Finale` : undefined,
      };
    });
  }

  return [
    {
      id: 'sec-1',
      title: story.sceneTitle || story.blueprint.title,
      body: story.blueprint.openingIntro,
      choices: [],
      isEnding: true,
      endingTag: 'Opening Chapter',
    },
  ];
}

export async function exportPlayableCyoaHtml(
  story: Story,
  chapters: BookChapter[],
  episodes: EpisodeRecord[]
): Promise<{ nodeCount: number; endingCount: number }> {
  const nodes = parseCyoaNodesFromStory(story, chapters, episodes);
  const coverDataUrl = await resolveMediaDataUrl(story.blueprint.coverImageUrl);
  const endingCount = nodes.filter((n) => n.isEnding).length;

  const gamePayload = {
    storyId: story.id,
    title: story.blueprint.title,
    genre: story.blueprint.genre,
    premise: story.blueprint.premise,
    coverDataUrl,
    protagonist: {
      name: story.protagonist.name,
      title: story.protagonist.title,
      level: story.protagonist.level,
      hp: story.protagonist.hud.hp,
      maxHp: story.protagonist.hud.maxHp,
      energyLabel: story.protagonist.hud.energyLabel,
      energyValue: story.protagonist.hud.energyValue,
      stats: Object.entries(story.protagonist.stats).map(([k, v]) => ({
        key: k,
        score: v,
        mod: calcD20Modifier(v),
        modLabel: formatModifier(calcD20Modifier(v)),
      })),
      inventory: story.protagonist.inventory.map((i) => `${i.name}${i.quantity > 1 ? ` x${i.quantity}` : ''}`),
    },
    nodes,
  };

  // Escape </script> safely inside inline JSON payload
  const safeJson = JSON.stringify(gamePayload).replace(/<\/script/gi, '<\\/script');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(story.blueprint.title)} — Playable CYOA Game</title>
  <style>
    :root { --bg: #faf9f6; --card: #ffffff; --soft: #f5f3ef; --ink: #1e293b; --muted: #64748b; --accent: #4f46e5; --border: #e7e5e4; }
    body.sepia { --bg: #efe6d5; --card: #fbf6ea; --soft: #f3ead7; --ink: #2c2219; --muted: #786550; --border: #dfd2ba; }
    body.dark { --bg: #0b1120; --card: #131c31; --soft: #0f172a; --ink: #e2e8f0; --muted: #94a3b8; --accent: #818cf8; --border: #263449; }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--ink); font-family: system-ui, -apple-system, sans-serif; min-height: 100vh; }
    .topbar { position: sticky; top: 0; z-index: 20; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 10px 18px; background: var(--card); border-bottom: 1px solid var(--border); }
    .topbar button { border: 1px solid var(--border); background: var(--soft); color: var(--ink); border-radius: 10px; padding: 6px 11px; font-size: 12px; font-weight: 600; cursor: pointer; }
    .topbar button:hover { border-color: var(--accent); }
    .shell { max-width: 1040px; margin: 24px auto 60px; padding: 0 14px; display: grid; gap: 18px; grid-template-columns: 1fr; }
    @media (min-width: 860px) { .shell { grid-template-columns: 280px 1fr; align-items: start; } }
    .panel { background: var(--card); border: 1px solid var(--border); border-radius: 22px; padding: 20px; box-shadow: 0 10px 28px rgba(15,23,42,0.05); }
    .hud-title { font-size: 14px; font-weight: 800; margin: 0 0 2px; }
    .muted { color: var(--muted); font-size: 12px; }
    .hp-bar { height: 9px; background: var(--soft); border-radius: 99px; overflow: hidden; margin: 6px 0 8px; }
    .hp-fill { height: 100%; background: linear-gradient(90deg, #f43f5e, #fb7185); transition: width 0.25s; }
    .stat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 10px; }
    .stat-btn { border: 1px solid var(--border); background: var(--soft); color: var(--ink); border-radius: 12px; padding: 7px 4px; text-align: center; cursor: pointer; transition: transform 0.12s, border-color 0.12s; }
    .stat-btn:hover { border-color: var(--accent); transform: translateY(-1px); }
    .stat-key { font-size: 10px; font-weight: 700; color: var(--muted); display: block; }
    .stat-val { font-size: 13px; font-weight: 800; }
    .dice-log { margin-top: 10px; padding: 9px 11px; border-radius: 12px; background: var(--soft); border: 1px solid var(--border); font-size: 12px; min-height: 38px; }
    .cover { max-width: 240px; width: 100%; border-radius: 14px; display: block; margin: 0 auto 18px; box-shadow: 0 12px 26px rgba(0,0,0,0.18); }
    .node-title { font-size: 24px; font-weight: 800; margin: 0 0 14px; line-height: 1.25; }
    .prose { font-family: Georgia, "Times New Roman", serif; font-size: 17px; line-height: 1.82; }
    .prose p { margin: 0 0 1em; }
    .choices { margin-top: 24px; display: flex; flex-direction: column; gap: 10px; border-top: 1px solid var(--border); padding-top: 18px; }
    .choice-btn { width: 100%; text-align: left; border: 1px solid var(--border); background: var(--soft); color: var(--ink); border-radius: 16px; padding: 14px 16px; font-size: 14px; font-weight: 700; cursor: pointer; transition: all 0.15s; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .choice-btn:hover { border-color: var(--accent); background: var(--accent); color: #ffffff; transform: translateX(3px); }
    .dc-pill { font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 99px; background: rgba(79,70,229,0.14); color: var(--accent); flex-shrink: 0; }
    .choice-btn:hover .dc-pill { background: rgba(255,255,255,0.22); color: #ffffff; }
    .ending-banner { margin-top: 22px; padding: 18px; border-radius: 18px; border: 1px solid var(--accent); background: rgba(79,70,229,0.08); text-align: center; }
    .pill { display: inline-block; font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 99px; background: var(--soft); border: 1px solid var(--border); margin: 2px; }
  </style>
</head>
<body>
  <header class="topbar">
    <div>
      <strong>${escapeHtml(story.blueprint.title)}</strong>
      <span class="muted" id="endingsBadge" style="margin-left:8px;"></span>
    </div>
    <div style="display:flex; gap:6px; flex-wrap:wrap;">
      <button onclick="goBack()">← Back</button>
      <button onclick="restartGame()">Restart</button>
      <button onclick="document.body.className=''">Light</button>
      <button onclick="document.body.className='sepia'">Sepia</button>
      <button onclick="document.body.className='dark'">Dark</button>
    </div>
  </header>

  <main class="shell">
    <aside class="panel">
      <div class="hud-title" id="heroName"></div>
      <div class="muted" id="heroMeta"></div>

      <div style="margin-top:14px; display:flex; justify-content:space-between; align-items:center; font-size:12px; font-weight:700;">
        <span id="hpLabel"></span>
        <span>
          <button onclick="adjHp(-10)" style="border:1px solid var(--border);background:var(--soft);color:var(--ink);border-radius:6px;padding:1px 6px;cursor:pointer;">-10</button>
          <button onclick="adjHp(10)" style="border:1px solid var(--border);background:var(--soft);color:var(--ink);border-radius:6px;padding:1px 6px;cursor:pointer;">+10</button>
        </span>
      </div>
      <div class="hp-bar"><div class="hp-fill" id="hpFill"></div></div>

      <div style="margin-top:12px; font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:var(--muted);">
        Click Any Stat to Roll d20
      </div>
      <div class="stat-grid" id="statGrid"></div>
      <div class="dice-log" id="diceLog">Tap any stat above to roll 1d20 + modifier.</div>

      <div style="margin-top:14px;">
        <div style="font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:var(--muted); margin-bottom:6px;">
          Inventory
        </div>
        <div id="invList"></div>
      </div>

      <div style="margin-top:14px;">
        <div style="font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:var(--muted); margin-bottom:4px;">
          Journey Trail
        </div>
        <div class="muted" id="trailText"></div>
      </div>
    </aside>

    <section class="panel" id="stage"></section>
  </main>

  <script>
    const GAME = ${safeJson};
    const STORAGE_KEY = 'arckeeper_cyoa_' + GAME.storyId;
    let state = {
      currentId: GAME.nodes[0]?.id || '',
      history: [],
      hp: GAME.protagonist.hp,
      unlockedEndings: []
    };

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && saved.unlockedEndings) state.unlockedEndings = saved.unlockedEndings;
    } catch {}

    function persist() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ unlockedEndings: state.unlockedEndings })); } catch {}
    }

    function adjHp(delta) {
      state.hp = Math.max(0, Math.min(GAME.protagonist.maxHp, state.hp + delta));
      renderHud();
    }

    function rollStat(statKey, dc) {
      const st = GAME.protagonist.stats.find(s => s.key === statKey) || { key: statKey, mod: 0, modLabel: '+0' };
      const d20 = Math.floor(Math.random() * 20) + 1;
      const total = d20 + st.mod;
      let verdict = '';
      if (d20 === 20) verdict = ' · NAT 20 CRITICAL!';
      else if (d20 === 1) verdict = ' · NAT 1 TWIST!';
      else if (dc) verdict = total >= dc ? ' · SUCCESS (beat DC ' + dc + ')' : ' · FAILED (DC ' + dc + ')';
      document.getElementById('diceLog').innerHTML =
        '<strong>' + st.key + ' Roll:</strong> d20(' + d20 + ') ' + st.modLabel + ' = <strong>' + total + '</strong>' + verdict;
      return total;
    }

    function goTo(id, statCheck) {
      if (statCheck) rollStat(statCheck.stat, statCheck.dc);
      state.history.push(state.currentId);
      state.currentId = id;
      renderAll();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function goBack() {
      if (!state.history.length) return;
      state.currentId = state.history.pop();
      renderAll();
    }

    function restartGame() {
      state.currentId = GAME.nodes[0]?.id || '';
      state.history = [];
      state.hp = GAME.protagonist.hp;
      renderAll();
    }

    function renderHud() {
      document.getElementById('heroName').textContent = GAME.protagonist.name;
      document.getElementById('heroMeta').textContent = GAME.protagonist.title + ' · Lv.' + GAME.protagonist.level;
      document.getElementById('hpLabel').textContent = 'HP ' + state.hp + ' / ' + GAME.protagonist.maxHp;
      document.getElementById('hpFill').style.width = Math.round((state.hp / Math.max(1, GAME.protagonist.maxHp)) * 100) + '%';

      const totalEndings = GAME.nodes.filter(n => n.isEnding).length;
      document.getElementById('endingsBadge').textContent =
        'Endings Unlocked: ' + state.unlockedEndings.length + ' / ' + Math.max(1, totalEndings);

      const grid = document.getElementById('statGrid');
      grid.innerHTML = '';
      GAME.protagonist.stats.forEach(s => {
        const btn = document.createElement('button');
        btn.className = 'stat-btn';
        btn.innerHTML = '<span class="stat-key">' + s.key + '</span><span class="stat-val">' + s.score + ' (' + s.modLabel + ')</span>';
        btn.onclick = () => rollStat(s.key);
        grid.appendChild(btn);
      });

      const invEl = document.getElementById('invList');
      invEl.innerHTML = GAME.protagonist.inventory.length
        ? GAME.protagonist.inventory.map(i => '<span class="pill">' + i + '</span>').join('')
        : '<span class="muted">No items carried</span>';

      document.getElementById('trailText').textContent = 'Step ' + (state.history.length + 1) + ' of your run';
    }

    function renderStage() {
      const node = GAME.nodes.find(n => n.id === state.currentId) || GAME.nodes[0];
      const stage = document.getElementById('stage');
      if (!node) return;

      if (node.isEnding && !state.unlockedEndings.includes(node.id)) {
        state.unlockedEndings.push(node.id);
        persist();
      }

      const showCover = state.history.length === 0 && GAME.coverDataUrl;
      const paras = node.body.replace(/\\r\\n/g, '\\n').split(/\\n{2,}/).filter(Boolean)
        .map(p => '<p>' + p.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/\\n/g,'<br/>') + '</p>').join('');

      stage.innerHTML =
        (showCover ? '<img class="cover" src="' + GAME.coverDataUrl + '" alt="Cover"/>' : '') +
        '<h1 class="node-title">' + node.title.replace(/&/g,'&amp;').replace(/</g,'&lt;') + '</h1>' +
        '<div class="prose">' + paras + '</div>';

      if (node.choices && node.choices.length > 0) {
        const box = document.createElement('div');
        box.className = 'choices';
        node.choices.forEach(c => {
          const btn = document.createElement('button');
          btn.className = 'choice-btn';
          btn.innerHTML = '<span>' + c.label.replace(/&/g,'&amp;').replace(/</g,'&lt;') + '</span>' +
            (c.statCheck ? '<span class="dc-pill">d20 ' + c.statCheck.stat + ' DC ' + c.statCheck.dc + '</span>' : '<span>→</span>');
          btn.onclick = () => goTo(c.targetId, c.statCheck);
          box.appendChild(btn);
        });
        stage.appendChild(box);
      } else {
        const end = document.createElement('div');
        end.className = 'ending-banner';
        end.innerHTML = '<strong>Ending Reached: ' + (node.endingTag || node.title) + '</strong><p class="muted" style="margin:6px 0 12px;">Play again to explore alternate paths and unlock every ending!</p>';
        const replay = document.createElement('button');
        replay.textContent = 'Play Again From Start';
        replay.style.cssText = 'background:var(--accent);color:#fff;border:0;border-radius:12px;padding:10px 18px;font-weight:700;cursor:pointer;';
        replay.onclick = restartGame;
        end.appendChild(replay);
        stage.appendChild(end);
      }
    }

    function renderAll() { renderStage(); renderHud(); }
    renderAll();
  </script>
</body>
</html>`;

  const slug =
    story.blueprint.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'arckeeper-cyoa';
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}-playable-cyoa.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return { nodeCount: nodes.length, endingCount };
}
