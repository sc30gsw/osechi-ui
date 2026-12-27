import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const stampLength = 4;
const word = /[\w-]+/g;

function stampOf(names) {
  const digest = createHash("sha256").update(names.join()).digest("hex");
  return BigInt(`0x${digest}`).toString(36).slice(-stampLength);
}

export function shortClassNames(prefix, rules, css) {
  const compiled = new Set(
    rules.filter(([name, { ltr }]) => ltr.includes(`.${name}`)).map(([name]) => name),
  );
  const names = [...new Set(css.match(word))].filter((name) => compiled.has(name));
  const stamp = stampOf(names);
  return new Map(names.map((name, at) => [name, `${prefix}${stamp}${at.toString(36)}`]));
}

export function withShortNames(text, names) {
  return text.replace(word, (name) => names.get(name) ?? name);
}

export async function writeShortNames(directory, names) {
  const files = (await readdir(directory, { recursive: true })).filter((file) =>
    /\.jsx?$/.test(file),
  );
  await Promise.all(
    files.map(async (file) => {
      const path = join(directory, file);
      await writeFile(path, withShortNames(await readFile(path, "utf8"), names));
    }),
  );
}
