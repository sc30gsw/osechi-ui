import { afterAll, expect, test } from "vite-plus/test";

const reads: string[] = [];
const clock = Object.entries(Object.getOwnPropertyDescriptors(Temporal.Now)).flatMap(
  ([name, { value }]) => (typeof value === "function" ? [{ name, read: value }] : []),
);

for (const { name, read } of clock) {
  Object.defineProperty(Temporal.Now, name, {
    configurable: true,
    writable: true,
    value: (...given: unknown[]) => {
      reads.push(name);
      return Reflect.apply(read, Temporal.Now, given);
    },
  });
}

const { functionSpecs, lookSpecs } = await import("#/spec/registry.ts");
const readsWhileLoading = [...reads];

afterAll(() => {
  for (const { name, read } of clock) {
    Object.defineProperty(Temporal.Now, name, { configurable: true, writable: true, value: read });
  }
});

test("no spec asks Temporal.Now while it loads, so that a run across midnight holds", () => {
  expect(functionSpecs.length + lookSpecs.length).toBeGreaterThan(0);
  expect(readsWhileLoading).toEqual([]);
});
