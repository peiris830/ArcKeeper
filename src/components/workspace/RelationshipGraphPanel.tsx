import {
  Eye,
  EyeOff,
  Flag,
  HeartHandshake,
  Lock,
  Network,
  Sparkles,
  UserCircle2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  getAffinityTier,
  type CharacterRelation,
  type FactionReputation,
  type Story,
} from '../../types/story';

interface RelationshipGraphPanelProps {
  story: Story;
  resolveMediaSrc?: (ref?: string | null) => string | null;
  onUpdateCharacter: (id: string, patch: Partial<CharacterRelation>) => void;
  onUpdateFaction: (id: string, patch: Partial<FactionReputation>) => void;
  onJumpToCharacterCards: () => void;
}

type LayoutMode = 'affinity-rings' | 'faction-clusters';
type AffinityFilter = 'all' | 'allies' | 'neutral' | 'rivals';

interface PositionedNode {
  kind: 'character' | 'faction';
  id: string;
  x: number;
  y: number;
  label: string;
  sublabel: string;
  score: number;
  factionName: string;
  hasSecret?: boolean;
}

function getEdgeStroke(affinity: number): { color: string; dashed: boolean; width: number } {
  if (affinity >= 85) return { color: '#ec4899', dashed: false, width: 3.2 };
  if (affinity >= 60) return { color: '#6366f1', dashed: false, width: 2.6 };
  if (affinity >= 20) return { color: '#0ea5e9', dashed: false, width: 2.2 };
  if (affinity > -20) return { color: '#94a3b8', dashed: true, width: 1.6 };
  if (affinity > -60) return { color: '#f97316', dashed: false, width: 2.2 };
  return { color: '#e11d48', dashed: false, width: 2.8 };
}

function getNodeFill(affinity: number): string {
  if (affinity >= 85) return '#fdf2f8';
  if (affinity >= 60) return '#eef2ff';
  if (affinity >= 20) return '#f0f9ff';
  if (affinity > -20) return '#f8fafc';
  if (affinity > -60) return '#fff7ed';
  return '#fff1f2';
}

