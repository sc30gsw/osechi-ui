import { webkitStoryRuns } from "#/scripts/story-files.ts";

const run = webkitStoryRuns.find(({ files }) =>
  files.some((file) => file.endsWith("/Tooltip.stories.tsx")),
);
console.log(run?.files.join(" "));
