import { basename } from "node:path";

export function storyNameOf(file: string): string {
  return basename(file, ".stories.tsx");
}
