import { ToolHeader } from "@/components/tool-header";
import { LicenseFooter } from "@/components/license-footer";
import { groupLabelKey, toolLabelKey } from "@/lib/i18n/label-keys";
import { useLocale } from "@/lib/i18n/locale-context";
import type { MessageKey } from "@/lib/i18n/message-keys";
import { toolHref } from "@/lib/i18n/routes";
import { toolGroupForRoute, type ToolRoute } from "@/lib/tool-navigation";
import { navigateToTool } from "@/lib/tool-navigation";

/**
 * 首页：6 张工具卡片的 Bento 目录。
 *
 * 首行放置高频的「切帧」与「图片压缩」两张主卡，次行放置其余四项工具；
 * 每张卡片内嵌对应工具的真实能力切片，消除“进来不知道选哪个”的决策成本。
 *
 * 压缩样本的数字来自实际运行：public/og.png（895,139 B，1200 × 630）
 * 经图片压缩工具得到 public/samples/og.png（125,452 B），2026-10-28 测量。
 */
const SAMPLE = {
  original: "874 KB",
  compressed: "123 KB",
  saved: "-86%",
} as const;

const FEATURED_TOOLS: readonly ToolRoute[] = ["video-frame", "image-compress"];
const STANDARD_TOOLS: readonly ToolRoute[] = [
  "video-compress",
  "id-photo",
  "image-watermark",
  "image-a4-layout",
];

function ToolMicroSlice({ route, outText }: { route: ToolRoute; outText: string }) {
  switch (route) {
    case "video-frame":
      return (
        <div className="bento-slice bento-slice--frame" aria-hidden="true">
          <svg className="bento-svg" viewBox="0 0 120 24" fill="none">
            <rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" strokeOpacity="0.35" />
            <rect x="26" y="4" width="20" height="16" rx="2" stroke="currentColor" strokeOpacity="0.35" />
            <rect x="50" y="2" width="22" height="20" rx="2" className="bento-svg-accent" strokeWidth="1.5" />
            <rect x="76" y="4" width="20" height="16" rx="2" stroke="currentColor" strokeOpacity="0.35" />
            <rect x="100" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeOpacity="0.35" />
            <line x1="61" y1="0" x2="61" y2="24" className="bento-svg-accent" strokeWidth="1.5" />
          </svg>
          <span className="bento-mono">00:14:08:12 · 24 FPS</span>
        </div>
      );
    case "image-compress":
      return (
        <div className="bento-slice bento-slice--compress" aria-hidden="true">
          <span className="bento-mono">{SAMPLE.original}</span>
          <span className="bento-bar-track">
            <span className="bento-bar-fill" style={{ width: "18%" }} />
          </span>
          <span className="bento-mono bento-mono--accent">
            {SAMPLE.compressed} ({SAMPLE.saved})
          </span>
        </div>
      );
    case "video-compress":
      return (
        <div className="bento-slice" aria-hidden="true">
          <svg className="bento-svg bento-svg--sm" viewBox="0 0 64 20" fill="none">
            <rect x="2" y="5" width="24" height="10" rx="2" fill="currentColor" fillOpacity="0.22" />
            <path d="M30 10H38M38 10L35 7M38 10L35 13" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round" />
            <rect x="42" y="5" width="12" height="10" rx="2" className="bento-svg-fill" />
          </svg>
          <span className="bento-mono">MP4 / WebM → WebM</span>
        </div>
      );
    case "id-photo":
      return (
        <div className="bento-slice" aria-hidden="true">
          <svg className="bento-svg bento-svg--sm" viewBox="0 0 36 24" fill="none">
            <rect x="10" y="3" width="16" height="18" rx="1.5" stroke="currentColor" strokeOpacity="0.45" />
            <circle cx="18" cy="10" r="2.6" stroke="currentColor" strokeWidth="1.2" />
            <path d="M13.5 18C13.5 15.6 15.4 14.3 18 14.3C20.6 14.3 22.5 15.6 22.5 18" stroke="currentColor" strokeWidth="1.2" />
            <path d="M7 6V3H10M26 3H29V6M7 18V21H10M26 21H29V18" className="bento-svg-accent" strokeWidth="1.2" />
          </svg>
          <span className="bento-mono">295×413 · 413×579</span>
        </div>
      );
    case "image-watermark":
      return (
        <div className="bento-slice" aria-hidden="true">
          <svg className="bento-svg bento-svg--sm" viewBox="0 0 44 22" fill="none">
            <rect x="2" y="2" width="40" height="18" rx="2" stroke="currentColor" strokeOpacity="0.35" />
            <line x1="7" y1="17" x2="17" y2="5" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.2" />
            <line x1="17" y1="17" x2="27" y2="5" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.2" />
            <line x1="27" y1="17" x2="37" y2="5" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.2" />
          </svg>
          <span className="bento-mono">{outText}</span>
        </div>
      );
    case "image-a4-layout":
      return (
        <div className="bento-slice" aria-hidden="true">
          <svg className="bento-svg bento-svg--sm" viewBox="0 0 36 24" fill="none">
            <rect x="7" y="2" width="22" height="20" rx="1" stroke="currentColor" strokeOpacity="0.45" />
            <rect x="10" y="5" width="4.5" height="6" fill="currentColor" fillOpacity="0.28" />
            <rect x="16" y="5" width="4.5" height="6" fill="currentColor" fillOpacity="0.28" />
            <rect x="22" y="5" width="4.5" height="6" fill="currentColor" fillOpacity="0.28" />
            <rect x="10" y="13" width="4.5" height="6" fill="currentColor" fillOpacity="0.28" />
            <rect x="16" y="13" width="4.5" height="6" fill="currentColor" fillOpacity="0.28" />
            <rect x="22" y="13" width="4.5" height="6" fill="currentColor" fillOpacity="0.28" />
          </svg>
          <span className="bento-mono">210×297 mm</span>
        </div>
      );
    default:
      return null;
  }
}

