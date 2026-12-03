import {
  ChangeEvent,
  type CSSProperties,
  DragEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Check,
  Download,
  Image as ImageIcon,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/locale-context";
import { useDissolve } from "@/lib/motion/motion-context";
import { showRemovalToast } from "@/lib/removal-undo";
import type { MessageKey } from "@/lib/i18n/message-keys";
import { LocalizedError, translateError } from "@/lib/i18n/localized-error";
import { ToolHeader } from "@/components/tool-header";
import { ToolSeoContent } from "@/components/tool-seo-content";
import { LicenseFooter } from "@/components/license-footer";
import { ToolTabs } from "@/components/tool-tabs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Popconfirm } from "@/components/ui/popconfirm";
import {
  PngCompressor,
  type PngCompressionStrategy,
} from "@/lib/png-compressor";
import type { ToolRoute } from "@/lib/tool-navigation";
import { deriveModeState } from "@/lib/tool-mode";
import { trackImageProcessingFinished } from "@/lib/tool-analytics";
import { downloadImages } from "@/lib/image-download";

type ImageMode = "compress" | "watermark";

type ImageAsset = {
  id: string;
  file: File;
  url: string;
  image: HTMLImageElement;
  width: number;
  height: number;
};

type ProcessedResult = {
  blob: Blob;
  fileName: string;
  originalSize: number;
  outputSize: number;
  /** 结果徽标的**词条键**：渲染处用 t(...) 翻成当前语言。 */
  labelKey: MessageKey;
  contextKey: string;
};

type ImageProcessorProps = {
  initialMode: ImageMode;
  /** 当前路由（compress/watermark），用于分组 tab 选中态与确认文案。 */
  route: ToolRoute;
};

const ACCEPTED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_PIXELS = 60_000_000;

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

const baseName = (name: string) =>
  name.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]+/g, "-");

const mimeForFile = (file: File) => {
  if (file.type === "image/png" || /\.png$/i.test(file.name)) {
    return "image/png";
  }
  if (file.type === "image/webp" || /\.webp$/i.test(file.name)) {
    return "image/webp";
  }
  return "image/jpeg";
};

const extensionForMime = (mime: string) => {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/webp") return "webp";
  return "png";
};

const canvasToBlob = (
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number,
) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new LocalizedError("img.errEncode")),
      mime,
      quality,
    );
  });

const drawWatermarkPattern = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string,
  sizePercent: number,
  opacity: number,
  angle: number,
) => {
  const fontSize = Math.max(16, (Math.min(width, height) * sizePercent) / 100);
  const gapY = fontSize * 2.35;

  context.save();
  context.translate(width / 2, height / 2);
  context.rotate((angle * Math.PI) / 180);
  context.font = `700 ${fontSize}px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif`;
  const gapX = Math.max(
    fontSize * 4.5,
    context.measureText(text).width * 1.8,
  );
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineWidth = Math.max(1.5, fontSize * 0.035);
  context.strokeStyle = `rgba(255,255,255,${(opacity * 0.72).toFixed(3)})`;
  context.fillStyle = `rgba(16,18,16,${(opacity * 0.42).toFixed(3)})`;

  const radius = Math.hypot(width, height);
  for (let y = -radius; y <= radius; y += gapY) {
    const row = Math.round(y / gapY);
    for (let x = -radius; x <= radius; x += gapX) {
      const offset = Math.abs(row % 2) === 1 ? gapX / 2 : 0;
      context.strokeText(text, x + offset, y);
      context.fillText(text, x + offset, y);
    }
  }
  context.restore();
};

const loadImageAsset = (file: File): Promise<ImageAsset> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      if (image.naturalWidth * image.naturalHeight > MAX_PIXELS) {
        URL.revokeObjectURL(url);
        reject(new LocalizedError("img.errTooManyPixels"));
        return;
      }
      resolve({
        id: crypto.randomUUID(),
        file,
        url,
        image,
        width: image.naturalWidth,
        height: image.naturalHeight,
      });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new LocalizedError("img.errDecode"));
    };
    image.src = url;
  });

