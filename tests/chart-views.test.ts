import { expect, test } from "vite-plus/test";
import * as controlled from "#/formal/tabs/controlled-tabs.view.ts";
import * as roving from "#/formal/tabs/roving-list.view.ts";
import * as stepOver from "#/formal/tabs/step-over.view.ts";

const noRequest = "Undefined";
const onDrafts = { value: 0, focused: 1, asked: noRequest, refused: 2 };

test("a click on the tab that has focus is told as a click, and Enter or Space on it as a key", () => {
  const asked = { ...onDrafts, asked: 1 };

  expect(controlled.step("click", onDrafts, asked)).toBe("you click Drafts, which has focus");
  expect(controlled.step("press", onDrafts, asked)).toBe("you press Enter or Space");
  expect(controlled.step("click", onDrafts, { ...onDrafts, focused: 2 })).toBe(
    "you click Locked, which it refuses",
  );
  expect(controlled.step("click", { ...onDrafts, focused: "Null" }, asked)).toBe(
    "you go to Drafts",
  );
  expect(controlled.step("press", onDrafts, { ...onDrafts, focused: 0 })).toBe("you go to Inbox");
});

test("a view reads the model's Null and Undefined as no tab and no request", () => {
  expect(controlled.state({ ...onDrafts, value: "Null", focused: "Null" })).toEqual([
    "the app holds none",
    "focus on no tab",
  ]);
  expect(controlled.state({ ...onDrafts, asked: 1 })).toEqual([
    "the app holds Inbox",
    "focus on Drafts, which the app is asked for",
  ]);
  expect(roving.state({ selected: "Null", focused: 1 })).toBe("no tab selected, focus on Notes");
  expect(roving.group({ selected: "Null" })).toBe("Nothing selected");
  expect(stepOver.state({ stepped: "Null", from: 0 })).toBe("focus on Overview");
  expect(stepOver.group({ stepped: "Null", from: 0 })).toBe("Before the key");
});

test("a view refuses a tab its list does not have, rather than drawing it as undefined", () => {
  expect(() => controlled.state({ ...onDrafts, focused: 3 })).toThrow(
    "3 is no tab of Inbox, Drafts, Locked.",
  );
  expect(() => roving.state({ selected: 4, focused: "Null" })).toThrow(
    "4 is no tab of Archive, Notes, Files, Trash.",
  );
  expect(() => stepOver.state({ stepped: { handled: true, to: 4 }, from: 0 })).toThrow(
    "4 is no tab of Overview, Billing, Members, Security.",
  );
});

test("each title names the tabs of the setup it draws", () => {
  expect(controlled.title).toContain("with Inbox, Drafts and Locked,");
  expect(controlled.title).toContain("and Locked refusing a click");
  expect(roving.title).toContain("with Archive and Trash disabled");
  expect(stepOver.title).toContain("with Billing disabled");
});
