import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, ImagePlus, LoaderCircle, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/lib/i18n/locale-context";
import { translateError } from "@/lib/i18n/localized-error";
import { ToolHeader } from "@/components/tool-header";
import { ToolTabs } from "@/components/tool-tabs";
import { ToolSeoContent } from "@/components/tool-seo-content";
import { LicenseFooter } from "@/components/license-footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Popconfirm } from "@/components/ui/popconfirm";
import { CENTERED_CROP, cropGeometry, resizeDimensions, validTarget, type CropPosition } from "@/lib/id-photo-geometry";
import { DEFAULT_ID_PHOTO_PRESET, ID_PHOTO_PRESETS, ID_PHOTO_PRESET_LABEL_KEY, type IdPhotoPresetId } from "@/lib/id-photo-presets";
import { importPhotos, releasePhoto, type PhotoAsset, type PhotoImportFailure } from "@/lib/id-photo-assets";
import { downloadPhotos, encodePhoto, type PhotoOutput } from "@/lib/id-photo-export";
import { activePhotoResults, PhotoBatch, type PhotoResult } from "@/lib/id-photo-state";
import { deriveModeState } from "@/lib/tool-mode";
import { showRemovalToast } from "@/lib/removal-undo";
import { CropPreview } from "./CropPreview";

