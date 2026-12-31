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
        <div className="bento-slice" aria-hidden="true">
          <span className="bento-mono">00:14:08:12 · 24 FPS</span>
        </div>
      );
    case "image-compress":
      return (
        <div className="bento-slice" aria-hidden="true">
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
          <span className="bento-mono">MP4 / WebM → WebM</span>
        </div>
      );
    case "id-photo":
      return (
        <div className="bento-slice" aria-hidden="true">
          <span className="bento-mono">295×413 · 413×579</span>
        </div>
      );
    case "image-watermark":
      return (
        <div className="bento-slice" aria-hidden="true">
          <span className="bento-mono">{outText}</span>
        </div>
      );
    case "image-a4-layout":
      return (
        <div className="bento-slice" aria-hidden="true">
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
        className="home-hero--bento"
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
