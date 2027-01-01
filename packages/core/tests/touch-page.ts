import { type JSX, render } from "@solidjs/web";
import { onTestFinished } from "vite-plus/test";
import { libraryStylesheets } from "../../../tests/support/built-libraries.ts";

const stylesOfThePage = () =>
  [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .map((rule) => rule.cssText)
    .join("\n");

export const pageOf = (markup: string) =>
  `<!doctype html><style>${stylesOfThePage()}</style>${markup}`;

export function mounted(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return host;
}

export async function textOfTheStylesheets(): Promise<string> {
  const sheets = Object.values(libraryStylesheets).map(async (url) =>
    (await fetch(url, { headers: { Accept: "text/css" } })).text(),
  );
  return (await Promise.all(sheets)).join("\n");
}