export function IdPhoto({ active = true }: { active?: boolean }) {
  const [assets, setAssets] = useState<PhotoAsset[]>([]);
  const assetsRef = useRef<PhotoAsset[]>([]);
  const sequenceRef = useRef(0);
  const importGeneration = useRef(0);
  const busy = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const [batch] = useState(() => new PhotoBatch());
  const [selectedId, setSelectedId] = useState("");
  const [mode, setMode] = useState("fixed");
  const [presetId, setPresetId] = useState<IdPhotoPresetId>(DEFAULT_ID_PHOTO_PRESET.id);
  const t = useT();
  const [axis, setAxis] = useState<"width" | "height">("width");
  const [targetText, setTargetText] = useState("");
  const [settingsVersion, setSettingsVersion] = useState(0);
  const [importing, setImporting] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [results, setResults] = useState<Record<string, PhotoResult>>({});
  const [processingFailures, setProcessingFailures] = useState<Record<string, string>>({});
  /** 已移除、等待 Undo 到期后再释放的图片。 */
  const pendingRemovalsRef = useRef(
    new Map<string, { asset: PhotoAsset; result?: PhotoResult; index: number }>(),
  );
  const preset = ID_PHOTO_PRESETS.find(p => p.id === presetId) ?? DEFAULT_ID_PHOTO_PRESET;
  const selected = assets.find(a => a.id === selectedId) ?? assets[0];
  const locked = importing || processing;
  const context = `${mode}:${presetId}:${axis}:${targetText}:${settingsVersion}`;
  const effectiveResults = useMemo(() => activePhotoResults(assets, results, context), [assets, results, context]);
  const modeState = deriveModeState({ assetCount: assets.length, processedCount: Object.keys(effectiveResults).length, processing, progress });
  const targetFor = (asset: PhotoAsset) => mode === "fixed" ? preset : resizeDimensions(asset, axis, targetText);
  const targetStatus = (asset: PhotoAsset) => {
    try { const size = targetFor(asset); return `${size.width} × ${size.height} px`; }
    catch (error) { return translateError(t, error) || t("err.idPhoto.invalidDimensions"); }
  };
  const inputInvalid = mode !== "fixed" && !validTarget(targetText);
  const hasValidTarget = mode === "fixed" || assets.some(asset => {
    try { targetFor(asset); return true; } catch { return false; }
  });

  useEffect(() => { assetsRef.current = assets; }, [assets]);
  useEffect(() => () => {
    importGeneration.current++;
    batch.cancel();
    assetsRef.current.forEach(releasePhoto);
    pendingRemovalsRef.current.forEach((pending) => releasePhoto(pending.asset));
    pendingRemovalsRef.current.clear();
  }, [batch]);
  useEffect(() => {
    if (active) return;
    batch.cancel();
    busy.current = false;
    // Route visibility is external to the editor; reset its feedback on the next tick.
    const timer = window.setTimeout(() => setProcessing(false), 0);
    return () => window.clearTimeout(timer);
  }, [active, batch]);

  const failureText = (failure: PhotoImportFailure) =>
    failure.code ? t(failure.code) : failure.message ?? "";
  const addFiles = async (files: readonly File[]) => {
    if (!files.length || busy.current) return;
    busy.current = true;
    setImporting(true);
    const generation = ++importGeneration.current;
    const imported = await importPhotos(files, () => importGeneration.current === generation);
    if (imported.cancelled) return;
    const added = imported.loaded.map(asset => ({ ...asset, sequence: ++sequenceRef.current }));
    if (added.length) {
      const combined = [...assetsRef.current, ...added];
      assetsRef.current = combined;
      setAssets(combined);
      setSelectedId(current => current || added[0].id);
      setTargetText(current => current || String(added[0].width));
    }
    if (imported.failures.length) {
      toast.error(t("idPhoto.importFailed", imported.failures.length), {
        description: imported.failures
          .slice(0, 3)
          .map((failure) => `${failure.name}: ${failureText(failure)}`)
          .join("; "),
      });
    }
    busy.current = false;
    setImporting(false);
  };
  const finalizeRemoved = (id: string) => {
    const pending = pendingRemovalsRef.current.get(id);
    if (!pending) return;
    pendingRemovalsRef.current.delete(id);
    releasePhoto(pending.asset);
  };
  const restoreRemoved = (id: string) => {
    const pending = pendingRemovalsRef.current.get(id);
    if (!pending) return;
    pendingRemovalsRef.current.delete(id);
    const next = [...assetsRef.current];
    if (next.some((asset) => asset.id === id)) return;
    next.splice(Math.min(pending.index, next.length), 0, pending.asset);
    next.sort((a, b) => a.sequence - b.sequence);
    assetsRef.current = next;
    setAssets(next);
    if (pending.result) {
      setResults((current) => ({ ...current, [id]: pending.result! }));
    }
    setSelectedId(id);
  };
  const clearAll = () => {
    importGeneration.current++;
    batch.cancel();
    assets.forEach(releasePhoto);
    pendingRemovalsRef.current.forEach((pending) => releasePhoto(pending.asset));
    pendingRemovalsRef.current.clear();
    assetsRef.current = [];
    setAssets([]); setSelectedId(""); setResults({}); setProcessingFailures({});
  };
  const remove = (asset: PhotoAsset) => {
    if (locked) return;
    const index = assetsRef.current.findIndex((entry) => entry.id === asset.id);
    if (index < 0) return;
    pendingRemovalsRef.current.set(asset.id, {
      asset,
      result: results[asset.id],
      index,
    });
    const remaining = assetsRef.current.filter(a => a.id !== asset.id);
    assetsRef.current = remaining;
    setAssets(remaining);
    setResults(current => { const next = { ...current }; delete next[asset.id]; return next; });
    setProcessingFailures(current => {
      if (!(asset.id in current)) return current;
      const next = { ...current };
      delete next[asset.id];
      return next;
    });
    showRemovalToast({
      message: t("common.imageRemoved"),
      undoLabel: t("common.undo"),
      onUndo: () => restoreRemoved(asset.id),
      onExpire: () => finalizeRemoved(asset.id),
    });
  };
  const changeCrop = useCallback((id: string, crop: CropPosition) => {
    setAssets(current => current.map(asset => asset.id === id ? { ...asset, crop, revision: asset.revision + 1 } : asset));
  }, []);
  const changeSetting = (update: () => void) => { update(); setSettingsVersion(v => v + 1); };
  const encodeAsset = async (asset: PhotoAsset) => {
    const target = targetFor(asset);
    const rect = mode === "fixed" ? cropGeometry(asset, target, asset.crop).rect : { x: 0, y: 0, width: asset.width, height: asset.height };
    return { ...await encodePhoto(asset.image, rect, target, asset.file, asset.sequence), context, revision: asset.revision };
  };
  const failureMap = (failures: readonly { item: PhotoAsset; error: unknown }[]) =>
    Object.fromEntries(failures.map(({ item, error }) => [
      item.id,
      translateError(t, error) || t("img.errUnknown"),
    ]));
  const processAll = async () => {
    if (busy.current || inputInvalid || !hasValidTarget || !assets.length || !active) return;
    busy.current = true;
    setProcessing(true); setProgress({ current: 0, total: assets.length });
    setProcessingFailures({});
    try {
      const output = await batch.run(assets, encodeAsset, (current, total) => setProgress({ current, total }));
      if (!batch.current(output.id) || output.cancelled) return;
      setResults(Object.fromEntries(output.results.map(({ item, result }) => [item.id, result])));
      setProcessingFailures(failureMap(output.failures));
      if (output.failures.length) toast.error(
        t("idPhoto.processPartial", output.results.length, output.failures.length),
        {
          description: t(
            "idPhoto.processPartialBody",
            output.failures
              .map(({ item, error }) => `${item.file.name}: ${translateError(t, error) || t("img.errUnknown")}`)
              .join("; "),
          ),
        },
      );
      else toast.success(t("idPhoto.processDone", output.results.length));
    } finally {
      busy.current = false; setProcessing(false);
    }
  };
  const retry = async (asset: PhotoAsset) => {
    if (busy.current || processing || !active) return;
    busy.current = true;
    setRetryingId(asset.id);
    try {
      const output = await batch.run([asset], encodeAsset);
      if (!batch.current(output.id) || output.cancelled) return;
      if (output.results.length) {
        setResults(current => ({ ...current, [asset.id]: output.results[0].result }));
        setProcessingFailures(current => {
          if (!(asset.id in current)) return current;
          const next = { ...current };
          delete next[asset.id];
          return next;
        });
      }
      if (output.failures.length) {
        setProcessingFailures(current => ({ ...current, ...failureMap(output.failures) }));
      }
    } finally {
      busy.current = false;
      setRetryingId(null);
    }
  };
  const stop = () => {
    batch.cancel(); busy.current = false; setProcessing(false);
    toast.info(t("idPhoto.stopped"), { description: t("idPhoto.stoppedBody") });
  };
  const download = async (outputs: readonly PhotoOutput[]) => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadPhotos(outputs);
    } catch {
      toast.error(t("img.errDownload"));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="app-shell image-app id-photo-app">
      <ToolHeader route="id-photo" trailing={assets.length ? <Popconfirm
        title={t("idPhoto.clearTitle")} description={t("idPhoto.clearDescription", assets.length)}
        onConfirm={clearAll} trigger={<Button variant="outline" disabled={locked}><Trash2 />{t("idPhoto.clearTrigger")}</Button>} /> : undefined} />
      <section className="id-photo-editor" aria-label={t("idPhoto.editorLabel")}>
        <div className="id-photo-heading"><div><h1>{t("idPhoto.title")}</h1><p>{t("idPhoto.lead")}</p></div><ToolTabs group="image" active="id-photo" /></div>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" multiple hidden
          onChange={event => { void addFiles(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
        {!assets.length ? <Card className="id-photo-empty"
          onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); void addFiles(Array.from(event.dataTransfer.files)); }}>
          <ImagePlus aria-hidden="true" /><h2>{t("idPhoto.emptyTitle")}</h2><p>{t("idPhoto.emptyHint")}</p>
          <Button size="lg" disabled={importing} onClick={() => input.current?.click()}>{importing ? <LoaderCircle className="spin" /> : <ImagePlus />} {importing ? t("idPhoto.importing") : t("idPhoto.selectImages")}</Button>
        </Card> : <div className="id-photo-workspace">
          <Card className="id-photo-list" aria-busy={importing || processing}><div className="id-photo-panel-heading"><h2>{t("idPhoto.listTitle", assets.length)}</h2><Button variant="outline" size="sm" disabled={locked} onClick={() => input.current?.click()}>{t("idPhoto.append")}</Button></div>
            <div className="id-photo-list-items">{assets.map(asset => <div className="id-photo-list-item" key={asset.id}>
              <Button variant="ghost" className="id-photo-select" disabled={locked} aria-pressed={selected?.id === asset.id} onClick={() => setSelectedId(asset.id)}>
                <img src={asset.url} alt="" /><span><strong>{asset.file.name}</strong><small>{asset.width} × {asset.height} px</small><small>{targetStatus(asset)}{effectiveResults[asset.id] ? t("idPhoto.doneSuffix") : ""}</small>{processingFailures[asset.id] && <small className="id-photo-error" title={processingFailures[asset.id]}>{t("img.errProcessing")}</small>}</span>
              </Button>{processingFailures[asset.id] && <Button variant="ghost" size="icon" disabled={locked || retryingId === asset.id} aria-label={`${t("common.retry")} ${asset.file.name}`} title={`${t("common.retry")} ${asset.file.name}`} onClick={() => void retry(asset)}>{retryingId === asset.id ? <LoaderCircle className="spin" /> : <RotateCcw />}</Button>}<Button variant="ghost" size="icon" disabled={locked} aria-label={t("idPhoto.remove", asset.file.name)} onClick={() => remove(asset)}><Trash2 /></Button>
            </div>)}</div>
          </Card>
          <Card className="id-photo-preview"><div className="id-photo-panel-heading"><h2>{mode === "fixed" ? t("idPhoto.previewCrop") : t("idPhoto.previewFull")}</h2><span>{selected && targetStatus(selected)}</span></div>
            {selected && (mode === "fixed" ? <CropPreview asset={selected} target={preset} disabled={locked} onChange={crop => changeCrop(selected.id, crop)} /> : <div className="id-photo-full"><img src={selected.url} alt={selected.file.name} /></div>)}
            <p id="id-photo-crop-help" className="id-photo-preview-help">{mode === "fixed" ? t("idPhoto.cropHelp") : t("idPhoto.fullHelp")}</p>
          </Card>
          <Card className="id-photo-settings"><h2>{t("idPhoto.settingsTitle")}</h2>
            <ToggleGroup type="single" value={mode} disabled={locked} aria-label={t("idPhoto.modeLabel")} onValueChange={value => { if (value && value !== mode) changeSetting(() => setMode(value)); }}>
              <ToggleGroupItem value="fixed">{t("idPhoto.modeFixed")}</ToggleGroupItem><ToggleGroupItem value="custom">{t("idPhoto.modeCustom")}</ToggleGroupItem>
            </ToggleGroup>
            {mode === "fixed" ? <>
              <ToggleGroup type="single" value={presetId} disabled={locked} aria-label={t("idPhoto.presetLabel")} onValueChange={value => {
                if (value && value !== presetId) changeSetting(() => {
                  setPresetId(value as IdPhotoPresetId);
                  setAssets(current => current.map(asset => ({ ...asset, crop: { ...CENTERED_CROP }, revision: asset.revision + 1 })));
                });
              }}>{ID_PHOTO_PRESETS.map(p => <ToggleGroupItem value={p.id} key={p.id}>{t(ID_PHOTO_PRESET_LABEL_KEY[p.id])}</ToggleGroupItem>)}</ToggleGroup>
              <div className="id-photo-size"><strong>{preset.width} × {preset.height}<span> px</span></strong><p>{t("idPhoto.ppiNote", preset.widthMm, preset.heightMm)}</p></div>
              <div className="id-photo-zoom-label"><label htmlFor="id-photo-zoom">{t("idPhoto.zoom")}</label><span>{Math.round((selected?.crop.zoom ?? 1) * 100)}%</span></div>
              <Slider id="id-photo-zoom" aria-label={t("idPhoto.zoom")} min={100} max={400} step={1} value={[Math.round((selected?.crop.zoom ?? 1) * 100)]} disabled={locked}
                onValueChange={([value]) => { if (selected) changeCrop(selected.id, cropGeometry(selected, preset, { ...selected.crop, zoom: value / 100 }).position); }} />
              <Button variant="outline" disabled={locked} onClick={() => { if (selected) changeCrop(selected.id, { ...CENTERED_CROP }); }}><RotateCcw />{t("idPhoto.resetPosition")}</Button>
              <p className="id-photo-note">{t("idPhoto.zoomNote")}</p>
            </> : <>
              <ToggleGroup type="single" value={axis} disabled={locked} aria-label={t("idPhoto.axisLabel")} onValueChange={value => { if (value && value !== axis) changeSetting(() => setAxis(value as "width" | "height")); }}>
                <ToggleGroupItem value="width">{t("idPhoto.axisWidth")}</ToggleGroupItem><ToggleGroupItem value="height">{t("idPhoto.axisHeight")}</ToggleGroupItem>
              </ToggleGroup>
              <label className="id-photo-input-label" htmlFor="id-photo-target">{t("idPhoto.targetLabel", axis === "width" ? t("idPhoto.axisWidthShort") : t("idPhoto.axisHeightShort"))}</label>
              <input className="id-photo-input" id="id-photo-target" inputMode="numeric" value={targetText} aria-invalid={inputInvalid} aria-describedby={inputInvalid ? "id-photo-input-error" : undefined} disabled={locked}
                onChange={event => changeSetting(() => setTargetText(event.target.value))} />
              <p className="id-photo-validation" id="id-photo-input-error">{inputInvalid ? t("err.idPhoto.invalidPixels") : selected && targetStatus(selected)}</p>
              <p className="id-photo-note">{t("idPhoto.customNote")}</p>
            </>}
            <div className="id-photo-action-slot" aria-live="polite">
              {processing ? <Button size="lg" variant="outline" onClick={stop}><LoaderCircle className="spin" />{t("img.stop", progress.current, progress.total)}</Button>
                : <Button size="lg" disabled={importing || inputInvalid || !hasValidTarget} onClick={() => void processAll()}>{importing ? t("idPhoto.importing") : t("img.processAll", assets.length)}</Button>}
              <span>{processing ? t("idPhoto.progressHeld") : Object.keys(effectiveResults).length ? t("idPhoto.resultsReady", Object.keys(effectiveResults).length) : t("idPhoto.outputNote")}</span>
            </div>
            <div className="id-photo-downloads">
              <Button variant="outline" disabled={locked || downloading || !selected || !effectiveResults[selected.id]} onClick={() => { if (selected && effectiveResults[selected.id]) void download([effectiveResults[selected.id]]); }}><Download />{t("img.downloadCurrent")}</Button>
              <Button variant="outline" disabled={locked || downloading || !modeState.actions.canDownload} onClick={() => void download(assets.flatMap(asset => effectiveResults[asset.id] ? [effectiveResults[asset.id]] : []))}>{downloading ? <LoaderCircle className="spin" /> : <Download />}{t(downloading ? "img.packaging" : Object.keys(effectiveResults).length > 3 ? "img.downloadZip" : "img.downloadAll")}</Button>
            </div>
          </Card>
        </div>}
      </section>
      <ToolSeoContent tool="id-photo" /><LicenseFooter />
    </main>
  );
}
