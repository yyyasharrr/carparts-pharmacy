"use client";

import { useRef, useState } from "react";
import { Film, ImagePlus, Link2, Star, Trash2, Upload, Video, X } from "lucide-react";
import { fileToDataUrl } from "@/components/chat-upload";
import { inputCls, btnGhost } from "@/components/ui";

/** تشخیص لینک‌های قابل تعبیه (آپارات، یوتیوب، ویمیو) و تبدیل به آدرس embed */
export function videoEmbedSrc(url: string): string | null {
  const u = (url ?? "").trim();
  if (!u) return null;
  const aparat = u.match(/aparat\.com\/v\/([A-Za-z0-9]+)/);
  if (aparat) return `https://www.aparat.com/video/video/embed/videohash/${aparat[1]}/vt/frame`;
  const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vimeo = u.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

/** پخش‌کننده ویدیوی محصول: فایل مستقیم (mp4/webm یا آپلودشده) یا embed آپارات/یوتیوب */
export function ProductVideo({ url, className = "" }: { url: string; className?: string }) {
  const embed = videoEmbedSrc(url);
  if (embed) {
    return (
      <iframe
        src={embed}
        title="ویدیوی محصول"
        allowFullScreen
        allow="autoplay; fullscreen; picture-in-picture"
        className={`aspect-video w-full bg-black ${className}`}
      />
    );
  }
  return (
    <video
      src={url}
      controls
      preload="metadata"
      playsInline
      className={`aspect-video w-full bg-black ${className}`}
    />
  );
}

function readFileAsDataUrl(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => resolve(null);
    r.readAsDataURL(file);
  });
}

function videoKind(url: string): string {
  if (url.startsWith("data:")) return "آپلودشده";
  if (url.includes("aparat")) return "آپارات";
  if (url.includes("youtube") || url.includes("youtu.be")) return "یوتیوب";
  if (url.includes("vimeo")) return "ویمیو";
  return "لینک مستقیم";
}

