import { expect, test } from "vite-plus/test";
import { storageStep } from "#/src/internal-storage-decisions.ts";

const fallback = "default";

test("a start takes the stored value or the default and owes the storage what it took, once", () => {
  const stored = storageStep({ kind: "start", value: "stored" }, fallback);
  const empty = storageStep({ kind: "start", value: undefined }, fallback);
  const settled = storageStep({ kind: "settle", held: empty.held }, fallback);

  expect(stored).toEqual({ held: { value: "stored", owes: true }, stores: "nothing" });
  expect(empty).toEqual({ held: { value: "default", owes: true }, stores: "nothing" });
  expect(settled).toEqual({ held: { value: "default", owes: false }, stores: "value" });
  expect(storageStep({ kind: "settle", held: settled.held }, fallback).stores).toBe("nothing");
});

test("a start with neither a stored value nor a default stores nothing", () => {
  const { held } = storageStep<string>({ kind: "start", value: undefined }, undefined);

  expect(storageStep({ kind: "settle", held }, undefined)).toEqual({
    held: { value: undefined, owes: false },
    stores: "nothing",
  });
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
  expect(storageStep({ kind: "set", value: undefined }, undefined).stores).toBe("removal");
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
