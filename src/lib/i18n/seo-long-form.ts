/**
 * 工具页正文 SEO 长文的**三语数据源**。
 *
 * 与 `seo-content.ts`（元数据：标题/描述/关键词/JSON-LD）分开，是因为这里的
 * 内容是面向读者的成段说明文字，两种数据的消费方与更新节奏都不同；放在同一个
 * 文件里会让元数据被长文淹没。
 *
 * 与语言数据模块一样不得 import React 或浏览器全局。
 */
import type { LocaleCode } from "./locales";

/** 组件对外暴露的工具标识（与 `ToolRoute` 不完全一一对应：压缩与水印各自成组）。 */
export type SeoContentTool =
  | "video"
  | "video-compress"
  | "compress"
  | "watermark"
  | "a4"
  | "id-photo";

export type SeoDetail = {
  readonly title: string;
  readonly text: string;
};

export type SeoLongForm = {
  readonly eyebrow: string;
  readonly title: string;
  readonly introduction: string;
  readonly details: readonly SeoDetail[];
};

export type MultilingualSeoLongForm = Record<
  LocaleCode,
  Record<SeoContentTool, SeoLongForm>
>;

export const SEO_LONG_FORM: MultilingualSeoLongForm = {
  en: {
    video: {
      eyebrow: "How to use",
      title: "Extract a video frame at full resolution",
      introduction:
        "Pull a frame from MP4, WebM or MOV and export PNG, JPG or WebP at original resolution.",
      details: [
        {
          title: "Extract a frame",
          text: "Import a video, locate the frame via timeline, arrow keys or step buttons, pick format and quality, and export.",
        },
        {
          title: "Resolution",
          text: "Original width and height, no scaling or cropping. PNG suits crisp or transparent frames; JPG/WebP shrink via quality.",
        },
        {
          title: "No upload",
          text: "Decoding, preview and export stay in the browser, nothing uploaded; good for private or unreleased footage.",
        },
      ],
    },
    "video-compress": {
      eyebrow: "How to use",
      title: "Compress video to WebM",
      introduction:
        "Re-encode a video to WebM at your bitrate, with proportional scaling and original audio, in the browser.",
      details: [
        {
          title: "Bitrate and size",
          text: "Bitrate sets file size; aspect ratio is kept. Settings stay on this device.",
        },
        {
          title: "Original audio",
          text: "WebM keeps original audio. Encoding plays the video once, taking about its length.",
        },
        {
          title: "No upload",
          text: "Decode, encode and download in this tab; no account or server.",
        },
      ],
    },
    compress: {
      eyebrow: "How to use",
      title: "Bulk-compress PNG, JPG and WebP",
      introduction:
        "Batch-compress PNG, JPG, JPEG and WebP locally, for websites, email, social media and storage.",
      details: [
        {
          title: "Adaptive PNG",
          text: "Icons, screenshots and flat art use colour quantisation; photos use lossless OxiPNG, balancing size and quality.",
        },
        {
          title: "JPG and WebP",
          text: "Adjust quality for all at once and download together; if output would be larger, the original is kept.",
        },
        {
          title: "Local and offline",
          text: "Runs in the browser with no account; after the first cached visit it works offline.",
        },
      ],
    },
    watermark: {
      eyebrow: "How to use",
      title: "Add text watermarks in bulk",
      introduction:
        "Add text watermarks to PNG/JPG/JPEG/WebP in bulk; adjust size, opacity, angle, then download all.",
      details: [
        {
          title: "Bulk watermarks",
          text: "Apply one watermark to many photos, design files or product shots — for copyright, samples and documents.",
        },
        {
          title: "Size, format, alpha",
          text: "Keeps pixel size and format; PNG alpha is preserved, never filled white.",
        },
        {
          title: "Private, local",
          text: "All processing in the browser, never uploaded — good for client assets and internal documents.",
        },
      ],
    },
    a4: {
      eyebrow: "How to use",
      title: "A4 image layout and print",
      introduction:
        "Flow local images onto A4 by images-per-row with row heights matching aspect ratio; adjust margins and print 210×297 mm.",
      details: [
        {
          title: "Images per row",
          text: "1–6 per row in order, original proportions kept; row height follows the tallest, overflow goes to the next page.",
        },
        {
          title: "Exact A4 print",
          text: "A dedicated stylesheet hides the interface; the sheet is exactly 210×297 mm, with margins from page padding only.",
        },
        {
          title: "Stays local",
          text: "Local Blob URLs only, never uploaded — for group photos, ID sheets and screenshots.",
        },
      ],
    },
    "id-photo": {
      eyebrow: "How to use",
      title: "Crop ID photos or scale down",
      introduction:
        "Pick a one- or two-inch preset and drag or zoom to crop, or set a custom width/height to scale the image down. Files stay local.",
      details: [
        {
          title: "Fixed sizes",
          text: "One inch 295 × 413 px, two inch 413 × 579 px. Drag, zoom or reset per photo; zooming in may soften it.",
        },
        {
          title: "Custom only shrinks",
          text: "Set one side; the other scales and rounds. Full image kept, no enlarging, undersized sources explained. Settings changes need reprocessing; format/transparency kept.",
        },
        {
          title: "Pixels and downloads",
          text: "Millimetres at 300 PPI, no print density metadata. Sizing/cropping only — check background and portrait rules for your use. Up to 3 download singly; more as a ZIP, or any image alone.",
        },
      ],
    },
  },
  "zh-CN": {
    "id-photo": {
      eyebrow: "使用说明",
      title: "证件照：常用尺寸裁切与自定义等比缩放",
      introduction: "选一寸或二寸预设，拖动缩放定位裁切；或按宽/高等比缩小整图。",
      details: [
        {
          title: "固定尺寸",
          text: "一寸 295×413、二寸 413×579 px；可拖动、缩放、重置，放大可能变模糊，每张单独构图。",
        },
        {
          title: "只缩小",
          text: "指定宽或高，另一边自动取整；保留全图、不可放大，原图不足会提示原因。改设置需重处理，保持原格式与透明区域。",
        },
        {
          title: "尺寸与下载",
          text: "毫米按 300 PPI 换算，不写打印密度元数据；仅处理尺寸与裁切，背景与人像要求视用途而定。1–3 张逐张下载，更多自动打 ZIP，单张也可下载。",
        },
      ],
    },
    video: {
      eyebrow: "使用说明",
      title: "在线视频取帧：逐帧截图并导出原始画质图片",
      introduction: "从 MP4、WebM、MOV 提取单帧，原分辨率导出 PNG/JPG/WebP。",
      details: [
        {
          title: "提取方法",
          text: "导入视频，用时间轴、方向键或逐帧按钮定位，选好格式与质量后导出当前帧。",
        },
        {
          title: "分辨率",
          text: "按原始宽高导出，不缩放不裁剪；PNG 适清晰与透明图，JPG/WebP 可调质量减小体积。",
        },
        {
          title: "隐私",
          text: "解码、预览、导出都在浏览器内，不上传；适合私密录像与未公开素材。",
        },
      ],
    },
    "video-compress": {
      eyebrow: "使用说明",
      title: "在线视频压缩：在浏览器里重新编码为 WebM",
      introduction: "本地视频按码率与等比缩放重编码为 WebM，保留原音轨，浏览器内完成。",
      details: [
        {
          title: "码率",
          text: "输出保持原宽高比，体积随码率变化；设置只存本机。",
        },
        {
          title: "音轨",
          text: "保留原音轨；重编码播放一遍，耗时约等于视频时长。",
        },
        {
          title: "本地",
          text: "解码、编码、下载都在本页完成，无需账户或服务器。",
        },
      ],
    },
    compress: {
      eyebrow: "使用说明",
      title: "在线图片压缩：批量减小 PNG、JPG 与 WebP 体积",
      introduction: "批量压缩 PNG、JPG、JPEG、WebP，适合网站、邮件、社交与存储。",
      details: [
        {
          title: "PNG 优化",
          text: "图标、截图、透明插画用颜色量化；连续色调用 OxiPNG 无损，兼顾体积与画质。",
        },
        {
          title: "JPG/WebP",
          text: "统一调整质量并批量下载；若未变小则保留原文件。",
        },
        {
          title: "离线",
          text: "读取、编码、下载都在浏览器内，无需账户；缓存后可离线。",
        },
      ],
    },
    watermark: {
      eyebrow: "使用说明",
      title: "在线图片加水印：批量添加可调节的文字水印",
      introduction:
        "批量给 PNG/JPG/JPEG/WebP 加文字水印，实时调大小、透明度、角度并全部下载。",
      details: [
        {
          title: "批量",
          text: "多张照片、设计稿或商品图共用同一水印，适合版权、样片保护与流转。",
        },
        {
          title: "原图",
          text: "输出保持原尺寸与格式；PNG 保留透明，背景不填白。",
        },
        {
          title: "本地",
          text: "预览、合成、导出在浏览器内完成，不上传；适合客户与内部文件。",
        },
      ],
    },
    a4: {
      eyebrow: "使用说明",
      title: "图片 A4 排版：按每行张数流动排版并打印",
      introduction:
        "按每行张数把图片流动排入 A4，行高随宽高比；可调页边距并打印 210×297 mm。",
      details: [
        {
          title: "张数",
          text: "每行 1–6 张，按导入顺序保持原比例；行高随该行最高图片，超出自动分页。",
        },
        {
          title: "A4",
          text: "打印专用样式隐藏界面；版面 210×297 mm，边距来自页内边距，不叠加默认边距。",
        },
        {
          title: "本地",
          text: "图片只经本地 Blob URL 处理，不上传；适合合影、证件照与截图。",
        },
      ],
    },
  },
  ja: {
    video: {
      eyebrow: "使い方",
      title: "動画から元解像度でフレームを書き出す",
      introduction:
        "MP4・WebM・MOV から 1 コマを取り出し、元解像度のまま PNG・JPG・WebP で書き出します。",
      details: [
        {
          title: "取り出し方",
          text: "動画を読み込み、タイムライン・矢印キー・コマ送りで位置を合わせ、形式と品質を選んで書き出します。",
        },
        {
          title: "解像度",
          text: "幅と高さは動画のまま、拡大縮小・トリミングなし。PNG は鮮明な画面・透過向き、JPG・WebP は品質でサイズ調整。",
        },
        {
          title: "端末内",
          text: "デコード・プレビュー・書き出しはブラウザ内で、サーバーへ送信しません。私的な録画や未公開素材向き。",
        },
      ],
    },
    "video-compress": {
      eyebrow: "使い方",
      title: "ブラウザで動画を WebM に圧縮",
      introduction:
        "ローカル動画を指定ビットレートと等比縮小で WebM に再エンコードし、元の音声を保持。すべてブラウザ内。",
      details: [
        {
          title: "ビットレート",
          text: "目標ビットレートでサイズ決定、縦横比は保持。設定は端末内に残ります。",
        },
        {
          title: "音声",
          text: "元の音声を保持。一度再生して録画するため、動画の長さ程度かかります。",
        },
        {
          title: "端末内",
          text: "デコード・再エンコード・保存はこのタブ内。アカウントもサーバーも不要です。",
        },
      ],
    },
    compress: {
      eyebrow: "使い方",
      title: "PNG・JPG・WebP を一括圧縮",
      introduction:
        "PNG・JPG・JPEG・WebP をブラウザ内で一括圧縮。サイト・メール・SNS・保管に。",
      details: [
        {
          title: "PNG 自動選択",
          text: "アイコン・スクショ・透過絵は色数削減、連続階調は可逆 OxiPNG を優先し画質とサイズを両立。",
        },
        {
          title: "JPG・WebP",
          text: "JPG・JPEG・WebP の品質を一括調整して保存。小さくならない場合は元を残します。",
        },
        {
          title: "オフライン",
          text: "ブラウザ内で完結しアカウント不要。初回キャッシュ後はオフラインでも使えます。",
        },
      ],
    },
    watermark: {
      eyebrow: "使い方",
      title: "テキスト透かしを一括追加",
      introduction:
        "PNG・JPG・JPEG・WebP に透かしを一括追加。サイズ・不透明度・角度を調整しまとめて保存。",
      details: [
        {
          title: "一括",
          text: "写真・デザイン・商品画像に同じ透かしを適用。著作権、サンプル保護、資料配布に。",
        },
        {
          title: "サイズと透過",
          text: "元のピクセルサイズと形式を保持。PNG はアルファを保ち、透過部分は白くなりません。",
        },
        {
          title: "端末内",
          text: "プレビュー・合成・書き出しはブラウザ内で送信なし。顧客素材や社内資料に。",
        },
      ],
    },
    a4: {
      eyebrow: "使い方",
      title: "画像を A4 に流し込んで印刷",
      introduction:
        "1 行の枚数で画像を A4 へ流し込み、行高は縦横比に追従。余白を調整し 210×297 mm で印刷。",
      details: [
        {
          title: "枚数指定",
          text: "横 1〜6 枚を読み込み順に元比率で配置。行高は最も高い画像、収まらない分は次ページへ。",
        },
        {
          title: "A4 印刷",
          text: "専用スタイルで画面を隠し、210×297 mm で印刷。余白はページ側で制御し、既定値は重ねません。",
        },
        {
          title: "端末内",
          text: "画像はローカル Blob URL のみで処理。集合写真、証明写真の面付け、スクショ整理に。",
        },
      ],
    },
    "id-photo": {
      eyebrow: "使い方",
      title: "証明写真：定番サイズのトリミングと等比縮小",
      introduction:
        "1 寸・2 寸プリセットでドラッグ・拡大縮小してトリミング、幅や高さ指定の等比縮小も可能。",
      details: [
        {
          title: "固定サイズ",
          text: "1 寸 295×413 px、2 寸 413×579 px。ドラッグ・等比拡大縮小・位置リセット対応、拡大で鮮明さ低下あり。構図は写真ごとに保存。",
        },
        {
          title: "縮小のみ",
          text: "幅か高さを指定すると他方は自動計算。拡大非対応、不足時は理由を表示。設定変更は再処理が必要、形式と透過は保持。",
        },
        {
          title: "サイズと保存",
          text: "ミリ単位は 300 PPI 換算で印刷密度メタデータなし。サイズとトリミングのみ扱うため背景・人物要件は用途別に確認。3 枚まで個別、4 枚以上は ZIP、現在の画像のみも保存可。",
        },
      ],
    },
  },
};

export const seoLongFormFor = (
  locale: LocaleCode,
  tool: SeoContentTool,
): SeoLongForm => SEO_LONG_FORM[locale][tool];
