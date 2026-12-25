import { parseArgs } from "node:util";

const recordingVariable = "OSECHI_E2E_RECORDS_VIDEO";

export function recordsVideo(args: readonly string[]): boolean {
  const { values } = parseArgs({
    args: [...args],
    options: { video: { type: "string" } },
    strict: false,
  });
  return values.video !== undefined && values.video !== "off";
}

export function tellWorkersOfRecording(): void {
  process.env[recordingVariable] ??= recordsVideo(process.argv.slice(2)) ? "1" : "";
}

export function isRecording(): boolean {
  return process.env[recordingVariable] === "1";
}
