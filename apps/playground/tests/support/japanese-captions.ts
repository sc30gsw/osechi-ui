import { spawnSync } from "node:child_process";

export const japaneseFonts = [
  "Noto Sans JP",
  "Noto Sans CJK JP",
  "Hiragino Sans",
  "Yu Gothic",
  "IPAPGothic",
];
const japanese = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;

let fontIsHere: boolean | undefined;

function drawsJapanese(): boolean {
  if (process.platform !== "linux") return true;
  const listed = spawnSync("fc-list", [":", "family"], { encoding: "utf8" });
  if (listed.error !== undefined) {
    throw new Error(
      "fc-list did not run, so the fonts for Japanese captions cannot be checked. Run apt-get install fontconfig fonts-ipafont-gothic, then record again.",
      { cause: listed.error },
    );
  }
  const families = listed.stdout.split(/[\n,]/);
  return japaneseFonts.some((font) => families.includes(font));
}

export function refuseUnreadable(caption: string): void {
  if (!japanese.test(caption)) {
    throw new Error(
      `The caption "${caption}" is not in Japanese, and the owner reads every recording in Japanese. Translate the captions of this file, with 前： in one that shows a state before an action and 後： in one that shows it after, such as "押す前：一覧は閉じている。" and "押した後：一覧が開いた。". Leave the names of parts and props as they are.`,
    );
  }
  fontIsHere ??= drawsJapanese();
  if (!fontIsHere) {
    throw new Error(
      `No font of ${japaneseFonts.join(", ")} is installed, so the captions would be drawn in the shapes of another language. Run apt-get install fonts-ipafont-gothic, then record again.`,
    );
  }
}
