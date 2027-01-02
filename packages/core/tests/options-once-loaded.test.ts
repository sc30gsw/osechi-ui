import { createRoot } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createOptionsOnceLoaded } from "#/src/options-once-loaded.ts";

test("every prop but children is read, so that an option that still loads suspends its component", () => {
  const read: string[] = [];
  const props = {
    get disabled() {
      read.push("disabled");
      return true;
    },
    get width() {
      read.push("width");
      return "target";
    },
    get children(): never {
      throw new Error("children are read where they are drawn");
    },
  };

  createRoot((dispose) => {
    expect(createOptionsOnceLoaded(props)()).toBe(true);
    dispose();
  });

  expect(read).toEqual(["disabled", "width"]);
});
