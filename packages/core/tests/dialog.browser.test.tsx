import { render } from "@solidjs/web";
import { createSignal, flush, onCleanup } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Dialog } = (await import("#/dist/index.js")) as typeof Library;

test("an icon in closeButtonProps is created once at each show, a press creates no other, and a close cleans it up", () => {
  const count = { created: 0, cleaned: 0 };
  const Icon = () => {
    count.created += 1;
    onCleanup(() => (count.cleaned += 1));
    return <i />;
  };
  const [opened, setOpened] = createSignal(false);
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Dialog
        opened={opened()}
        withinPortal={false}
        transitionProps={{ duration: 0 }}
        withCloseButton
        closeButtonProps={{ icon: <Icon /> }}
      />
    ),
    container,
  );
  expect(count, "before it opens").toEqual({ created: 0, cleaned: 0 });
  setOpened(true);
  flush();
  expect(count, "open").toEqual({ created: 1, cleaned: 0 });
  container.querySelector("button")?.click();
  flush();
  expect(count, "after a press").toEqual({ created: 1, cleaned: 0 });
  expect(container.querySelectorAll("i"), "icons on the page").toHaveLength(1);
  setOpened(false);
  flush();
  expect(count, "closed").toEqual({ created: 1, cleaned: 1 });
  setOpened(true);
  flush();
  expect(count, "open again").toEqual({ created: 2, cleaned: 1 });
  dispose();
  container.remove();
});
