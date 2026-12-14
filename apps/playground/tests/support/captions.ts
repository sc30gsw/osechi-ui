import type { Browser } from "@e2e-dev/web";

const bannerId = "recording-caption";
const bannerStyle =
  "position:fixed;left:0;right:0;top:0;z-index:2147483647;padding:12px 16px;background:#111;color:#fff;font:600 18px/1.35 system-ui,sans-serif;border-bottom:4px solid #f5c542;white-space:pre-line";

export async function focusOn(browser: Browser, sectionId: string, component: string) {
  await browser.evaluate(
    ([id, name, banner, style]) => {
      const section = document.getElementById(id as string);
      if (section === null) throw new Error(`no section ${id}.`);
      for (const other of section.parentElement?.children ?? []) {
        if (other !== section && other.tagName !== "SCRIPT") {
          (other as HTMLElement).style.display = "none";
        }
      }
      const box = document.createElement("div");
      box.id = banner as string;
      box.style.cssText = style as string;
      box.textContent = `${name}`;
      document.body.append(box);
      section.style.marginTop = "5.5rem";
      section.scrollIntoView();
      return null;
    },
    [sectionId, component, bannerId, bannerStyle],
  );
}

export async function caption(browser: Browser, component: string, check: string, pauseMs = 1600) {
  await browser.evaluate(
    ([name, text, banner, ms]) => {
      const box = document.getElementById(banner as string);
      if (box !== null) box.textContent = `${name}\n${text}`;
      return new Promise<null>((done) => setTimeout(() => done(null), ms as number));
    },
    [component, check, bannerId, pauseMs],
  );
}
