import { join } from "node:path";
import type { OsechiComputedColorScheme } from "@osechi/core";

export type StoriesServer = {
  project: string;
  colorScheme: OsechiComputedColorScheme;
};

export const storiesServer = {
  project: "stories",
  colorScheme: "light",
} satisfies StoriesServer;
export const storiesServers = [
  storiesServer,
  { project: "stories in the dark scheme", colorScheme: "dark" },
] satisfies StoriesServer[];
export const brokenStoriesServer = {
  project: "broken stories",
  colorScheme: "dark",
} satisfies StoriesServer;
export const staticStorybookDirectory = join(import.meta.dirname, "../../dist");
