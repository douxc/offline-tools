import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("main.tsx mounts IcpFooter globally inside ThemeProvider", async () => {
  const mainSrc = await readFile(new URL("src/main.tsx", root), "utf8");

  assert.match(
    mainSrc,
    /import \{[^}]*IcpFooter[^}]*\} from "@\/components\/icp-footer"/,
  );

  const open = mainSrc.indexOf("<ThemeProvider");
  const close = mainSrc.indexOf("</ThemeProvider>");
  assert.ok(open !== -1 && close !== -1 && close > open);
  const renderTree = mainSrc.slice(open, close);
  assert.match(renderTree, /<IcpFooter \/>/);

  // The filing line is the last element of the document, after the app shell.
  const appAt = renderTree.indexOf("<OfflineToolsApp />");
  const icpAt = renderTree.indexOf("<IcpFooter />");
  assert.ok(appAt !== -1 && icpAt > appAt);
});

test("index.css keeps .icp-footer in normal flow at the end of the document", async () => {
  const css = await readFile(new URL("src/index.css", root), "utf8");
  const block = css.match(/\.icp-footer\s*\{([^}]*)\}/);
  assert.ok(block, ".icp-footer rule block is missing");

  const decl = block[1];
  assert.match(decl, /position:\s*static/);
  assert.doesNotMatch(decl, /position:\s*(fixed|sticky)/);
  assert.doesNotMatch(decl, /bottom:\s*0/);
  assert.doesNotMatch(decl, /z-index/);
  assert.doesNotMatch(decl, /height:/);
  assert.match(decl, /padding:/);
  assert.match(decl, /font-size:\s*var\(--text-xs\)/);
  assert.doesNotMatch(decl, /background|border/);
});

test("sonner toast keeps a comfortable bottom margin (>= 40px)", async () => {
  const src = await readFile(
    new URL("src/components/ui/sonner.tsx", root),
    "utf8",
  );
  const offset = src.match(/offset=\{(\d+)\}/);
  assert.ok(offset, "Toaster must declare a pixel offset prop");
  assert.ok(
    Number(offset[1]) >= 40,
    `Toaster offset ${offset[1]}px is less than 40px`,
  );

  // Sonner uses a separate offset under 600px; keep it clear of the edge too.
  const mobileOffset = src.match(/mobileOffset=\{\{\s*bottom:\s*(\d+)/);
  assert.ok(mobileOffset, "Toaster must declare a mobile offset");
  assert.ok(
    Number(mobileOffset[1]) >= 40,
    `Toaster mobile offset ${mobileOffset[1]}px is less than 40px`,
  );
  assert.match(src, /closeButton/, "Toasts must keep a close entry");
});
