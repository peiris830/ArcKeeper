import {
  BookImage,
  Expand,
  ImagePlus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { makeVaultRef, type MediaAsset } from '../../storage/mediaVault';
import type { Story } from '../../types/story';

interface SceneGalleryPanelProps {
  story: Story;
  assets: MediaAsset[];
  onUploadScene: (file: File) => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
  onSetAsBookCover: (vaultRef: string) => void;
}

export function SceneGalleryPanel({
  story,
  assets,
  onUploadScene,
  onDeleteAsset,
  onSetAsBookCover,
}: SceneGalleryPanelProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [lightbox, setLightbox] = useState<MediaAsset | null>(null);
  const [uploading, setUploading] = useState(false);

  const sceneAssets = assets.filter((a) => a.kind === 'scene' || a.kind === 'cover' || a.kind === 'chapter');

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const f of Array.from(files)) {
        if (f.type.startsWith('image/')) {
          await onUploadScene(f);
        }
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700">
            <BookImage className="h-4 w-4" />
            Scene &amp; Character Art Vault ({sceneAssets.length} Local Images · $0 Cloud Cost)
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Store Gemini-generated scene art, character reference sheets, and covers locally in your
            browser. Any image can be set as your Book Cover or embedded in EPUB/HTML exports!
          </p>
        </div>

        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
        >
          <ImagePlus className="h-3.5 w-3.5" />
          {uploading ? 'Saving...' : 'Add Scene / Ref Art'}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
      </div>

      {sceneAssets.length === 0 ? (
        <div
          onClick={() => fileRef.current?.click()}
          className="mt-4 cursor-pointer rounded-2xl border border-dashed border-stone-300 bg-[#FAF9F6] px-5 py-7 text-center text-xs text-slate-500 transition hover:border-indigo-300 hover:bg-indigo-50/40"
        >
          <Sparkles className="mx-auto mb-1.5 h-5 w-5 text-indigo-400" />
          Drop or click to add Gemini scene illustrations, character sheets, or cover art. Stored
          100% locally in browser IndexedDB (never increases Firestore cost).
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {sceneAssets.map((asset) => {
            const ref = makeVaultRef(asset.id);
            const isCover = story.blueprint.coverImageUrl === ref;
            return (
              <div
                key={asset.id}
                className="group overflow-hidden rounded-2xl border border-stone-200 bg-[#FAF9F6]"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                  <img
                    src={asset.dataUrl}
                    alt={asset.caption || 'Scene art'}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  {isCover && (
                    <span className="absolute left-2 top-2 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                      Book Cover
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setLightbox(asset)}
                    title="Inspect full image"
                    className="absolute right-2 top-2 rounded-lg bg-slate-900/65 p-1.5 text-white opacity-0 transition group-hover:opacity-100"
                  >
                    <Expand className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-1.5 p-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-bold text-slate-800">
                      {asset.caption || 'Untitled Scene'}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {asset.width}×{asset.height} · {Math.max(1, Math.round(asset.sizeBytes / 1024))} KB
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSetAsBookCover(ref)}
                    title="Use as Book & Story Cover"
                    className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                      isCover
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'bg-white text-slate-600 ring-1 ring-stone-200 hover:bg-indigo-600 hover:text-white'
                    }`}
                  >
                    {isCover ? 'Cover ✓' : 'Set Cover'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteAsset(asset.id)}
                    title="Delete from local vault"
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-3xl bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute right-3 top-3 rounded-full bg-slate-900/80 p-2 text-white hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={lightbox.dataUrl}
              alt={lightbox.caption || 'Scene preview'}
              className="max-h-[82vh] w-auto object-contain"
            />
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs text-slate-200">
              <span className="truncate font-semibold">{lightbox.caption || 'Scene Art'}</span>
              <span className="text-[11px] text-slate-400">
                {lightbox.width}×{lightbox.height}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
