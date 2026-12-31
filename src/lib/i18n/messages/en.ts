import type { Messages } from "../message-keys";

/**
 * 英语词条。站点**默认语言**，因此这些取值也是无前缀路径下实际显示的文案。
 *
 * 按英语检索与表达习惯撰写，不是中文的逐字直译（见 design.md 决策 8）。
 */
export const en = {
  "brand.name": "Offline Tools",
  "brand.homeLabel": "Offline Tools home",
  "header.navLabel": "Tool navigation",
  "header.privacyNote": "Processed locally · nothing uploaded",
  "header.themeToDark": "Switch to dark mode",
  "header.themeToLight": "Switch to light mode",
  "header.languageLabel": "Change language",

  "group.video": "Video",
  "group.image": "Images",

  "tool.home": "Offline Tools",
  "tool.video-frame": "Frame extractor",
  "tool.video-compress": "Video compressor",
  "tool.image-compress": "Image compressor",
  "tool.image-watermark": "Add watermark",
  "tool.id-photo": "ID photo",
  "tool.image-a4-layout": "A4 layout",

  "tabs.label": (group: string) => `${group} tool switch`,
  "links.related": "Related tools",
  "links.relatedNavLabel": "Related offline tools",

  "home.titleLine1": "Your files stay on your device.",
  "home.titleLine2": "The browser does the work.",
  "home.mapTitle": "One tab, six tools.",
  "home.mapNote": "Works offline; no account.",
  "home.mapLine.video-frame": "Pull a frame",
  "home.mapLine.video-compress": "Smaller WebM",
  "home.mapLine.image-compress": "Smaller images",
  "home.mapLine.image-watermark": "Text over a batch",
  "home.mapLine.id-photo": "One- and two-inch crops",
  "home.mapLine.image-a4-layout": "Images onto A4",
  "home.mapOut.video-frame": "PNG/JPG/WebP",
  "home.mapOut.video-compress": "WebM",
  "home.mapOut.image-compress": "PNG/JPG/WebP",
  "home.mapOut.image-watermark": "PNG/JPG/WebP",
  "home.mapOut.id-photo": "295×413 / 413×579",
  "home.mapOut.image-a4-layout": "A4 210×297 mm",

  "overlay.title": "Burn text onto the export",
  "overlay.textLabel": "Caption text",
  "overlay.textPlaceholder": "Enter caption text",
  "overlay.position": "Position",
  "overlay.positionTop": "Top center",
  "overlay.positionBottom": "Bottom center",
  "overlay.size": "Size",
  "overlay.sizeLabel": "Caption size",
  "overlay.textAriaLabel": "Caption text",

  "sampling.mode": "Sampling mode",
  "sampling.byInterval": "By time interval",
  "sampling.byStep": "By frame step",
  "sampling.byCount": "Even count",

  "footer.license": "GPL-3.0-or-later. Processed locally · Nothing uploaded",
  "footer.analyticsNote":
    "Baidu Analytics counts page views only; no files are uploaded",
  "footer.thirdParty": "Third-party licences",
  "footer.source": "Corresponding source",

  "pwa.offlineReady": "Ready to use offline",
  "pwa.offlineReadyBody": "Assets are cached on this device.",
  "pwa.updateReady": "A new version is cached",
  "pwa.updateReadyBody":
    "Takes effect next time you open it; won't interrupt your work.",

  "vc.previewLabel": "Video preview",
  "vf.leadLine1":
    "Import a video, step to a frame, export PNG, JPG or WebP at original resolution; works offline.",
  "vf.dropIdle": "Drop your video here",
  "vf.dropActive": "Release to import",
  "vf.selectVideo": "Choose video",
  "vf.formats": "MP4, WebM, MOV and other formats your browser can play",
  "vf.editorLabel": "Frame extraction workspace",
  "vf.editorTitle": "Pick a frame",
  "vf.previewLabel": "Video frame preview",
  "vf.resolutionReading": "Reading",
  "vf.timelineLabel": "Video timeline",
  "vf.prevFrame": "Previous frame",
  "vf.prevFrameTitle": "Previous frame (←)",
  "vf.pause": "Pause",
  "vf.play": "Play",
  "vf.playPauseTitle": "Play/pause (Space)",
  "vf.nextFrame": "Next frame",
  "vf.nextFrameTitle": "Next frame (→)",
  "vf.fps": "Frame rate",
  "vf.panelCurrent": "Current frame",
  "vf.timecodeHint": "h : m : s : frame",
  "vf.format": "Image format",
  "vf.formatLabel": "Image format",
  "vf.quality": "Image quality",
  "vf.qualityLabel": "Image quality",
  "vf.batch": "Batch extraction",
  "vf.batchOn": "On",
  "vf.batchOff": "Off",
  "vf.interval": "Interval (seconds)",
  "vf.intervalAria": "Sampling interval in seconds",
  "vf.step": "Every N frames",
  "vf.stepAria": "Sampling frame step",
  "vf.count": "Count",
  "vf.countAria": "Number of evenly spaced frames",
  "vf.stopExport": (current: number, total: number) =>
    `Stop exporting (${current}/${total})`,
  "vf.exported": "Saved to downloads",
  "vf.exportBatch": "Export batch frames (ZIP)",
  "vf.generating": "Generating…",
  "vf.exportFrame": "Export current frame",
  "vf.exportNoteBatch":
    "Samples frames by the chosen rule and saves them at original resolution as a ZIP.",
  "vf.exportNoteSingle":
    "Exported at original resolution; no scaling or cropping.",
  "vf.shortcutFrame": "frame",
  "vf.shortcutSpace": "Space",
  "vf.shortcutPlay": "play / pause",
  "vf.resetTitle": "Choose a different video?",
  "vf.resetDescription": "Current video and preview progress will be cleared.",
  "vf.resetConfirm": "Choose again",
  "vf.resetTrigger": "Choose again",
  "vf.errPickVideo": "Choose a video file your browser can play",
  "vf.errPickVideoBody":
    "Current video unchanged. Try an MP4, WebM or MOV file.",
  "vf.errCanvas": "Could not create a canvas",
  "vf.errEncode": "Image encoding failed",
  "vf.errExportFailed": "Exporting the current frame failed",
  "vf.errExportFailedBody":
    "No file was created; video and position unchanged. Try another image format.",
  "vf.errBatchFailed": "Batch extraction failed",
  "vf.errBatchFailedBody":
    "No ZIP was created and sampled frames were discarded; video and settings unchanged. Try a shorter range or fewer frames.",
  "vf.cancelled": "Export cancelled",
  "vf.cancelledBody":
    "No ZIP was created; video and settings unchanged, so you can export again.",
  "vf.batchExported": (count: number) =>
    `Exported ${count} frame${count === 1 ? "" : "s"} (ZIP)`,
  "vf.batchExportedBody": "Saved to your downloads folder.",
  "vf.errPlayback":
    "The browser cannot play this video. Try a different codec or format.",

  "vc.leadLine1":
    "Pick bitrate and width, then re-encode video to WebM in the browser; works offline.",
  "vc.dropIdle": "Drop your video here",
  "vc.dropActive": "Release to import",
  "vc.selectVideo": "Choose video",
  "vc.dropNote":
    "Plays the video once and keeps the original audio track (experimental)",
  "vc.editorLabel": "Video compression workspace",
  "vc.editorTitle": "Compress and export",
  "vc.optionsTitle": "Compression options",
  "vc.bitrate": "Target bitrate",
  "vc.bitrateLow": "Low (about 1 Mbps)",
  "vc.bitrateMedium": "Medium (about 2.5 Mbps)",
  "vc.bitrateHigh": "High (about 6 Mbps)",
  "vc.targetWidth": "Target width (optional, blank keeps the original)",
  "vc.targetWidthLabel": "Target width in pixels",
  "vc.stop": "Stop compressing",
  "vc.start": "Start compressing",
  "vc.progress": "Compression progress",
  "vc.exported": (size: string) => `Exported ${size}`,
  "vc.reduced": (percent: number) => ` (${percent}% smaller than the original)`,
  "vc.increased": (percent: number) => ` (${percent}% larger than the original)`,
  "vc.exportNote":
    "Encoded live to WebM via MediaRecorder; the video plays once and keeps the original audio.",
  "vc.resetTitle": "Choose a different video?",
  "vc.resetDescription":
    "Current video and compression progress will be cleared.",
  "vc.resetConfirm": "Choose again",
  "vc.resetTrigger": "Choose again",
  "vc.errPickVideo": "Choose a video file your browser can play",
  "vc.errPickVideoBody":
    "Current video unchanged. Try an MP4, WebM or MOV file.",
  "vc.cancelled": "Compression cancelled",
  "vc.cancelledBody":
    "No WebM was created; video and bitrate settings unchanged, so you can start again.",
  "vc.errNoRecorder":
    "This browser does not support MediaRecorder; cannot export",
  "vc.errNoRecorderBody":
    "No file was created; video and settings unchanged. Try another browser.",
  "vc.errNoWebm": "This browser has no usable WebM encoder",
  "vc.errNoWebmBody":
    "No file was created; video and settings unchanged. Try another browser.",
  "vc.errCanvas": "Could not create a canvas.",
  "vc.errCapture": "Could not capture the video stream. Try another format.",
  "vc.errRecorder":
    "Could not create a recorder. Try another format or browser.",
  "vc.done": "Compression finished and saved to downloads",
  "vc.doneBody": (size: string) => `Output ${size}.`,
  "vc.errPlayback": "Could not play the video to compress it.",
  "vc.errPlaybackBody":
    "The browser cannot play this video. Try a different codec or format.",
  "a4.pageLabel": (n: number) => `A4 sheet ${n}`,
  "a4.itemIndex": (n: string) => `Image ${n} · `,
  "a4.moveUp": (name: string) => `Move ${name} up`,
  "a4.moveDown": (name: string) => `Move ${name} down`,
  "a4.remove": (name: string) => `Remove ${name}`,
  "a4.prevPage": "Previous page",
  "a4.pageOf": (current: number, total: number) => `Page ${current} of ${total}`,
  "a4.nextPage": "Next page",
  "a4.colsPerRow": "Images per row",
  "a4.colsOptionLabel": (cols: number) => `${cols} per row`,
  "a4.colsOptionText": (cols: number) => `${cols}`,
  "a4.decodeFailed": (count: number) =>
    `${count} image${count === 1 ? "" : "s"} could not be decoded and ${count === 1 ? "was" : "were"} skipped`,
  "a4.decodeFailedOne": (name: string) => `Could not decode and skipped: ${name}`,
  "a4.printDisabledTitle": "Import images first",
  "a4.print": (pages: number) =>
    `Print A4 layout (${pages} page${pages === 1 ? "" : "s"})`,
  "a4.clearTitle": "Clear all images?",
  "a4.clearDescription": (count: number) =>
    count === 1
      ? "This image will be removed."
      : `All ${count} images will be removed.`,
  "a4.clearConfirm": "Clear all",
  "a4.clearTrigger": "Clear images",
  "a4.emptyTitle": "Import images first",
  "a4.emptyHint": "Drop images here or click to choose (multiple allowed).",
  "a4.selectImages": "Choose images",
  "a4.emptyNote": "Formats your browser can decode · processed locally",
  "a4.listTitle": "Images to lay out",
  "a4.itemCount": (count: number) =>
    `${count} image${count === 1 ? "" : "s"}`,
  "a4.add": "Add",
  "a4.previewTitle": "A4 page preview",
  "a4.previewMeta": (margin: number, cols: number, rows: number) =>
    `A4 · ${margin}mm margins · ${cols} per row · ${rows} row${rows === 1 ? "" : "s"}`,
  "a4.settingsTitle": "Print settings",
  "a4.colsLabel": "Images per row",
  "a4.colsHint":
    "Set images per row; images flow in at their aspect ratio and row height follows the tallest.",
  "a4.margin": "Page margins",
  "idPhoto.cropPreviewLabel":
    "Crop preview: drag to position, arrow keys to nudge, Shift to move faster",

  "common.confirm": "Confirm",
  "common.cancel": "Cancel",
  "common.undo": "Undo",
  "common.retry": "Retry",
  "common.importing": "Importing…",
  "common.imageRemoved": "Image removed",
  "err.idPhoto.invalidPixels": "Enter a positive whole number of pixels",
  "err.idPhoto.cannotUpscale":
    "Proportional scaling only shrinks; reduce the target size",
  "err.idPhoto.canvasFailed":
    "Could not create the image canvas. Try a smaller size.",
  "err.idPhoto.encodeFailed":
    "The browser could not encode the image. Please try again.",
  "err.idPhoto.unsupportedOutputFormat":
    "This browser cannot output the original format. Choose a different one.",
  "err.idPhoto.decodeFailed":
    "This browser cannot decode the file. Choose a valid PNG, JPG or WebP.",
  "err.idPhoto.invalidDimensions": "The image dimensions are not valid",
  "err.idPhoto.tooManyPixels":
    "The source image exceeds 60 megapixels and is not processed",
  "err.idPhoto.notAcceptedFormat": "Choose a PNG, JPG or WebP file",
  "err.png.loadFailed": "The PNG compression module failed to load",
  "err.png.timeout": "PNG compression timed out",
  "err.png.cancelled": "PNG compression was cancelled",
  "err.png.invalidPng": "The chosen file is not a valid PNG image",
  "err.png.compressFailed": "PNG compression failed",
  "idPhotoPreset.oneInch": "1 inch",
  "idPhotoPreset.twoInch": "2 inch",
  "idPhoto.importFailed": (count: number) =>
    `${count} image${count === 1 ? "" : "s"} could not be imported`,
  "idPhoto.processPartial": (done: number, failed: number) =>
    `${done} done, ${failed} not processed`,
  "idPhoto.processPartialBody": (details: string) =>
    `${details}. Originals and settings were kept; adjust and try again.`,
  "idPhoto.processDone": (count: number) => `${count} images processed`,
  "idPhoto.stopped": "Processing stopped",
  "idPhoto.stoppedBody":
    "Temporary results were discarded; originals, compositions and settings were kept, so you can start again.",
  "img.errEncode": "The browser could not encode this image",
  "img.errTooManyPixels": "Over 60 megapixels, so it is not processed",
  "img.errDecode": "This browser cannot decode it",
  "img.errCanvas": "Could not create the image canvas",
  "img.badgeQuantised": "PNG-8 + OxiPNG",
  "img.badgeLossless": "OxiPNG lossless",
  "img.badgeAlreadyOptimal": "Already optimal",
  "img.badgeSample": "Sample",
  "img.badgeWebpAuto": "WebP adaptive quality",
  "img.badgeJpegAuto": "JPEG adaptive quality",
  "img.badgeOriginalSizeWatermark": "Original-size text watermark",
  "img.errPickImages": "Choose PNG, JPG or WebP images",
  "img.importFailed": (count: number) =>
    `${count} image${count === 1 ? "" : "s"} could not be imported`,
  "img.errProcessing": "Processing failed",
  "img.errUnknown": "An unknown error occurred",
  "img.cancelled": "Processing cancelled",
  "img.cancelledBody": (remaining: number) =>
    `Finished images stay in the list; the remaining ${remaining} were not processed and you can restart at any time.`,
  "img.done": (count: number) =>
    `${count} image${count === 1 ? "" : "s"} processed`,
  "img.partial": (done: number, failed: number) =>
    `${done} done, ${failed} failed`,
  "img.partialBody":
    "Failed images stay in the list so you can adjust settings and retry; imported images are never lost.",
  "img.clearTitle": "Clear all images?",
  "img.clearDescription": (count: number) =>
    count === 1
      ? "This image will be removed along with its result."
      : `All ${count} images will be removed along with their results.`,
  "img.clearConfirm": "Clear all",
  "img.clearTrigger": "Clear images",
  "img.titleCompress": "Image compression",
  "img.titleWatermark": "Add an image watermark",
  "img.leadCompress": "Compress and quantise in this browser; nothing is uploaded.",
  "img.leadWatermark": "Add text watermarks in bulk; nothing is uploaded.",
  "img.dropIdle": "Drop images here",
  "img.selectImages": "Choose images",
  "img.acceptedFormats": "PNG, JPG, WebP · max 60 megapixels each",
  "img.listTitle": "Images to process",
  "img.itemCount": (count: number) =>
    `${count} image${count === 1 ? "" : "s"}`,
  "img.add": "Add",
  "img.remove": "Remove",
  "img.previewOriginal": "Original preview",
  "img.previewWatermark": "Watermark preview",
  "img.noneSelected": "None selected",
  "img.previewLabel": "Image watermark preview",
  "img.processing": "Processing",
  "img.compressSettings": "Compression settings",
  "img.watermarkText": "Text watermark",
  "img.watermarkTextLabel": "Watermark text",
  "img.compressQuality": "Compression quality",
  "img.outputQuality": "Output quality",
  "img.fontSize": "Text size",
  "img.watermarkStrength": "Watermark strength",
  "img.angle": "Angle",
  "img.compressNote":
    "PNG picks quantisation or lossless; JPG/WebP never grow.",
  "img.watermarkNote":
    "Keeps original size and format; PNG transparency is not filled white.",
  "img.stop": (current: number, total: number) => `Stop processing (${current}/${total})`,
  "img.processAll": (count: number) =>
    count === 1 ? "Process image" : `Process all ${count}`,
  "img.doneCount": (count: number) => `${count} done`,
  "img.retryCount": (count: number) => `${count} to retry`,
  "img.savedBytes": (size: string) => `Saved ${size}`,
  "img.outputBytes": (size: string) => `Output ${size}`,
  "img.downloadAll": "Download all",
  "img.downloadZip": "Download ZIP",
  "img.packaging": "Creating ZIP…",
  "img.errDownload": "Download failed; results kept. Please try again.",
  "img.downloadCurrent": "Download current image",

  "idPhoto.clearTitle": "Clear all images?",
  "idPhoto.clearDescription": (count: number) =>
    `All ${count} images will be removed along with their compositions and results.`,
  "idPhoto.clearTrigger": "Clear images",
  "idPhoto.editorLabel": "ID photo editor",
  "idPhoto.title": "ID photo",
  "idPhoto.lead":
    "Crop to a standard size, or scale proportionally to a custom size.",
  "idPhoto.emptyTitle": "Choose the photos to process",
  "idPhoto.emptyHint": "PNG, JPG and WebP; import several at once.",
  "idPhoto.importing": "Importing images…",
  "idPhoto.selectImages": "Choose images",
  "idPhoto.listTitle": (count: number) => `Images · ${count}`,
  "idPhoto.append": "Add images",
  "idPhoto.doneSuffix": " · Done",
  "idPhoto.remove": (name: string) => `Remove ${name}`,
  "idPhoto.previewCrop": "Crop preview",
  "idPhoto.previewFull": "Full image preview",
  "idPhoto.cropHelp":
    "Drag the image to reposition; arrow keys nudge, Shift moves faster.",
  "idPhoto.fullHelp":
    "Keeps the whole image and scales it by the original aspect ratio.",
  "idPhoto.settingsTitle": "Size settings",
  "idPhoto.modeLabel": "Size mode",
  "idPhoto.modeFixed": "Standard sizes",
  "idPhoto.modeCustom": "Custom scaling",
  "idPhoto.presetLabel": "ID photo size",
  "idPhoto.ppiNote": (widthMm: number, heightMm: number) =>
    `${widthMm} × ${heightMm} mm · converted at 300 PPI`,
  "idPhoto.zoom": "Image zoom",
  "idPhoto.resetPosition": "Reset position",
  "idPhoto.zoomNote":
    "Image keeps its ratio and covers the crop frame; enlarging may soften it.",
  "idPhoto.axisLabel": "Dimension to set",
  "idPhoto.axisWidthShort": "width",
  "idPhoto.axisWidth": "By width",
  "idPhoto.axisHeightShort": "height",
  "idPhoto.axisHeight": "By height",
  "idPhoto.targetLabel": (axis: string) => `Target ${axis} (px)`,
  "idPhoto.customNote":
    "The other side is scaled from the original ratio; full image kept, no enlarging.",
  "idPhoto.progressHeld": "Processing; originals and compositions kept",
  "idPhoto.resultsReady": (count: number) => `${count} results ready to download`,
  "idPhoto.outputNote": "Output keeps the original format",

} satisfies Messages;
