import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  deleteMediaAsset,
  extractVaultId,
  listStoryMedia,
  makeVaultRef,
  saveMediaDataUrl,
  saveMediaFile,
  type MediaAsset,
  type MediaKind,
} from '../storage/mediaVault';

export function useStoryMedia(storyId: string) {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const list = await listStoryMedia(storyId);
    setAssets(list);
    setLoading(false);
  }, [storyId]);

  useEffect(() => {
    setLoading(true);
    void refresh();
  }, [refresh]);

  const byId = useMemo(() => {
    const map = new Map<string, MediaAsset>();
    for (const a of assets) map.set(a.id, a);
    return map;
  }, [assets]);

  const resolveSrc = useCallback(
    (ref?: string | null): string | null => {
      if (!ref) return null;
      const vid = extractVaultId(ref);
      if (vid) return byId.get(vid)?.dataUrl ?? null;
      return ref;
    },
    [byId]
  );

  const uploadMedia = useCallback(
    async (
      file: File,
      kind: MediaKind,
      targetId?: string,
      caption?: string
    ): Promise<{ asset: MediaAsset; ref: string }> => {
      const asset = await saveMediaFile(file, { storyId, kind, targetId, caption });
      setAssets((prev) => [asset, ...prev.filter((a) => a.id !== asset.id)]);
      return { asset, ref: makeVaultRef(asset.id) };
    },
    [storyId]
  );

  const saveDataUrl = useCallback(
    async (
      dataUrl: string,
      kind: MediaKind,
      targetId?: string,
      caption?: string
    ): Promise<{ asset: MediaAsset; ref: string }> => {
      const asset = await saveMediaDataUrl(dataUrl, {
        storyId,
        kind,
        targetId,
        caption,
        width: 1000,
        height: 1500,
      });
      setAssets((prev) => [asset, ...prev.filter((a) => a.id !== asset.id)]);
      return { asset, ref: makeVaultRef(asset.id) };
    },
    [storyId]
  );

  const removeMedia = useCallback(async (refOrId?: string | null) => {
    if (!refOrId) return;
    const id = extractVaultId(refOrId) ?? refOrId;
    await deleteMediaAsset(id);
    setAssets((prev) => prev.filter((a) => a.id !== id));
  }, []);

  return {
    assets,
    loading,
    refresh,
    resolveSrc,
    uploadMedia,
    saveDataUrl,
    removeMedia,
  };
}
