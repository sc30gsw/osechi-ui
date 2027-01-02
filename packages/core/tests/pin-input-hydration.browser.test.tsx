import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { PinInputProps } from "#/src/index.ts";
import { serverPage } from "#/tests/server-page.ts";

const settled = () => new Promise((resolve) => setTimeout(resolve));

async function codeFromTheServer(props: PinInputProps = {}) {
  const { host, hydrate } = await serverPage("PinInput", props);
  const cells = [...host.querySelectorAll<HTMLInputElement>('input:not([type="hidden"])')];
  const heard: string[] = [];
  return {
    heard,
    typed: async (index: number, text: string) => {
      cells[index].focus();
      await userEvent.keyboard(text);
    },
    pressed: (key: string) =>
      document.activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
      ),
    hydrate: () => hydrate({ onChange: (code) => heard.push(code) }),
    seen: () => ({
      heard,
      shown: cells.map(({ value }) => value || "_").join(""),
      focused: cells.findIndex((cell) => cell === document.activeElement),
      isTheServers: cells.every(({ isConnected }) => isConnected),
    }),
  };
}

test("a code typed before the page hydrates is kept in the server's cells, told once, and the focus goes on from the cell it is in", async () => {
  const page = await codeFromTheServer({ autoFocus: true });
  await page.typed(0, "5");
  await page.typed(1, "6");
  page.hydrate();
  await settled();
  await settled();
  expect(page.seen()).toEqual({ heard: ["56"], shown: "56__", focused: 2, isTheServers: true });
});

test("keys pressed as the page hydrates work on the code typed before it, and autoFocus leaves the focus where they put it", async () => {
  const page = await codeFromTheServer({ autoFocus: true });
  await page.typed(1, "5");
  page.hydrate();
  page.pressed("Delete");
  page.pressed("ArrowRight");
  await settled();
  await settled();
  expect(page.seen()).toEqual({
    heard: [" 5", ""],
    shown: "____",
    focused: 3,
    isTheServers: true,
  });
});