export function RelationshipGraphPanel({
  story,
  resolveMediaSrc,
  onUpdateCharacter,
  onUpdateFaction,
  onJumpToCharacterCards,
}: RelationshipGraphPanelProps) {
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('affinity-rings');
  const [filter, setFilter] = useState<AffinityFilter>('all');
  const [showFactionLinks, setShowFactionLinks] = useState(true);
  const [showFactions, setShowFactions] = useState(true);
  const [selected, setSelected] = useState<{ kind: 'character' | 'faction'; id: string } | null>(
    () => (story.characters[0] ? { kind: 'character', id: story.characters[0].id } : null)
  );
  const [revealSecret, setRevealSecret] = useState(false);

  const visibleCharacters = useMemo(() => {
    return story.characters.filter((c) => {
      if (filter === 'allies') return c.affinity >= 20;
      if (filter === 'neutral') return c.affinity > -20 && c.affinity < 20;
      if (filter === 'rivals') return c.affinity <= -20;
      return true;
    });
  }, [story.characters, filter]);

  const W = 820;
  const H = 520;
  const CX = W / 2;
  const CY = H / 2;

  const { charNodes, factionNodes, sharedFactionEdges } = useMemo(() => {
    const cNodes: PositionedNode[] = [];
    const fNodes: PositionedNode[] = [];

    if (layoutMode === 'affinity-rings') {
      // Group characters into 3 rings: Inner (Close/Devoted >=60), Mid (Friendly/Neutral -19..59), Outer (Wary/Hostile <=-20)
      const inner = visibleCharacters.filter((c) => c.affinity >= 60);
      const mid = visibleCharacters.filter((c) => c.affinity > -20 && c.affinity < 60);
      const outer = visibleCharacters.filter((c) => c.affinity <= -20);

      const placeRing = (list: CharacterRelation[], rx: number, ry: number, angleOffset: number) => {
        const count = list.length;
        list.forEach((ch, idx) => {
          const angle = angleOffset + (idx / Math.max(1, count)) * Math.PI * 2;
          cNodes.push({
            kind: 'character',
            id: ch.id,
            x: CX + Math.cos(angle) * rx,
            y: CY + Math.sin(angle) * ry,
            label: ch.name,
            sublabel: ch.role,
            score: ch.affinity,
            factionName: ch.faction,
            hasSecret: Boolean(ch.secret?.trim()),
          });
        });
      };

      placeRing(inner, 145, 108, -Math.PI / 2);
      placeRing(mid, 250, 175, -Math.PI / 2 + 0.45);
      placeRing(outer, 335, 215, -Math.PI / 2 + 0.9);
    } else {
      // Group by faction sectors around protagonist
      const grouped = new Map<string, CharacterRelation[]>();
      for (const ch of visibleCharacters) {
        const key = (ch.faction || 'Unaffiliated').trim() || 'Unaffiliated';
        const arr = grouped.get(key) ?? [];
        arr.push(ch);
        grouped.set(key, arr);
      }

      const sectorKeys = [...grouped.keys()];
      const sectorCount = Math.max(1, sectorKeys.length);

      sectorKeys.forEach((facName, sIdx) => {
        const members = grouped.get(facName) ?? [];
        const baseAngle = -Math.PI / 2 + (sIdx / sectorCount) * Math.PI * 2;
        const spread = Math.min(0.62, (Math.PI * 1.45) / Math.max(sectorCount, 2));

        members.forEach((ch, mIdx) => {
          const offset =
            members.length === 1
              ? 0
              : ((mIdx / (members.length - 1)) - 0.5) * spread;
          const angle = baseAngle + offset;
          const distFactor = ch.affinity >= 60 ? 0.68 : ch.affinity <= -20 ? 1.05 : 0.86;
          cNodes.push({
            kind: 'character',
            id: ch.id,
            x: CX + Math.cos(angle) * 285 * distFactor,
            y: CY + Math.sin(angle) * 195 * distFactor,
            label: ch.name,
            sublabel: ch.role,
            score: ch.affinity,
            factionName: ch.faction,
            hasSecret: Boolean(ch.secret?.trim()),
          });
        });
      });
    }

    // Place faction badges along top/bottom rim if enabled
    if (showFactions && story.factions.length > 0) {
      story.factions.forEach((fac, idx) => {
        const angle = -Math.PI * 0.78 + (idx / Math.max(1, story.factions.length)) * Math.PI * 2;
        fNodes.push({
          kind: 'faction',
          id: fac.id,
          x: CX + Math.cos(angle) * 352,
          y: CY + Math.sin(angle) * 222,
          label: fac.name,
          sublabel: fac.stance,
          score: fac.reputation,
          factionName: fac.name,
        });
      });
    }

    // Shared-faction dashed edges between NPCs
    const shared: { from: PositionedNode; to: PositionedNode; faction: string }[] = [];
    if (showFactionLinks) {
      for (let i = 0; i < cNodes.length; i++) {
        for (let j = i + 1; j < cNodes.length; j++) {
          const a = cNodes[i];
          const b = cNodes[j];
          const fa = a.factionName.trim().toLowerCase();
          if (fa && fa !== 'unaffiliated' && fa !== 'independent' && fa === b.factionName.trim().toLowerCase()) {
            shared.push({ from: a, to: b, faction: a.factionName });
          }
        }
      }
    }

    return { charNodes: cNodes, factionNodes: fNodes, sharedFactionEdges: shared };
  }, [layoutMode, visibleCharacters, showFactions, showFactionLinks, story.factions]);

  const selectedCharacter =
    selected?.kind === 'character'
      ? story.characters.find((c) => c.id === selected.id) ?? null
      : null;

  const selectedFaction =
    selected?.kind === 'faction'
      ? story.factions.find((f) => f.id === selected.id) ?? null
      : null;

  const initials = (name: string) =>
    name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?';

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Network className="h-4 w-4 text-indigo-600" />
            Layout:
          </span>
          {(
            [
              { id: 'affinity-rings', label: 'Affinity Rings' },
              { id: 'faction-clusters', label: 'Faction Clusters' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setLayoutMode(mode.id)}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                layoutMode === mode.id
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-stone-100 text-slate-600 hover:bg-stone-200'
              }`}
            >
              {mode.label}
            </button>
          ))}

          <span className="mx-1 hidden h-4 w-px bg-stone-200 sm:inline-block" />

          {(
            [
              { id: 'all', label: `All (${story.characters.length})` },
              {
                id: 'allies',
                label: `Allies (${story.characters.filter((c) => c.affinity >= 20).length})`,
              },
              {
                id: 'neutral',
                label: `Neutral (${story.characters.filter((c) => c.affinity > -20 && c.affinity < 20).length})`,
              },
              {
                id: 'rivals',
                label: `Rivals (${story.characters.filter((c) => c.affinity <= -20).length})`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                filter === f.id
                  ? 'bg-slate-900 text-white'
                  : 'border border-stone-200 bg-[#FAF9F6] text-slate-600 hover:bg-stone-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={showFactionLinks}
              onChange={(e) => setShowFactionLinks(e.target.checked)}
              className="accent-indigo-600"
            />
            Shared-Faction Ties
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={showFactions}
              onChange={(e) => setShowFactions(e.target.checked)}
              className="accent-indigo-600"
            />
            Faction Nodes
          </label>
        </div>
      </div>

      {/* Graph + Inspector Grid */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Interactive SVG Canvas */}
        <div className="relative overflow-hidden rounded-3xl border border-stone-200 bg-white p-3 shadow-2xs lg:col-span-8">
          {story.characters.length === 0 && story.factions.length === 0 ? (
            <div className="flex h-80 flex-col items-center justify-center text-center text-sm text-slate-500">
              <HeartHandshake className="mb-2 h-8 w-8 text-indigo-300" />
              Add characters or factions (or import a `/save`) to visualize your cast web!
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="h-auto w-full select-none"
              role="img"
              aria-label="Interactive character relationship and faction graph"
            >
              <defs>
                <radialGradient id="protagGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft Background Guide Rings (Affinity Ring Mode) */}
              {layoutMode === 'affinity-rings' && (
                <g opacity="0.55">
                  <ellipse
                    cx={CX}
                    cy={CY}
                    rx={145}
                    ry={108}
                    fill="none"
                    stroke="#c7d2fe"
                    strokeDasharray="4 5"
                    strokeWidth="1.2"
                  />
                  <ellipse
                    cx={CX}
                    cy={CY}
                    rx={250}
                    ry={175}
                    fill="none"
                    stroke="#e2e8f0"
                    strokeDasharray="4 6"
                    strokeWidth="1.2"
                  />
                  <ellipse
                    cx={CX}
                    cy={CY}
                    rx={335}
                    ry={215}
                    fill="none"
                    stroke="#fecdd3"
                    strokeDasharray="4 6"
                    strokeWidth="1.1"
                  />
                  <text x={CX} y={CY - 114} textAnchor="middle" fontSize="9.5" fill="#6366f1" fontWeight="700">
                    INNER CIRCLE (+60 to +100)
                  </text>
                  <text x={CX} y={CY - 181} textAnchor="middle" fontSize="9.5" fill="#64748b" fontWeight="600">
                    ALLIES &amp; NEUTRAL
                  </text>
                  <text x={CX} y={CY - 221} textAnchor="middle" fontSize="9.5" fill="#e11d48" fontWeight="600">
                    RIVALS &amp; HOSTILES (-20 to -100)
                  </text>
                </g>
              )}

              {/* Protagonist Aura */}
              <circle cx={CX} cy={CY} r={76} fill="url(#protagGlow)" />

              {/* Shared-Faction Ties between NPCs */}
              {sharedFactionEdges.map((edge, i) => (
                <line
                  key={`sf-${i}`}
                  x1={edge.from.x}
                  y1={edge.from.y}
                  x2={edge.to.x}
                  y2={edge.to.y}
                  stroke="#38bdf8"
                  strokeWidth="1.3"
                  strokeDasharray="3 4"
                  opacity="0.45"
                />
              ))}

              {/* Protagonist -> Character Affinity Edges */}
              {charNodes.map((node) => {
                const style = getEdgeStroke(node.score);
                const isSelected = selected?.kind === 'character' && selected.id === node.id;
                const midX = (CX + node.x) / 2;
                const midY = (CY + node.y) / 2;
                return (
                  <g key={`edge-${node.id}`}>
                    <line
                      x1={CX}
                      y1={CY}
                      x2={node.x}
                      y2={node.y}
                      stroke={style.color}
                      strokeWidth={isSelected ? style.width + 1.5 : style.width}
                      strokeDasharray={style.dashed ? '5 4' : undefined}
                      opacity={selected && !isSelected ? 0.35 : 0.85}
                    />
                    <g transform={`translate(${midX}, ${midY})`}>
                      <rect
                        x={-18}
                        y={-9}
                        width={36}
                        height={18}
                        rx={9}
                        fill="#ffffff"
                        stroke={style.color}
                        strokeWidth="1.2"
                      />
                      <text
                        x={0}
                        y={3.5}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="700"
                        fill={style.color}
                      >
                        {node.score > 0 ? `+${node.score}` : node.score}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Faction Nodes + Links to matching NPCs */}
              {factionNodes.map((fNode) => {
                const isSel = selected?.kind === 'faction' && selected.id === fNode.id;
                const stroke =
                  fNode.score < -15 ? '#e11d48' : fNode.score > 25 ? '#10b981' : '#0ea5e9';
                const members = charNodes.filter(
                  (cn) => cn.factionName.trim().toLowerCase() === fNode.label.trim().toLowerCase()
                );

                return (
                  <g key={`fac-${fNode.id}`}>
                    {members.map((m) => (
                      <line
                        key={`fm-${fNode.id}-${m.id}`}
                        x1={fNode.x}
                        y1={fNode.y}
                        x2={m.x}
                        y2={m.y}
                        stroke={stroke}
                        strokeWidth="1.2"
                        strokeDasharray="2 4"
                        opacity={isSel ? 0.85 : 0.35}
                      />
                    ))}
                    <g
                      transform={`translate(${fNode.x}, ${fNode.y})`}
                      className="cursor-pointer"
                      onClick={() => {
                        setSelected({ kind: 'faction', id: fNode.id });
                        setRevealSecret(false);
                      }}
                    >
                      <rect
                        x={-54}
                        y={-18}
                        width={108}
                        height={36}
                        rx={12}
                        fill="#ffffff"
                        stroke={stroke}
                        strokeWidth={isSel ? 2.8 : 1.6}
                      />
                      <text
                        x={0}
                        y={-2}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#0f172a"
                      >
                        {fNode.label.length > 15 ? `${fNode.label.slice(0, 14)}…` : fNode.label}
                      </text>
                      <text
                        x={0}
                        y={11}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="600"
                        fill={stroke}
                      >
                        Rep {fNode.score > 0 ? `+${fNode.score}` : fNode.score}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Character Nodes */}
              {charNodes.map((node) => {
                const edgeStyle = getEdgeStroke(node.score);
                const isSel = selected?.kind === 'character' && selected.id === node.id;
                const charObj = story.characters.find((c) => c.id === node.id);
                const portraitSrc = resolveMediaSrc?.(charObj?.avatarUrl) ?? null;
                const clipId = `clip-char-${node.id}`;
                return (
                  <g
                    key={`node-${node.id}`}
                    transform={`translate(${node.x}, ${node.y})`}
                    className="cursor-pointer"
                    onClick={() => {
                      setSelected({ kind: 'character', id: node.id });
                      setRevealSecret(false);
                    }}
                  >
                    {portraitSrc && (
                      <defs>
                        <clipPath id={clipId}>
                          <circle cx={0} cy={0} r={24} />
                        </clipPath>
                      </defs>
                    )}
                    {isSel && (
                      <circle
                        r={33}
                        fill="none"
                        stroke={edgeStyle.color}
                        strokeWidth="2.2"
                        strokeDasharray="4 3"
                        opacity="0.85"
                      />
                    )}
                    <circle
                      r={26}
                      fill={getNodeFill(node.score)}
                      stroke={edgeStyle.color}
                      strokeWidth={isSel ? 3 : 2}
                    />
                    {portraitSrc ? (
                      <image
                        href={portraitSrc}
                        x={-24}
                        y={-24}
                        width={48}
                        height={48}
                        preserveAspectRatio="xMidYMid slice"
                        clipPath={`url(#${clipId})`}
                      />
                    ) : (
                      <text
                        x={0}
                        y={4}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="800"
                        fill="#0f172a"
                      >
                        {initials(node.label)}
                      </text>
                    )}
                    {node.hasSecret && (
                      <g transform="translate(18, -18)">
                        <circle r={8} fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
                        <text x={0} y={3} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#ffffff">
                          !
                        </text>
                      </g>
                    )}
                    <rect
                      x={-58}
                      y={31}
                      width={116}
                      height={22}
                      rx={8}
                      fill="#ffffff"
                      stroke="#e2e8f0"
                      strokeWidth="1"
                    />
                    <text
                      x={0}
                      y={45}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill="#1e293b"
                    >
                      {node.label.length > 16 ? `${node.label.slice(0, 15)}…` : node.label}
                    </text>
                  </g>
                );
              })}

              {/* Center Protagonist Hub */}
              <g transform={`translate(${CX}, ${CY})`}>
                <circle r={38} fill="#4f46e5" stroke="#ffffff" strokeWidth="3.5" />
                <text x={0} y={-2} textAnchor="middle" fontSize="13" fontWeight="800" fill="#ffffff">
                  {initials(story.protagonist.name)}
                </text>
                <text x={0} y={13} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#e0e7ff">
                  LV.{story.protagonist.level}
                </text>
                <rect
                  x={-68}
                  y={44}
                  width={136}
                  height={22}
                  rx={10}
                  fill="#312e81"
                />
                <text x={0} y={58} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">
                  {story.protagonist.name.length > 18
                    ? `${story.protagonist.name.slice(0, 17)}…`
                    : story.protagonist.name}
                </text>
              </g>
            </svg>
          )}

          {/* Legend */}
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3 border-t border-stone-100 pt-2.5 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-pink-500" /> Devoted (+85+)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Close (+60+)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> Allied (+20+)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> Neutral
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> Wary
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Nemesis
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold text-white">
                !
              </span>
              Has GM Secret
            </span>
          </div>
        </div>

        {/* Interactive Node Inspector Sidebar */}
        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs lg:col-span-4">
          {selectedCharacter ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                    <UserCircle2 className="h-3 w-3" />
                    Character Node
                  </span>
                  <h3 className="mt-1.5 font-display text-lg font-extrabold text-slate-900">
                    {selectedCharacter.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedCharacter.role} · {selectedCharacter.faction}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onJumpToCharacterCards}
                  className="rounded-xl border border-stone-200 bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50"
                >
                  Edit Full Card
                </button>
              </div>

              {/* Live Affinity Adjuster */}
              {(() => {
                const tier = getAffinityTier(selectedCharacter.affinity);
                return (
                  <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tier.badgeClass}`}
                      >
                        {tier.label}
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-800">
                        {selectedCharacter.affinity > 0
                          ? `+${selectedCharacter.affinity}`
                          : selectedCharacter.affinity}{' '}
                        / 100
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={selectedCharacter.affinity}
                      onChange={(e) =>
                        onUpdateCharacter(selectedCharacter.id, {
                          affinity: Number(e.target.value),
                        })
                      }
                      className="mt-2.5 w-full accent-indigo-600"
                    />
                    <p className="mt-1 text-[10px] text-slate-400">
                      Drag slider to update affinity &amp; watch the graph live!
                    </p>
                  </div>
                );
              })()}

              <div className="space-y-2 text-xs text-slate-700">
                {selectedCharacter.archetype && (
                  <div>
                    <strong className="text-slate-500">Archetype:</strong>{' '}
                    {selectedCharacter.archetype}
                  </div>
                )}
                <div>
                  <strong className="text-slate-500">Status:</strong> {selectedCharacter.status}
                </div>
                {selectedCharacter.speechStyle && (
                  <div>
                    <strong className="text-slate-500">Speech Style:</strong>{' '}
                    {selectedCharacter.speechStyle}
                  </div>
                )}
                {selectedCharacter.notes && (
                  <p className="rounded-xl bg-[#FAF9F6] p-2.5 leading-relaxed text-slate-600">
                    {selectedCharacter.notes}
                  </p>
                )}
              </div>

              {selectedCharacter.secret && (
                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800">
                      <Lock className="h-3 w-3" /> Hidden GM Secret
                    </span>
                    <button
                      type="button"
                      onClick={() => setRevealSecret((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:underline"
                    >
                      {revealSecret ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      {revealSecret ? 'Hide' : 'Reveal'}
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-700">
                    {revealSecret ? selectedCharacter.secret : '•••••••••••••••••••••••• (click Reveal)'}
                  </p>
                </div>
              )}

              {(selectedCharacter.memories ?? []).length > 0 && (
                <div>
                  <div className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700">
                    <Sparkles className="h-3 w-3" /> Personal Memories About You
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {(selectedCharacter.memories ?? []).map((m, idx) => (
                      <li key={idx} className="rounded-lg bg-indigo-50/50 px-2.5 py-1.5">
                        • {m}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : selectedFaction ? (
            <div className="space-y-4">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold text-sky-700">
                  <Flag className="h-3 w-3" />
                  Faction Node
                </span>
                <h3 className="mt-1.5 font-display text-lg font-extrabold text-slate-900">
                  {selectedFaction.name}
                </h3>
                <p className="text-xs font-semibold text-sky-700">{selectedFaction.stance}</p>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-[#FAF9F6] p-3.5">
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <span>Faction Reputation</span>
                  <span className="font-mono">
                    {selectedFaction.reputation > 0
                      ? `+${selectedFaction.reputation}`
                      : selectedFaction.reputation}
                  </span>
                </div>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={selectedFaction.reputation}
                  onChange={(e) =>
                    onUpdateFaction(selectedFaction.id, {
                      reputation: Number(e.target.value),
                    })
                  }
                  className="mt-2.5 w-full accent-sky-600"
                />
              </div>

              {selectedFaction.notes && (
                <p className="rounded-xl bg-[#FAF9F6] p-3 text-xs leading-relaxed text-slate-600">
                  {selectedFaction.notes}
                </p>
              )}

              <div>
                <div className="mb-1.5 text-[11px] font-bold text-slate-500">
                  Known Members in Cast
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {story.characters
                    .filter(
                      (c) =>
                        c.faction.trim().toLowerCase() ===
                        selectedFaction.name.trim().toLowerCase()
                    )
                    .map((member) => (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => setSelected({ kind: 'character', id: member.id })}
                        className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-600 hover:text-white"
                      >
                        {member.name}
                      </button>
                    ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center text-xs text-slate-500">
              <Network className="mb-2 h-6 w-6 text-indigo-300" />
              Click any character or faction node on the graph to inspect relationships, memories,
              and live affinity sliders.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
