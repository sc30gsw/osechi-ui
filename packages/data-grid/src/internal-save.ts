import { saveFile } from "@osechi/core/authoring";

export type BrowserCallback<Args extends unknown[], Result> = (...args: Args) => Result;

export const save: BrowserCallback<[text: string, name: string, type: string], void> = (
  text,
  name,
  type,
) => saveFile(text, { name, type });
