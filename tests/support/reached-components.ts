function namesGivenIn(variable: keyof ImportMetaEnv): ReadonlySet<string> | undefined {
  const given = (import.meta.env as ImportMetaEnv | undefined)?.[variable] ?? process.env[variable];
  return given === undefined ? undefined : new Set(given.split(" ").filter(Boolean));
}

const unreached = namesGivenIn("OSECHI_UNREACHED_COMPONENTS");
const played = namesGivenIn("OSECHI_PLAYED_STORIES");

export const everyStoryIsPlayed = played === undefined;

export function isReached(component: string): boolean {
  return unreached === undefined || !unreached.has(component);
}

export function isPlayed(storyFile: string): boolean {
  return played === undefined || played.has(storyFile);
}
