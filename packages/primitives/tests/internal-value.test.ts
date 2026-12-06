import { createMemo, createUniqueId } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createRequest } from "#/src/internal-request.ts";
import { createValue } from "#/src/internal-value.ts";
import { renderedOnTheServer } from "#/tests/support/server-harness.ts";

type Observed = { updates: unknown[]; read: unknown[]; next: string };

function idAfterABareMemo(): string {
  let next = "";
  renderedOnTheServer(() => {
    createMemo(() => 1);
    next = createUniqueId();
    return "";
  });
  return next;
}

function valueOnTheServer(): Observed {
  const observed: Observed = { updates: [], read: [], next: "" };
  renderedOnTheServer(() => {
    const value = createValue(1);
    observed.updates.push(value.update((staged) => staged + 1));
    observed.updates.push(value.update((staged) => staged * 10));
    observed.updates.push(value.update((staged) => staged));
    observed.read.push(value.get());
    observed.next = createUniqueId();
    return "";
  });
  return observed;
}

test(
  "on the server an update decides on the value staged before it and raises no Solid diagnostic, and the read shows the committed value, as in the browser before a flush",
  { tags: ["rule:state-command-runs-whenever"] },
  () => {
    expect(valueOnTheServer()).toMatchObject({
      updates: [
        { changed: true, value: 2 },
        { changed: true, value: 20 },
        { changed: false, value: 20 },
      ],
      read: [1],
    });
  },
);

test(
  "on the server a request is the first of its tick unless the request before it asked for the same value, as in the browser",
  { tags: ["rule:request-decides-value-staged"] },
  () => {
    const changed: boolean[] = [];
    renderedOnTheServer(() => {
      const request = createRequest<string>();
      for (const next of ["a", "b", "b", "a"]) changed.push(request(next));
      return "";
    });
    expect(changed).toEqual([true, true, false, true]);
  },
);

test(
  "on the server a value takes the one hydration id that its browser memo takes, the id a bare memo takes, so ids drawn after it match the browser's",
  { tags: ["rule:state-command-runs-whenever"] },
  () => {
    expect(valueOnTheServer().next).toBe(idAfterABareMemo());
  },
);