function uniq(list: string[]): string[] {
  const out: string[] = [];
  for (const u of list) {
    const v = (u ?? "").trim();
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
}

interface ProductMediaEditorProps {
  images: string[];
  videos: string[];
  onImages: (v: string[]) => void;
  onVideos: (v: string[]) => void;
}

const MAX_IMAGE_MB = 2.5;
const MAX_VIDEO_MB = 3;

export function ProductMediaEditor({ images, videos, onImages, onVideos }: ProductMediaEditorProps) {
  const imgFileRef = useRef<HTMLInputElement>(null);
  const vidFileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [imgIdx, setImgIdx] = useState(0);
  const [vidIdx, setVidIdx] = useState(0);
  const [imgLink, setImgLink] = useState("");
  const [vidLink, setVidLink] = useState("");

  const safeImgIdx = images.length ? Math.min(imgIdx, images.length - 1) : 0;
  const safeVidIdx = videos.length ? Math.min(vidIdx, videos.length - 1) : 0;

  const pickImages = async (files: FileList | File[] | null | undefined) => {
    if (!files || files.length === 0) return;
    const urls: string[] = [];
    let skipped = 0;
    for (const f of Array.from(files)) {
      if (!f.type.startsWith("image/") || f.size > MAX_IMAGE_MB * 1024 * 1024) {
        skipped++;
        continue;
      }
      const u = await fileToDataUrl(f);
      if (u) urls.push(u);
      else skipped++;
    }
    if (urls.length) {
      onImages(uniq([...images, ...urls]));
      setImgIdx(images.length);
    }
    setError(urls.length ? (skipped ? `${skipped} فایل رد شد (نوع یا حجم نامناسب).` : "") : "هیچ تصویر معتبری انتخاب نشد (حداکثر حجم هر تصویر ۲٫۵ مگابایت است).");
  };

  const pickVideos = async (files: FileList | File[] | null | undefined) => {
    if (!files || files.length === 0) return;
    const urls: string[] = [];
    let skipped = 0;
    for (const f of Array.from(files)) {
      if (!f.type.startsWith("video/") || f.size > MAX_VIDEO_MB * 1024 * 1024) {
        skipped++;
        continue;
      }
      const u = await readFileAsDataUrl(f);
      if (u) urls.push(u);
      else skipped++;
    }
    if (urls.length) {
      onVideos(uniq([...videos, ...urls]));
      setVidIdx(videos.length);
    }
    setError(urls.length ? (skipped ? `${skipped} فایل رد شد (نوع یا حجم نامناسب).` : "") : "هیچ ویدیوی معتبری انتخاب نشد (حداکثر حجم هر ویدیو ۳ مگابایت است؛ برای فایل‌های سنگین لینک قرار دهید).");
  };

  const addLink = (kind: "image" | "video") => {
    const raw = (kind === "image" ? imgLink : vidLink).trim();
    if (!raw) return;
    const valid = /^https?:\/\//i.test(raw) || raw.startsWith("data:");
    if (!valid) {
      setError("آدرس لینک معتبر نیست؛ باید با http یا https شروع شود.");
      return;
    }
    if (kind === "image") {
      if (images.includes(raw)) {
        setError("این تصویر قبلاً اضافه شده است.");
        return;
      }
      onImages([...images, raw]);
      setImgIdx(images.length);
      setImgLink("");
    } else {
      if (videos.includes(raw)) {
        setError("این ویدیو قبلاً اضافه شده است.");
        return;
      }
      onVideos([...videos, raw]);
      setVidIdx(videos.length);
      setVidLink("");
    }
    setError("");
  };

  const removeImage = (i: number) => {
    onImages(images.filter((_, j) => j !== i));
    setImgIdx((v) => Math.min(v, Math.max(0, images.length - 2)));
  };

  const setMainImage = (i: number) => {
    if (i === 0) return;
    const next = [...images];
    const [item] = next.splice(i, 1);
    next.unshift(item);
    onImages(next);
    setImgIdx(0);
  };

  const removeVideo = (i: number) => {
    onVideos(videos.filter((_, j) => j !== i));
    setVidIdx((v) => Math.min(v, Math.max(0, videos.length - 2)));
  };

  const previewCls =
    "flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-neutral-300 bg-neutral-50 text-neutral-400 dark:border-neutral-700 dark:bg-neutral-800/60";

  const removeBtnCls =
    "absolute -top-1.5 -start-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white shadow transition hover:bg-red-700";

  return (
    <div data-testid="product-media" className="rounded-2xl border border-neutral-200 p-3 sm:col-span-2 dark:border-neutral-800">
      <p className="text-sm font-bold">رسانه محصول</p>
      <p className="mt-1 text-xs leading-6 text-neutral-500 dark:text-neutral-400">
        چند تصویر و چند ویدیو می‌توانید اضافه کنید؛ اولین تصویر، تصویر اصلی محصول است و در لیست محصولات نمایش داده می‌شود. تصاویر و ویدیوها را از فایل آپلود کنید یا لینک آن‌ها را قرار دهید — در جزئیات محصول و صفحه فروشگاه نمایش داده می‌شوند. لینک آپارات یا یوتیوب به‌صورت پخش‌کننده تعبیه‌شده نمایش داده می‌شود.
      </p>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {/* گالری تصاویر */}
        <div>
          <p className="mb-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-300">
            تصاویر محصول {images.length ? `(${images.length} تصویر)` : ""}
          </p>
          <div
            className={previewCls}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void pickImages(e.dataTransfer.files);
            }}
          >
            {images.length ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={images[safeImgIdx]} alt="تصویر محصول" className="h-full w-full object-cover" />
            ) : (
              <span className="flex flex-col items-center gap-1.5 px-3 text-center text-xs">
                <ImagePlus className="h-7 w-7" />
                تصویری انتخاب نشده است — چند فایل را اینجا رها کنید
              </span>
            )}
          </div>

          {images.length > 1 ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-neutral-400">تصویر {safeImgIdx + 1} از {images.length}</span>
              {safeImgIdx > 0 ? (
                <button type="button" className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 hover:underline" onClick={() => setMainImage(safeImgIdx)}>
                  <Star className="h-3.5 w-3.5" /> تنظیم به‌عنوان تصویر اصلی
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                  <Star className="h-3.5 w-3.5" /> تصویر اصلی
                </span>
              )}
              <button type="button" aria-label="حذف تصویر انتخاب‌شده" className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline" onClick={() => removeImage(safeImgIdx)}>
                <Trash2 className="h-3.5 w-3.5" /> حذف این تصویر
              </button>
            </div>
          ) : images.length === 1 ? (
            <div className="mt-2">
              <button type="button" className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline" onClick={() => removeImage(0)}>
                <Trash2 className="h-3.5 w-3.5" /> حذف تصویر
              </button>
            </div>
          ) : null}

          {images.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2 pt-1">
              {images.map((src, i) => (
                <div key={`${src.slice(0, 40)}-${i}`} data-testid="media-thumb" className="relative">
                  <button
                    type="button"
                    onClick={() => setImgIdx(i)}
                    aria-label={`مشاهده تصویر ${i + 1}`}
                    className={`block overflow-hidden rounded-lg transition ${i === safeImgIdx ? "ring-2 ring-emerald-500" : "opacity-75 hover:opacity-100"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" className="h-14 w-20 object-cover" />
                  </button>
                  {i === 0 ? (
                    <span className="absolute bottom-1 start-1 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold text-white">اصلی</span>
                  ) : null}
                  <button type="button" aria-label="حذف تصویر" className={removeBtnCls} onClick={() => removeImage(i)}>
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" className={btnGhost} onClick={() => imgFileRef.current?.click()}>
              <Upload className="h-4 w-4" /> آپلود چند تصویر
            </button>
          </div>
          <input
            ref={imgFileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              void pickImages(e.target.files);
              e.target.value = "";
            }}
          />
          <div className="mt-2 flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Link2 className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                className={`${inputCls} ps-9`}
                dir="ltr"
                value={imgLink}
                onChange={(e) => setImgLink(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addLink("image");
                  }
                }}
                placeholder="https://example.com/product.jpg"
              />
            </div>
            <button type="button" className={btnGhost} onClick={() => addLink("image")}>افزودن تصویر</button>
          </div>
          <p className="mt-1 text-[11px] text-neutral-400">یا آدرس لینک تصویر را وارد کنید و «افزودن تصویر» را بزنید</p>
        </div>

        {/* گالری ویدیوها */}
        <div>
          <p className="mb-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-300">
            ویدیوهای محصول {videos.length ? `(${videos.length} ویدیو)` : ""}
          </p>
          <div
            className={previewCls}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void pickVideos(e.dataTransfer.files);
            }}
          >
            {videos.length ? (
              <ProductVideo url={videos[safeVidIdx]} className="h-full w-full" />
            ) : (
              <span className="flex flex-col items-center gap-1.5 px-3 text-center text-xs">
                <Video className="h-7 w-7" />
                ویدیویی انتخاب نشده است — چند فایل را اینجا رها کنید
              </span>
            )}
          </div>

          {videos.length ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-neutral-400">ویدیو {safeVidIdx + 1} از {videos.length} — {videoKind(videos[safeVidIdx])}</span>
              <button type="button" aria-label="حذف ویدیوی انتخاب‌شده" className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline" onClick={() => removeVideo(safeVidIdx)}>
                <Trash2 className="h-3.5 w-3.5" /> حذف این ویدیو
              </button>
            </div>
          ) : null}

          {videos.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2 pt-1">
              {videos.map((v, i) => (
                <div key={`${v.slice(0, 40)}-${i}`} data-testid="media-video-tile" className="relative w-28 shrink-0">
                  <button
                    type="button"
                    onClick={() => setVidIdx(i)}
                    aria-label={`مشاهده ویدیو ${i + 1}`}
                    className={`flex aspect-video w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-lg bg-neutral-900 text-white transition ${i === safeVidIdx ? "ring-2 ring-emerald-500" : "opacity-80 hover:opacity-100"}`}
                  >
                    <Film className="h-5 w-5" />
                    <span className="px-1 text-center text-[10px] leading-4">ویدیو {i + 1} · {videoKind(v)}</span>
                  </button>
                  <button type="button" aria-label="حذف ویدیو" className={removeBtnCls} onClick={() => removeVideo(i)}>
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" className={btnGhost} onClick={() => vidFileRef.current?.click()}>
              <Upload className="h-4 w-4" /> آپلود چند ویدیو
            </button>
          </div>
          <input
            ref={vidFileRef}
            type="file"
            accept="video/*"
            multiple
            className="hidden"
            onChange={(e) => {
              void pickVideos(e.target.files);
              e.target.value = "";
            }}
          />
          <div className="mt-2 flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Link2 className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                className={`${inputCls} ps-9`}
                dir="ltr"
                value={vidLink}
                onChange={(e) => setVidLink(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addLink("video");
                  }
                }}
                placeholder="https://example.com/video.mp4"
              />
            </div>
            <button type="button" className={btnGhost} onClick={() => addLink("video")}>افزودن ویدیو</button>
          </div>
          <p className="mt-1 text-[11px] leading-5 text-neutral-400">
            یا لینک ویدیو قرار دهید: فایل مستقیم (mp4)، آپارات یا یوتیوب. برای فایل‌های سنگین لینک بهتر است.
          </p>
        </div>
      </div>

      {error ? <p className="mt-2 text-xs font-semibold text-red-600">{error}</p> : null}
    </div>
  );
}
