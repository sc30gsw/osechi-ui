import { createEffect, createMemo, createSignal, onCleanup } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createDisclosure, createFocusWithin } from "#/src/index.ts";
import { createBrowserCommand, createStateCommand } from "#/src/internal-command.ts";
import { flush, mount, reportAfterDispose, unmount } from "#/tests/support/browser-harness.ts";

function recorder(kind: string, seen: string[]) {
  return {
    run: (label: string) => seen.push(`${kind} ran ${label}`),
    idle: (label: string) => seen.push(`${kind} idle ${label}`),
  };
}

test(
  "on a page the browser renders alone, a state command and a browser command run whenever their owner is live, before its effects run and from the first run of an effect created before them too, and are idle once it is disposed",
  { tags: ["rule:state-command-runs-whenever"] },
  () => {
    const seen: string[] = [];
    const commands = mount(() => {
      const state = recorder("state", seen);
      const browser = recorder("browser", seen);
      const later: { browser: (label: string) => void } = { browser: () => undefined };
      createEffect(
        () => undefined,
        () => {
          later.browser("from an effect created before it");
        },
      );
      const created = {
        state: createStateCommand(state.run, state.idle),
        browser: createBrowserCommand(browser.run, browser.idle),
      };
      later.browser = created.browser;
      created.state("while created");
      created.browser("while created");
      return created;
    });

    commands.state("once mounted");
    commands.browser("once mounted");
    unmount();
    commands.state("after dispose");
    commands.browser("after dispose");
    expect(seen).toEqual([
      "state ran while created",
      "browser ran while created",
      "browser ran from an effect created before it",
      "state ran once mounted",
      "browser ran once mounted",
      "state idle after dispose",
      "browser idle after dispose",
    ]);
  },
);

test(
  "a state command that its own owner calls in a cleanup is idle, whether the owner is disposed or runs again and whether the cleanup was registered before the command or after it",
  { tags: ["rule:state-command-runs-whenever"] },
  () => {
    for (const leaves of ["is disposed", "runs again"] as const) {
      const seen: string[] = [];
      const [shown, setShown] = createSignal(true);
      mount(() => {
        const component = createMemo(() => {
          if (!shown()) return;
          const later: { write: (label: string) => void } = { write: () => undefined };
          onCleanup(() => later.write("in a cleanup registered before it"));
          const [, setValue] = createSignal("");
          const write = createStateCommand(
            (label: string) => {
              setValue(label);
              seen.push(`ran ${label}`);
            },
            (label) => seen.push(`idle ${label}`),
          );
          later.write = write;
          onCleanup(() => write("in a cleanup registered after it"));
        });
        createEffect(component, () => undefined);
      });
      if (leaves === "runs again") {
        setShown(false);
        flush();
      }
      unmount();
      expect({ leaves, seen }).toEqual({
        leaves,
        seen: ["idle in a cleanup registered after it", "idle in a cleanup registered before it"],
      });
    }
  },
);

test(
  "a browser command that its own owner calls in a cleanup acts when the cleanup was registered after the command, and is idle when it was registered before",
  { tags: ["rule:state-command-runs-whenever"] },
  () => {
    const seen: string[] = [];
    mount(() => {
      const later: { act: (label: string) => void } = { act: () => undefined };
      onCleanup(() => later.act("in a cleanup registered before it"));
      const { run, idle } = recorder("browser", seen);
      const act = createBrowserCommand(run, idle);
      later.act = act;
      onCleanup(() => act("in a cleanup registered after it"));
    });
    unmount();
    expect(seen).toEqual([
      "browser ran in a cleanup registered after it",
      "browser idle in a cleanup registered before it",
    ]);
  },
);

test("called under no owner, a primitive with a root of its own still raises Solid's warning that nothing disposes it", () => {
  createDisclosure();
  createFocusWithin();

  const codes = reportAfterDispose().map((report) => report.split(":")[0]);
  expect([...new Set(codes)].sort()).toEqual(["NO_OWNER_CLEANUP", "NO_OWNER_EFFECT"]);
});
