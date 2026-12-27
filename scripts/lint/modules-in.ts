import { readdirSync } from "node:fs";

export function modulesIn(folder: string): string[] {
  return readdirSync(folder)
    .filter((file) => file.endsWith(".ts"))
    .sort();
}
