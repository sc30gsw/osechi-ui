import { expect, test } from "vite-plus/test";
import { storageStep } from "#/src/internal-storage-decisions.ts";

const fallback = () => "default";
const none = () => undefined;

test("a start takes the stored value and leaves the default unread, and the settle after it reads again and stores the default only where there is still no entry, once", () => {
  const stored = storageStep({ kind: "start", value: "stored" }, fallback);
  const { held } = storageStep({ kind: "start", value: undefined }, fallback);
  const settled = storageStep({ kind: "settle", held, read: none }, fallback);
  const late = storageStep({ kind: "settle", held, read: () => "newer" }, fallback);

  expect(stored).toEqual({ held: { value: "stored", owes: true }, stores: "nothing" });
  expect(held).toEqual({ value: undefined, owes: true });
  expect(settled).toEqual({ held: { value: "default", owes: false }, stores: "value" });
  expect(late.held).toEqual({ value: "newer", owes: false });
  expect(
    storageStep({ kind: "settle", held: settled.held, read: () => "newer" }, fallback),
  ).toEqual({ held: settled.held, stores: "nothing" });
});

test("a start with neither a stored value nor a default stores nothing", () => {
  const { held } = storageStep<string>({ kind: "start", value: undefined }, none);

  expect(storageStep({ kind: "settle", held, read: none }, none)).toEqual({
    held: { value: undefined, owes: false },
    stores: "nothing",
  });
});

test("the default is read only where the value is missing", () => {
  const loading = () => {
    throw new Error("still loading");
  };

  expect(storageStep({ kind: "start", value: undefined }, loading).held.value).toBe(undefined);
  for (const kind of ["hear", "set"] as const) {
    expect(storageStep({ kind, value: "given" }, loading).held.value).toBe("given");
    expect(() => storageStep({ kind, value: undefined }, loading)).toThrow("still loading");
  }
});

test("a set stores the value, or the default for undefined, or removes the entry where there is none", () => {
  expect(storageStep({ kind: "set", value: "set" }, fallback)).toEqual({
    held: { value: "set", owes: false },
    stores: "value",
  });
  expect(storageStep({ kind: "set", value: undefined }, fallback)).toEqual({
    held: { value: "default", owes: false },
    stores: "value",
  });
  expect(storageStep({ kind: "set", value: undefined }, none).stores).toBe("removal");
});

test("a removal shows the default and removes the entry, and a change heard stores nothing", () => {
  expect(storageStep({ kind: "remove" }, fallback)).toEqual({
    held: { value: "default", owes: false },
    stores: "removal",
  });
  expect(storageStep({ kind: "hear", value: "heard" }, fallback)).toEqual({
    held: { value: "heard", owes: false },
    stores: "nothing",
  });
  expect(storageStep({ kind: "hear", value: undefined }, fallback)).toEqual({
    held: { value: "default", owes: false },
    stores: "nothing",
  });
});

test("null is a value, not a missing one", () => {
  expect(storageStep<string | null>({ kind: "start", value: null }, fallback).held.value).toBe(
    null,
  );
});
