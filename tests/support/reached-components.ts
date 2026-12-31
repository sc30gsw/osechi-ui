function namesGivenIn(variable: keyof ImportMetaEnv): ReadonlySet<string> {
  const given =
    (import.meta.env as ImportMetaEnv | undefined)?.[variable] ?? process.env[variable] ?? "";
  return new Set(given.split(" ").filter(Boolean));
}

const unreached = namesGivenIn("OSECHI_UNREACHED_COMPONENTS");
const played = namesGivenIn("OSECHI_PLAYED_STORIES");

export const everyStoryIsPlayed = played.size === 0;

export function isReached(component: string): boolean {
  return !unreached.has(component);
}

export function isPlayed(storyFile: string): boolean {
  return everyStoryIsPlayed || played.has(storyFile);
}
