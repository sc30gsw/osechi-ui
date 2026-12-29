import type { Browser } from "@e2e-dev/web";
import { type CaseStill, clearFrames, takeStill } from "#/tests/support/case-still.ts";
import { japaneseFonts, refuseUnreadable } from "#/tests/support/japanese-captions.ts";
import { isRecording, tellWorkersOfRecording } from "#/tests/support/recording.ts";

tellWorkersOfRecording();

const bannerId = "recording-caption";
const readingTime = 1600;
const bannerInset = { top: "0 0 auto 0", bottom: "auto 0 0 0" } as const;
const bannerStyle = `position:fixed;width:auto;height:auto;margin:0;border:0;overflow:visible;pointer-events:none;z-index:2147483647;padding:12px 16px;background:#111;color:#fff;font:600 18px/1.35 ${japaneseFonts.map((font) => `"${font}"`).join(",")},sans-serif;border-bottom:4px solid #f5c542;white-space:pre-line`;

export async function focusOn(
  browser: Browser,
  sectionId: string,
  component: string,
  keepSelectors: readonly string[] = [],
  edge: keyof typeof bannerInset = "top",
) {
  await browser.evaluate(
    ([id, name, banner, style, keep]) => {
      const section = document.getElementById(id as string);
      if (section === null) throw new Error(`no section ${id as string}.`);
      const kept = (node: Element) =>
        [...(keep as string[]), `#${id as string}-portal`, `.${id as string}-portal`].some(
          (selector) => node.matches(selector),
        );
      const hide = (other: Element) => {
        if (other !== section && other.tagName !== "SCRIPT" && !kept(other)) {
          (other as HTMLElement).style.display = "none";
        }
      };
      for (const other of section.parentElement?.children ?? []) hide(other);
      for (const other of document.body.children) {
        if (!other.contains(section)) hide(other);
      }
      const box = document.createElement("div");
      box.id = banner as string;
      box.setAttribute("popover", "manual");
      box.lang = "ja";
      box.style.cssText = style as string;
      box.textContent = `${name as string}`;
      document.body.append(box);
      box.showPopover();
      section.style.scrollMarginTop = "6rem";
      section.style.marginTop = "5.5rem";
      section.scrollIntoView();
      return null;
    },
    [
      sectionId,
      component,
      bannerId,
      `${bannerStyle};inset:${bannerInset[edge]}`,
      [...keepSelectors],
    ],
  );
}

export async function caption(
  browser: Browser,
  component: string,
  check: string,
  shown: number | CaseStill = readingTime,
) {
  const recording = isRecording();
  const still = recording && typeof shown !== "number" ? shown : undefined;
  if (recording) refuseUnreadable(check);
  const pauseMs = typeof shown === "number" ? shown : readingTime;
  await browser.evaluate(
    ([name, text, banner]) => {
      const box = document.getElementById(banner);
      if (box !== null) {
        box.textContent = `${name}\n${text}`;
        box.hidePopover();
        box.showPopover();
      }
      return null;
    },
    [component, check, bannerId] as const,
  );
  if (still !== undefined) await takeStill(browser, bannerId, still);
  await browser.evaluate(
    (ms) => new Promise<null>((done) => setTimeout(() => done(null), ms)),
    recording ? pauseMs : 0,
  );
  if (still !== undefined) await clearFrames(browser);
}
