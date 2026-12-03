import { type ReactNode, useEffect, useState } from "react";
import { FrameExtractor } from "@/App";
import { ToolHome } from "@/ToolHome";
import { VideoCompressor } from "@/components/video-compressor";
import { MotionProvider } from "@/lib/motion/motion-context";
import { useRouteAnalytics } from "@/lib/route-analytics";
import {
  readToolRoute,
  type ToolRoute,
} from "@/lib/tool-navigation";
import { useRouteSeo } from "@/lib/seo";
import { ImageProcessor } from "@/tools/image-processor/ImageProcessor";
import { IdPhoto } from "@/tools/id-photo/IdPhoto";
import { A4ImageLayout } from "@/tools/image-a4-layout/A4ImageLayout";

export function OfflineToolsApp() {
  const [route, setRoute] = useState<ToolRoute>(readToolRoute);
  useRouteSeo(route);
  // 生产且在线时加载统计脚本；路由变化时补发一次 PV（首次不补发，避免与
  // 入口 HTML 的自动 PV 重复）。
  useRouteAnalytics(route, { isProduction: import.meta.env.PROD });

  useEffect(() => {
    const onPopState = () => setRoute(readToolRoute());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // A client-side tool switch replaces the whole workspace; without this the
  // new page would keep the old page's scroll offset (e.g. land near the
  // footer after opening a related tool from the bottom of the page).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  let view: ReactNode;
  if (
    route === "image-compress" ||
    route === "image-watermark" ||
    route === "id-photo" ||
    route === "image-a4-layout"
  ) {
    // 图片工具保持常挂载并按路由切换可见性，互切时不丢已导入图片，
    // 与压缩↔水印之间的既有行为一致（见 design.md 决策 4）。
    const showCompress =
      route === "image-compress" || route === "image-watermark";
    view = (
      <>
        <div hidden={!showCompress}>
          <ImageProcessor
            initialMode={
              route === "image-watermark" ? "watermark" : "compress"
            }
            route={route}
          />
        </div>
        <div hidden={route !== "id-photo"}>
          <IdPhoto active={route === "id-photo"} />
        </div>
        <div hidden={route !== "image-a4-layout"}>
          <A4ImageLayout />
        </div>
      </>
    );
  } else if (route === "video-frame") {
    view = <FrameExtractor />;
  } else if (route === "video-compress") {
    view = <VideoCompressor />;
  } else {
    view = <ToolHome />;
  }

  return <MotionProvider>{view}</MotionProvider>;
}