/**
 * 压缩策略 -> **词条键**（不是文案）。
 *
 * 这个 helper 在模块作用域，没有 React 上下文，因此只产出键；
 * 渲染处用 `t(...)` 翻成当前语言。
 */
const strategyLabelKey = (
  strategy: PngCompressionStrategy,
): MessageKey => {
  if (strategy === "libimagequant-oxipng") return "img.badgeQuantised";
  if (strategy === "oxipng") return "img.badgeLossless";
  return "img.badgeAlreadyOptimal";
};

export function ImageProcessor({ initialMode, route }: ImageProcessorProps) {
  const t = useT();
  const { dissolve } = useDissolve();
  const inputRef = useRef<HTMLInputElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const compressorRef = useRef<PngCompressor | null>(null);
  const assetsRef = useRef<ImageAsset[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const mode = initialMode;
  const [assets, setAssets] = useState<ImageAsset[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [dissolvingIds, setDissolvingIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [isClearing, setIsClearing] = useState(false);
  const [quality, setQuality] = useState(80);
  // 默认水印文字：用户输入框的初始值，属于**用户数据**而非界面文案，
  // 因此固定为语言无关的占位（空串由 placeholder 提示）。
  const [watermarkText, setWatermarkText] = useState("");
  const [watermarkSize, setWatermarkSize] = useState(6);
  const [watermarkOpacity, setWatermarkOpacity] = useState(60);
  const [watermarkAngle, setWatermarkAngle] = useState(-28);
  const [results, setResults] = useState<Record<string, ProcessedResult>>({});
  const [failures, setFailures] = useState<Record<string, string>>({});
  const [isDragging, setIsDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  /** 处理取消标志:在逐张循环之间同步读取,停止后续处理并保留已完成结果。 */
  const cancelProcessingRef = useRef(false);
  /** 导入期间的同步防重入(状态更新是异步的,连续选择文件时会用到旧值)。 */
  const importingRef = useRef(false);
  /** 已从列表移除、等待 Undo 到期后再释放 URL 的图片。 */
  const pendingRemovalsRef = useRef(
    new Map<
      string,
      { asset: ImageAsset; result?: ProcessedResult; index: number }
    >(),
  );
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  const selected = useMemo(
    () => assets.find((asset) => asset.id === selectedId) ?? assets[0],
    [assets, selectedId],
  );
  const contextKey =
    mode === "compress"
      ? `compress:${quality}`
      : `watermark:${quality}:${watermarkText}:${watermarkSize}:${watermarkOpacity}:${watermarkAngle}`;
  const activeResults = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(results).filter(
          ([, result]) => result.contextKey === contextKey,
        ),
      ),
    [contextKey, results],
  );
  // Count the same current results that the preview and downloads use.
  const processedCount = Object.keys(activeResults).length;
  const modeState = deriveModeState({
    assetCount: assets.length,
    processedCount,
    processing,
    progress,
  });

  const getCompressor = () => {
    compressorRef.current ??= new PngCompressor();
    return compressorRef.current;
  };

  useEffect(() => {
    assetsRef.current = assets;
  }, [assets]);

  useEffect(
    () => () => {
      for (const asset of assetsRef.current) URL.revokeObjectURL(asset.url);
      for (const pending of pendingRemovalsRef.current.values()) {
        URL.revokeObjectURL(pending.asset.url);
      }
      pendingRemovalsRef.current.clear();
      compressorRef.current?.dispose();
    },
    [],
  );

  const addFiles = useCallback(async (fileList?: FileList | null) => {
    if (!fileList?.length || importingRef.current) return;
    const candidates = Array.from(fileList).filter(
      (file) =>
        ACCEPTED_TYPES.has(file.type) ||
        /\.(png|jpe?g|webp)$/i.test(file.name),
    );
    if (candidates.length === 0) {
      toast.error(t("img.errPickImages"));
      return;
    }

    importingRef.current = true;
    setImporting(true);
    try {
      const settled = await Promise.allSettled(candidates.map(loadImageAsset));
      const loaded = settled.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : [],
      );
      const failures = settled.flatMap((result, index) =>
        result.status === "rejected"
          ? [
              {
                name: candidates[index].name,
                message:
                  translateError(t, result.reason) || t("img.errUnknown"),
              },
            ]
          : [],
      );

      if (loaded.length > 0) {
        setAssets((current) => [...current, ...loaded]);
        setSelectedId((current) => current || loaded[0].id);
        setResults({});
        setFailures({});
      }
      if (failures.length > 0) {
        toast.error(t("img.importFailed", failures.length), {
          description: failures
            .slice(0, 3)
            .map((failure) => `${failure.name}: ${failure.message}`)
            .join("; "),
        });
      }
    } finally {
      importingRef.current = false;
      setImporting(false);
    }
  }, [t]);

  const clearAll = async () => {
    if (isClearing || assetsRef.current.length === 0) return;
    setIsClearing(true);
    try {
      await dissolve(listRef.current, { preset: "cascade", duration: 1100 });
      for (const asset of assetsRef.current) URL.revokeObjectURL(asset.url);
      for (const pending of pendingRemovalsRef.current.values()) {
        URL.revokeObjectURL(pending.asset.url);
      }
      pendingRemovalsRef.current.clear();
      setAssets([]);
      setSelectedId("");
      setResults({});
      setFailures({});
    } finally {
      setIsClearing(false);
    }
  };

  const finalizeRemoved = (id: string) => {
    const pending = pendingRemovalsRef.current.get(id);
    if (!pending) return;
    pendingRemovalsRef.current.delete(id);
    URL.revokeObjectURL(pending.asset.url);
  };

  const restoreRemoved = (id: string) => {
    const pending = pendingRemovalsRef.current.get(id);
    if (!pending) return;
    pendingRemovalsRef.current.delete(id);
    setAssets((current) => {
      if (current.some((item) => item.id === id)) return current;
      const next = [...current];
      next.splice(Math.min(pending.index, next.length), 0, pending.asset);
      return next;
    });
    if (pending.result) {
      setResults((current) => ({ ...current, [id]: pending.result! }));
    }
    setSelectedId(id);
  };

  const removeAsset = async (id: string) => {
    if (isClearing || processing || dissolvingIds.has(id)) return;
    const index = assetsRef.current.findIndex((item) => item.id === id);
    const asset = assetsRef.current[index];
    if (!asset) return;
    setDissolvingIds((current) => new Set(current).add(id));
    try {
      await dissolve(itemRefs.current.get(id) ?? null, {
        preset: "dust",
        duration: 950,
      });
      // Keep the asset and its result until the undo window closes; only then
      // is the object URL released.
      pendingRemovalsRef.current.set(id, {
        asset,
        result: results[id],
        index,
      });
      setAssets((current) => current.filter((item) => item.id !== id));
      setResults((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
      setFailures((current) => {
        if (!(id in current)) return current;
        const next = { ...current };
        delete next[id];
        return next;
      });
      setSelectedId((current) => (current === id ? "" : current));
      showRemovalToast({
        message: t("common.imageRemoved"),
        undoLabel: t("common.undo"),
        onUndo: () => restoreRemoved(id),
        onExpire: () => finalizeRemoved(id),
      });
    } finally {
      setDissolvingIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  };

  const drawWatermarkPreview = useCallback(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !selected) return;
    const scale = Math.min(1, 1280 / selected.width, 760 / selected.height);
    canvas.width = Math.max(1, Math.round(selected.width * scale));
    canvas.height = Math.max(1, Math.round(selected.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(selected.image, 0, 0, canvas.width, canvas.height);
    drawWatermarkPattern(
      context,
      canvas.width,
      canvas.height,
      watermarkText.trim() || t("img.badgeSample"),
      watermarkSize,
      watermarkOpacity / 100,
      watermarkAngle,
    );
  }, [
    selected,
    watermarkAngle,
    watermarkOpacity,
    watermarkSize,
    watermarkText, t,
  ]);

  useEffect(() => {
    if (mode === "watermark") drawWatermarkPreview();
  }, [drawWatermarkPreview, mode]);

  const compressAsset = async (
    asset: ImageAsset,
  ): Promise<ProcessedResult> => {
    const mime = mimeForFile(asset.file);
    if (mime === "image/png") {
      const result = await getCompressor().compress(asset.file, quality);
      return {
        blob:
          result.strategy === "original"
            ? asset.file
            : new Blob([result.png], { type: "image/png" }),
        fileName: `${baseName(asset.file.name)}.png`,
        originalSize: result.originalSize,
        outputSize: result.outputSize,
        labelKey: strategyLabelKey(result.strategy),
        contextKey,
      };
    }

    const canvas = document.createElement("canvas");
    canvas.width = asset.width;
    canvas.height = asset.height;
    const context = canvas.getContext("2d");
    if (!context) throw new LocalizedError("img.errCanvas");
    if (mime === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(asset.image, 0, 0);
    const candidate = await canvasToBlob(canvas, mime, quality / 100);
    const useOriginal = candidate.size >= asset.file.size;
    return {
      blob: useOriginal ? asset.file : candidate,
      fileName: `${baseName(asset.file.name)}.${extensionForMime(mime)}`,
      originalSize: asset.file.size,
      outputSize: useOriginal ? asset.file.size : candidate.size,
      labelKey: useOriginal
        ? "img.badgeAlreadyOptimal"
        : mime === "image/webp"
          ? "img.badgeWebpAuto"
          : "img.badgeJpegAuto",
      contextKey,
    };
  };

  const watermarkAsset = async (
    asset: ImageAsset,
  ): Promise<ProcessedResult> => {
    const mime = mimeForFile(asset.file);
    const canvas = document.createElement("canvas");
    canvas.width = asset.width;
    canvas.height = asset.height;
    const context = canvas.getContext("2d");
    if (!context) throw new LocalizedError("img.errCanvas");
    if (mime === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(asset.image, 0, 0);
    drawWatermarkPattern(
      context,
      canvas.width,
      canvas.height,
      watermarkText.trim() || t("img.badgeSample"),
      watermarkSize,
      watermarkOpacity / 100,
      watermarkAngle,
    );
    const blob = await canvasToBlob(
      canvas,
      mime,
      mime === "image/png" ? undefined : quality / 100,
    );
    return {
      blob,
      fileName: `${baseName(asset.file.name)}_watermarked.${extensionForMime(blob.type || mime)}`,
      originalSize: asset.file.size,
      outputSize: blob.size,
      labelKey: "img.badgeOriginalSizeWatermark",
      contextKey,
    };
  };

  const processAsset = async (asset: ImageAsset) => {
    const result =
      mode === "compress"
        ? await compressAsset(asset)
        : await watermarkAsset(asset);
    setResults((current) => ({ ...current, [asset.id]: result }));
    setFailures((current) => {
      if (!(asset.id in current)) return current;
      const next = { ...current };
      delete next[asset.id];
      return next;
    });
  };

  const retryAsset = async (asset: ImageAsset) => {
    if (processing || retryingId) return;
    setRetryingId(asset.id);
    try {
      await processAsset(asset);
    } catch (error) {
      setFailures((current) => ({
        ...current,
        [asset.id]: translateError(t, error) || t("img.errUnknown"),
      }));
    } finally {
      setRetryingId(null);
    }
  };

  const processAll = async () => {
    if (assets.length === 0 || processing) return;
    cancelProcessingRef.current = false;
    setProcessing(true);
    setProgress({ current: 0, total: assets.length });
    setFailures({});
    let failed = 0;
    let completed = 0;
    let cancelled = false;

    try {
      for (let index = 0; index < assets.length; index += 1) {
        // 取消发生在逐张之间:已完成的图片保留结果,未处理的保持原状
        if (cancelProcessingRef.current) {
          cancelled = true;
          break;
        }
        const asset = assets[index];
        setProgress({ current: index + 1, total: assets.length });
        try {
          await processAsset(asset);
          completed += 1;
        } catch (error) {
          failed += 1;
          setFailures((current) => ({
            ...current,
            [asset.id]: translateError(t, error) || t("img.errUnknown"),
          }));
        }
      }
      // 一次批量处理只上报一次：结局由助手按 failed/total 判定
      // （全部成功 success / 部分失败 partial / 全部失败 failed），取消单列。
      trackImageProcessingFinished({
        mode,
        total: assets.length,
        failed,
        cancelled,
      });
      if (cancelled) {
        // 失败恢复契约:说明已保留的内容与可继续的路径,不丢失已导入对象
        toast.info(t("img.cancelled"), {
          description: t("img.cancelledBody", assets.length - completed),
        });
      } else if (failed === 0) {
        toast.success(t("img.done", assets.length));
      } else {
        toast.warning(
          t("img.partial", assets.length - failed, failed),
          {
            description: t("img.partialBody"),
          },
        );
      }
    } finally {
      setProcessing(false);
      cancelProcessingRef.current = false;
    }
  };

  const cancelProcessing = () => {
    cancelProcessingRef.current = true;
  };

  const downloadResult = (result: ProcessedResult) => {
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = result.fileName;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const downloadAll = async () => {
    if (downloading) return;
    const completed = assets.flatMap((asset) =>
      activeResults[asset.id] ? [activeResults[asset.id]] : [],
    );
    setDownloading(true);
    try {
      await downloadImages(completed, `${mode === "compress" ? "compressed" : "watermarked"}-images.zip`);
    } catch {
      toast.error(t("img.errDownload"));
    } finally {
      setDownloading(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    void addFiles(event.dataTransfer.files);
  };

  const totalOriginal = Object.values(activeResults).reduce(
    (sum, result) => sum + result.originalSize,
    0,
  );
  const totalOutput = Object.values(activeResults).reduce(
    (sum, result) => sum + result.outputSize,
    0,
  );

  return (
    <main className="app-shell image-app">
      <ToolHeader
        route={route}
        trailing={
          assets.length > 0 ? (
            <Popconfirm
              title={t("img.clearTitle")}
              description={t("img.clearDescription", assets.length)}
              confirmLabel={t("img.clearConfirm")}
              onConfirm={() => void clearAll()}
              trigger={
                <Button
                  variant="outline"
                  type="button"
                  disabled={processing || importing || isClearing}
                >
                  {t("img.clearTrigger")}
                </Button>
              }
            />
          ) : undefined
        }
      />

      <section className="image-editor">
        <div className="image-heading">
          <div>
            <h1>
              {mode === "compress" ? t("img.titleCompress") : t("img.titleWatermark")}
            </h1>
            <p>
              {mode === "compress"
                ? t("img.leadCompress")
                : t("img.leadWatermark")}
            </p>
          </div>
          <ToolTabs group="image" active={route} />
        </div>

        {assets.length === 0 ? (
          <div
            className={`image-dropzone ${isDragging ? "is-dragging" : ""}`}
            onDragEnter={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <div className="image-drop-icon" aria-hidden="true">
              <ImageIcon />
            </div>
            <strong>{t("img.dropIdle")}</strong>
            <span>{t("img.dropHint")}</span>
            <Button
              type="button"
              size="lg"
              disabled={importing}
              onClick={() => inputRef.current?.click()}
            >
              {importing && <LoaderCircle className="spin" />}
              {importing ? t("common.importing") : t("img.selectImages")}
            </Button>
            <small>{t("img.acceptedFormats")}</small>
          </div>
        ) : (
          <div className="image-workspace">
            <Card
              className="image-list-panel"
              aria-busy={importing || processing}
            >
              <div className="image-panel-title">
                <div>
                  <span>{t("img.listTitle")}</span>
                  <small>{t("img.itemCount", assets.length)}</small>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => inputRef.current?.click()}
                  disabled={processing || importing}
                >
                  + {t("img.add")}
                </Button>
              </div>
              <div className="image-list" ref={listRef}>
                {assets.map((asset, index) => {
                  const result = activeResults[asset.id];
                  const isDissolving = isClearing || dissolvingIds.has(asset.id);
                  return (
                    <div
                      ref={(el) => {
                        if (el) {
                          itemRefs.current.set(asset.id, el);
                        } else {
                          itemRefs.current.delete(asset.id);
                        }
                      }}
                      className={`image-list-item motion-item-enter ${
                        selected?.id === asset.id ? "active" : ""
                      }${isDissolving ? " dissolving-target" : ""}`}
                      style={
                        {
                          "--stagger-index": Math.min(index, 4),
                        } as CSSProperties
                      }
                      key={asset.id}
                    >
                      <button
                        className="image-item-select"
                        type="button"
                        aria-pressed={selected?.id === asset.id}
                        onClick={() => setSelectedId(asset.id)}
                      >
                        <img src={asset.url} alt="" />
                        <span className="image-list-meta">
                          <strong>{asset.file.name}</strong>
                          <small>
                            {asset.width} × {asset.height} ·{" "}
                            {formatBytes(asset.file.size)}
                          </small>
                          {result && (
                            <small className="result-label">
                              <Check size={12} /> {t(result.labelKey)}
                            </small>
                          )}
                          {failures[asset.id] && (
                            <small
                              className="result-label image-list-error"
                              title={failures[asset.id]}
                            >
                              {t("img.errProcessing")}
                            </small>
                          )}
                        </span>
                      </button>
                      {failures[asset.id] && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`${t("common.retry")} ${asset.file.name}`}
                          title={`${t("common.retry")} ${asset.file.name}`}
                          disabled={processing || retryingId === asset.id}
                          onClick={() => void retryAsset(asset)}
                        >
                          {retryingId === asset.id ? (
                            <LoaderCircle className="spin" />
                          ) : (
                            <RotateCcw />
                          )}
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={`${t("img.remove")} ${asset.file.name}`}
                        disabled={processing || isDissolving}
                        onClick={() => void removeAsset(asset.id)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="image-preview-panel">
              <div className="image-panel-title">
                <div>
                  <span>{mode === "compress" ? t("img.previewOriginal") : t("img.previewWatermark")}</span>
                  <small>
                    {selected
                      ? `${selected.width} × ${selected.height}`
                      : t("img.noneSelected")}
                  </small>
                </div>
              </div>
              <div className="image-preview-stage">
                {selected &&
                  (mode === "watermark" ? (
                    <canvas
                      ref={previewCanvasRef}
                      aria-label={t("img.previewLabel")}
                    />
                  ) : (
                    <img src={selected.url} alt={selected.file.name} />
                  ))}
                {processing && (
                  <div className="processing-overlay" role="status">
                    <LoaderCircle size={25} />
                    <span>
                      {t("img.processing")} {progress.current} / {progress.total}
                    </span>
                  </div>
                )}
              </div>
            </Card>

            <Card className="image-settings-panel">
              <h2>{mode === "compress" ? t("img.compressSettings") : t("img.watermarkText")}</h2>

              {mode === "watermark" && (
                <label className="text-control">
                  <span>{t("img.watermarkTextLabel")}</span>
                  <input
                    value={watermarkText}
                    maxLength={60}
                    onChange={(event) => setWatermarkText(event.target.value)}
                    disabled={processing}
                  />
                </label>
              )}

              <div className="image-slider-control">
                <div>
                  <label htmlFor="image-quality">
                    {mode === "compress" ? t("img.compressQuality") : t("img.outputQuality")}
                  </label>
                  <span>{quality}%</span>
                </div>
                <Slider
                  id="image-quality"
                  min={10}
                  max={100}
                  step={1}
                  value={[quality]}
                  onValueChange={([value]) => setQuality(value)}
                  disabled={processing}
                />
              </div>

              {mode === "watermark" && (
                <>
                  <div className="image-slider-control">
                    <div>
                      <label htmlFor="watermark-size">{t("img.fontSize")}</label>
                      <span>{watermarkSize}%</span>
                    </div>
                    <Slider
                      id="watermark-size"
                      min={2}
                      max={16}
                      step={1}
                      value={[watermarkSize]}
                      onValueChange={([value]) => setWatermarkSize(value)}
                      disabled={processing}
                    />
                  </div>
                  <div className="image-slider-control">
                    <div>
                      <label htmlFor="watermark-opacity">{t("img.watermarkStrength")}</label>
                      <span>{watermarkOpacity}%</span>
                    </div>
                    <Slider
                      id="watermark-opacity"
                      min={5}
                      max={100}
                      step={1}
                      value={[watermarkOpacity]}
                      onValueChange={([value]) => setWatermarkOpacity(value)}
                      disabled={processing}
                    />
                  </div>
                  <div className="image-slider-control">
                    <div>
                      <label htmlFor="watermark-angle">{t("img.angle")}</label>
                      <span>{watermarkAngle}°</span>
                    </div>
                    <Slider
                      id="watermark-angle"
                      min={-60}
                      max={60}
                      step={1}
                      value={[watermarkAngle]}
                      onValueChange={([value]) => setWatermarkAngle(value)}
                      disabled={processing}
                    />
                  </div>
                </>
              )}

              <div className="image-processing-note">
                {mode === "compress"
                  ? t("img.compressNote")
                  : t("img.watermarkNote")}
              </div>

              {/* 单槽:处理中在同一位置提供取消,不新增进度行(interaction-modes) */}
              {modeState.mode === "processing" ? (
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={cancelProcessing}
                >
                  {t(
                    "img.stop",
                    modeState.progress?.current ?? 0,
                    modeState.progress?.total ?? assets.length,
                  )}
                </Button>
              ) : (
                <Button
                  type="button"
                  size="lg"
                  onClick={() => void processAll()}
                >
                  <Sparkles />
                  {t("img.processAll", assets.length)}
                </Button>
              )}

              {modeState.actions.canDownload && (
                <div className="image-results-summary">
                  <div>
                    <span>
                      {t("img.doneCount", processedCount)}
                      {modeState.mode === "partial" &&
                        `, ${t(
                          "img.retryCount",
                          assets.length - processedCount,
                        )}`}
                    </span>
                    <small>
                      {mode === "compress"
                        ? t(
                            "img.savedBytes",
                            formatBytes(Math.max(0, totalOriginal - totalOutput)),
                          )
                        : t("img.outputBytes", formatBytes(totalOutput))}
                    </small>
                  </div>
                  <Button type="button" size="sm" disabled={downloading} onClick={() => void downloadAll()}>
                    {downloading ? <LoaderCircle className="spin" /> : <Download />}
                    {t(downloading ? "img.packaging" : processedCount > 3 ? "img.downloadZip" : "img.downloadAll")}
                  </Button>
                </div>
              )}

              {selected && activeResults[selected.id] && (
                <Button
                  className="download-current"
                  type="button"
                  variant="outline"
                  onClick={() => downloadResult(activeResults[selected.id])}
                >
                  <Download />
                  {t("img.downloadCurrent")}
                </Button>
              )}
            </Card>
          </div>
        )}
      </section>

      <ToolSeoContent tool={mode} />

      <LicenseFooter />

      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
        multiple
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          void addFiles(event.target.files);
          event.target.value = "";
        }}
        tabIndex={-1}
      />
    </main>
  );
}
