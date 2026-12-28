import { tmpdir } from "node:os";
import { stripVTControlCharacters } from "node:util";
import { digestOf } from "#/scripts/pull-request-check/record.ts";

const stackLine = /^\s*(?:at |❯ |.*@(?:https?|file):\/\/\S+:\d+:\d+$)/;
const changesWithEachRun =
  /(?<=(?:localhost|127\.0\.0\.1):)\d+|\b\d+(?:\.\d+)?\s?m?s\b|(?<=[?&](?:v|t|browserv)=)\w+/g;
const temporaryName = /(?<=\0)\/[^\s/'"`:,)\]]+/g;

export function whyIn(messages: readonly string[], root: string): string {
  const said = messages.map((message) =>
    stripVTControlCharacters(message)
      .replaceAll(root, "")
      .replaceAll(tmpdir(), "\0")
      .replaceAll(temporaryName, "")
      .split("\n")
      .filter((line) => !stackLine.test(line))
      .join("\n")
      .replaceAll(changesWithEachRun, ""),
  );
  return digestOf([...new Set(said)]);
}
