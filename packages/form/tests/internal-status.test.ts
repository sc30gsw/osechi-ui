import { expect, test } from "vite-plus/test";
import {
  changedDirty,
  type DirtyState,
  filterErrors,
  getStatus,
  givenDirty,
  refreshedDirty,
  updatedDirty,
} from "#/src/internal-status.ts";

const status = { e: false, b: true, "a.4.c": true, "c.d.e": false, "l.d.0.1.e": true };

test("getStatus reads the status of a path at the root", () => {
  expect(getStatus(status, "b")).toBe(true);
  expect(getStatus(status, "e")).toBe(false);
  expect(getStatus(status, "unknown")).toBe(false);
});

test("getStatus reads the status of a nested path", () => {
  expect(getStatus(status, "a.4.c")).toBe(true);
  expect(getStatus(status, "c.d.e")).toBe(false);
  expect(getStatus(status, "unknown.path")).toBe(false);
});

test("getStatus reports a path as set when a path under it is", () => {
  expect(getStatus(status, "a")).toBe(true);
  expect(getStatus(status, "a.4")).toBe(true);
  expect(getStatus(status, "a.5")).toBe(false);
  expect(getStatus(status, "l.d.0")).toBe(true);
  expect(getStatus(status, "l.d.0.2")).toBe(false);
  expect(getStatus(status, "d.0")).toBe(false);
});

test("getStatus with no path reports whether any path is set", () => {
  expect(getStatus(status)).toBe(true);
  expect(getStatus({ a: false, "b.c": false })).toBe(false);
  expect(getStatus({})).toBe(false);
});

test("filterErrors drops null, false and undefined and keeps every other error", () => {
  expect(filterErrors({ a: null, b: 0, c: "", d: false, f: undefined, g: [] })).toStrictEqual({
    b: 0,
    c: "",
    g: [],
  });
});

test("each change of the dirty state that changes nothing gives the state it was given", () => {
  const values = { a: 1, b: 2 };
  const current = givenDirty({ a: false });
  const clean: DirtyState = { flags: { a: false }, given: new Set() };

  expect(changedDirty(current, current.flags)).toBe(current);
  expect(refreshedDirty(current, values, values)).toBe(current);
  expect(updatedDirty(clean, "a", values, values)).toBe(clean);
});

test("a field that a value makes dirty is no longer one the app set, though its flag stays", () => {
  const current = givenDirty({ a: true });
  const { flags, given } = updatedDirty(current, "a", { a: 2 }, { a: 1 });
  expect(flags).toEqual({ a: true });
  expect(given.size).toBe(0);
});

test("refreshedDirty adds no flag for a field whose child the app set, and one for a field that differs", () => {
  const { flags } = refreshedDirty(
    givenDirty({ "a.x": false }),
    { a: { x: 1, y: 1 }, b: 1 },
    { a: { x: 2, y: 2 }, b: 2 },
  );

  expect(flags).toStrictEqual({ "a.x": false, b: true });
});

test("updatedDirty keeps the flag of the path itself unless it is told to clear it", () => {
  const current = givenDirty({ a: true, "a.x": true, b: true });
  const [values, snapshot] = [
    { a: 1, b: 1 },
    { a: 2, b: 1 },
  ];

  expect(updatedDirty(current, "a", values, snapshot).flags).toStrictEqual({ a: true, b: true });
  expect(updatedDirty(current, "a", values, snapshot, true).flags).toStrictEqual({ b: true });
});

test("updatedDirty removes a cleared flag, turns one whose field differs, and adds one for a new field", () => {
  const current: DirtyState = { flags: { a: true, b: false }, given: new Set() };

  expect(updatedDirty(current, "b", { b: 1 }, { b: 1 }, true).flags).toStrictEqual({ a: true });
  expect(updatedDirty(current, "b", { b: 1 }, { b: 2 }).flags).toStrictEqual({ a: true, b: true });
  expect(updatedDirty(current, "c", { c: 1 }, { c: 1 }).flags).toStrictEqual({
    a: true,
    b: false,
    c: false,
  });
});
