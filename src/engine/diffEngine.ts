import type { DiffItem, SaveSnapshot, SnapshotDiff } from '../types/snapshot';
import type { EpisodeRecord, Story } from '../types/story';

function itemName(entry: string | { name: string }): string {
  return typeof entry === 'string' ? entry.trim() : entry.name.trim();
}

function itemQty(entry: string | { quantity?: number }): number {
  return typeof entry === 'string' ? 1 : entry.quantity ?? 1;
}

export function computeSnapshotDiff(
  currentStory: Story,
  currentEpisodes: EpisodeRecord[],
  snapshot: SaveSnapshot
): SnapshotDiff {
  const sceneChanges: DiffItem[] = [];
  const hudChanges: DiffItem[] = [];
  const statChanges: DiffItem[] = [];
  const abilityChanges: DiffItem[] = [];
  const inventoryChanges: DiffItem[] = [];
  const characterChanges: DiffItem[] = [];
  const factionChanges: DiffItem[] = [];
  const codexChanges: DiffItem[] = [];
  const memoryChanges: DiffItem[] = [];
  const headlineBadges: string[] = [];

  if (snapshot.episode !== currentStory.currentEpisode) {
    sceneChanges.push({
      label: 'Episode',
      before: `Ep. ${currentStory.currentEpisode}`,
      after: `Ep. ${snapshot.episode}`,
      kind: 'updated',
    });
  }
  if (snapshot.sceneTitle !== currentStory.sceneTitle) {
    sceneChanges.push({
      label: 'Scene Title',
      before: currentStory.sceneTitle,
      after: snapshot.sceneTitle,
      kind: 'updated',
    });
  }
  if (snapshot.location !== currentStory.location) {
    sceneChanges.push({
      label: 'Location',
      before: currentStory.location,
      after: snapshot.location,
      kind: 'updated',
    });
  }
  if (snapshot.threatLevel !== currentStory.threatLevel) {
    sceneChanges.push({
      label: 'Threat Level',
      before: currentStory.threatLevel,
      after: snapshot.threatLevel,
      kind: 'updated',
    });
  }

  // HUD
  const curHud = currentStory.protagonist.hud;
  if (snapshot.hud.hp !== curHud.hp || snapshot.hud.maxHp !== curHud.maxHp) {
    hudChanges.push({
      label: 'HP',
      before: `${curHud.hp} / ${curHud.maxHp}`,
      after: `${snapshot.hud.hp} / ${snapshot.hud.maxHp}`,
      kind: 'updated',
    });
  }
  if (
    snapshot.hud.energyLabel !== curHud.energyLabel ||
    String(snapshot.hud.energyValue) !== String(curHud.energyValue)
  ) {
    hudChanges.push({
      label: snapshot.hud.energyLabel,
      before: `${curHud.energyValue}`,
      after: `${snapshot.hud.energyValue}`,
      kind: 'updated',
    });
  }

  // Stats
  for (const [stat, nextVal] of Object.entries(snapshot.stats)) {
    const prevVal = currentStory.protagonist.stats[stat];
    if (prevVal === undefined) {
      statChanges.push({ label: stat, after: `${nextVal}`, kind: 'added' });
    } else if (prevVal !== nextVal) {
      const delta = nextVal - prevVal;
      statChanges.push({
        label: stat,
        before: `${prevVal}`,
        after: `${nextVal} (${delta > 0 ? `+${delta}` : delta})`,
        kind: 'updated',
      });
    }
  }

  // Abilities
  const prevAbilities = new Set(currentStory.protagonist.abilities.map((a) => a.name.toLowerCase()));
  for (const ab of snapshot.abilities) {
    const name = itemName(ab);
    if (!prevAbilities.has(name.toLowerCase())) {
      abilityChanges.push({ label: name, after: 'New Ability / Authority', kind: 'added' });
    }
  }

  // Inventory
  const prevInvMap = new Map(
    currentStory.protagonist.inventory.map((i) => [i.name.toLowerCase(), i])
  );
  const nextInvNames = new Set<string>();
  let addedItemCount = 0;

  for (const raw of snapshot.inventory) {
    const name = itemName(raw);
    const qty = itemQty(raw);
    const key = name.toLowerCase();
    nextInvNames.add(key);

    const existing = prevInvMap.get(key);
    if (!existing) {
      addedItemCount += 1;
      inventoryChanges.push({ label: name, after: `x${qty} (New)`, kind: 'added' });
    } else if (existing.quantity !== qty) {
      inventoryChanges.push({
        label: name,
        before: `x${existing.quantity}`,
        after: `x${qty}`,
        kind: 'updated',
      });
    }
  }
  for (const oldItem of currentStory.protagonist.inventory) {
    if (!nextInvNames.has(oldItem.name.toLowerCase())) {
      inventoryChanges.push({
        label: oldItem.name,
        before: `x${oldItem.quantity}`,
        after: 'Removed',
        kind: 'removed',
      });
    }
  }

  // Characters & Affinity
  let affinityShiftCount = 0;
  let newCharCount = 0;
  for (const incoming of snapshot.characters) {
    const existing = currentStory.characters.find(
      (c) => c.name.toLowerCase() === incoming.name.toLowerCase()
    );
    if (!existing) {
      newCharCount += 1;
      characterChanges.push({
        label: incoming.name,
        after: `New NPC • Affinity ${incoming.affinity > 0 ? `+${incoming.affinity}` : incoming.affinity}`,
        kind: 'added',
      });
    } else {
      const delta = incoming.affinity - existing.affinity;
      const changed =
        delta !== 0 ||
        incoming.status !== existing.status ||
        incoming.notes !== existing.notes ||
        Boolean(incoming.newMemory);
      if (changed) {
        if (delta !== 0) affinityShiftCount += 1;
        const deltaStr = delta === 0 ? '' : ` (${delta > 0 ? `+${delta}` : delta})`;
        characterChanges.push({
          label: incoming.name,
          before: `Affinity ${existing.affinity} • ${existing.status}`,
          after: `Affinity ${incoming.affinity}${deltaStr} • ${incoming.status}${
            incoming.newMemory ? ' • +1 Memory' : ''
          }`,
          kind: 'updated',
        });
      }
    }
  }

  // Factions
  for (const incoming of snapshot.factions) {
    const existing = currentStory.factions.find(
      (f) => f.name.toLowerCase() === incoming.name.toLowerCase()
    );
    if (!existing) {
      factionChanges.push({
        label: incoming.name,
        after: `New Faction • Rep ${incoming.reputation} (${incoming.stance})`,
        kind: 'added',
      });
    } else if (
      existing.reputation !== incoming.reputation ||
      existing.stance !== incoming.stance ||
      existing.notes !== incoming.notes
    ) {
      const delta = incoming.reputation - existing.reputation;
      factionChanges.push({
        label: incoming.name,
        before: `Rep ${existing.reputation} (${existing.stance})`,
        after: `Rep ${incoming.reputation}${delta !== 0 ? ` (${delta > 0 ? `+${delta}` : delta})` : ''} (${incoming.stance})`,
        kind: 'updated',
      });
    }
  }

  // Codex
  let newCodexCount = 0;
  for (const incoming of snapshot.codex) {
    const existing = currentStory.codex.find(
      (c) => c.title.toLowerCase() === incoming.title.toLowerCase()
    );
    if (!existing) {
      newCodexCount += 1;
      codexChanges.push({
        label: `[${incoming.category}] ${incoming.title}`,
        after: incoming.summary.slice(0, 90) + (incoming.summary.length > 90 ? '…' : ''),
        kind: 'added',
      });
    } else if (existing.summary !== incoming.summary) {
      codexChanges.push({
        label: `[${incoming.category}] ${incoming.title}`,
        after: 'Updated summary',
        kind: 'updated',
      });
    }
  }

  // World Memories
  for (const incoming of snapshot.worldMemories ?? []) {
    const existing = (currentStory.worldMemories ?? []).find(
      (m) => m.title.toLowerCase() === incoming.title.toLowerCase()
    );
    if (!existing) {
      memoryChanges.push({
        label: incoming.title,
        after: incoming.consequence,
        kind: 'added',
      });
    }
  }

  // Episode check
  const existingEp = currentEpisodes.find(
    (e) => e.episodeNumber === snapshot.episodeRecap.episodeNumber
  );

  // Build crisp summary pills
  if (addedItemCount > 0) headlineBadges.push(`+${addedItemCount} Item${addedItemCount > 1 ? 's' : ''}`);
  if (abilityChanges.length > 0) headlineBadges.push(`+${abilityChanges.length} Ability`);
  if (newCharCount > 0) headlineBadges.push(`+${newCharCount} Character${newCharCount > 1 ? 's' : ''}`);
  if (affinityShiftCount > 0)
    headlineBadges.push(`${affinityShiftCount} Affinity Shift${affinityShiftCount > 1 ? 's' : ''}`);
  if (factionChanges.length > 0)
    headlineBadges.push(`${factionChanges.length} Faction Update${factionChanges.length > 1 ? 's' : ''}`);
  if (newCodexCount > 0) headlineBadges.push(`+${newCodexCount} Codex`);
  if (memoryChanges.length > 0) headlineBadges.push(`+${memoryChanges.length} World Memory`);
  headlineBadges.push(
    existingEp
      ? `Update Ep. ${snapshot.episodeRecap.episodeNumber}`
      : `+1 Episode Recap (Ep. ${snapshot.episodeRecap.episodeNumber})`
  );

  return {
    headlineBadges,
    sceneChanges,
    hudChanges,
    statChanges,
    abilityChanges,
    inventoryChanges,
    characterChanges,
    factionChanges,
    codexChanges,
    memoryChanges,
    episodeChange: {
      isNew: !existingEp,
      episodeNumber: snapshot.episodeRecap.episodeNumber,
      title: snapshot.episodeRecap.title,
      cliffhanger: snapshot.episodeRecap.cliffhanger,
    },
  };
}
