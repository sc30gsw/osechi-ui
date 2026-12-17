import { expect, test } from "vite-plus/test";
import {
  storiesLoop,
  unplayedMessage,
  unplayedValuesMessage,
} from "#/apps/storybook/tests/support/story-spec-messages.ts";
import { rootManifest } from "#/tests/support/workspace.ts";

test(
  "vp run stories-loop runs the stories projects and the story spec alone, and the story spec's messages for an unplayed value name it and the default-value fix",
  { tags: ["rule:stories-loop-default-value"] },
  () => {
    expect(rootManifest().scripts?.["stories-loop"]).toBe(storiesLoop);
    for (const message of [
      unplayedValuesMessage("CloseButton's prop disabled", "a story of CloseButton", "true"),
      unplayedMessage("Collapse's prop onTransitionEnd", "a story of Collapse"),
    ]) {
      expect(message).toContain(
        "give the default value as an arg in the story whose play checks it",
      );
      expect(message).toContain("`vp run stories-loop`");
    }
  },
);