export function ToolHome() {
  const { locale, t } = useLocale();
  const mapKey = (prefix: string, route: ToolRoute) =>
    `${prefix}.${route}` as MessageKey;

  const renderCard = (route: ToolRoute, featured = false) => {
    const group = toolGroupForRoute(route);
    return (
      <a
        key={route}
        className={featured ? "bento-card bento-card--featured" : "bento-card"}
        href={toolHref(locale, route)}
        onClick={(event) => navigateToTool(event, route)}
      >
        <div className="bento-card__top">
          <strong className="bento-card__title">{t(toolLabelKey(route))}</strong>
          {group && (
            <span className="bento-card__group">{t(groupLabelKey(group))}</span>
          )}
        </div>
        <p className="bento-card__desc">{t(mapKey("home.mapLine", route))}</p>
        <ToolMicroSlice route={route} outText={t(mapKey("home.mapOut", route))} />
      </a>
    );
  };

  return (
    <main className="app-shell tool-home">
      <ToolHeader route="home" />

      <section
        className="home-hero home-hero--bento"
        aria-labelledby="home-title"
      >
        <div className="home-hero__inner">
          <h1 id="home-title" className="home-hero__head">
            {t("home.titleLine1")}
            <span className="home-hero__sub">{t("home.titleLine2")}</span>
          </h1>
        </div>

        <section
          id="tools"
          className="home-bento"
          aria-label={t("home.mapTitle")}
        >
          <div className="bento-row bento-row--featured">
            {FEATURED_TOOLS.map((route) => renderCard(route, true))}
          </div>
          <div className="bento-row bento-row--standard">
            {STANDARD_TOOLS.map((route) => renderCard(route, false))}
          </div>
          <p className="map-note">{t("home.mapNote")}</p>
        </section>
      </section>

      <LicenseFooter />
    </main>
  );
}
