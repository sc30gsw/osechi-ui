import { createSignal, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { createEditable, Editable, Modal, Popover } = library;

const field = () => document.querySelector<HTMLInputElement>("input:not([type=hidden])");

test("an app that refuses a change keeps its text in the field, and one that changes it writes its own", async () => {
  const [text, setText] = createSignal("tea");
  using page = shown(() => (
    <Editable
      aria-label="Drink"
      data-testid="target"
      value={text()}
      onChange={(next) => {
        if (!next.includes("!")) setText(next.toUpperCase());
      }}
    />
  ));
  await userEvent.click(page.get("target").querySelectorAll("div")[0]);
  await userEvent.keyboard("milk");
  await expect.poll(() => field()?.value).toBe("MILK");
  await userEvent.keyboard("!");
  await expect.poll(() => field()?.value).toBe("MILK");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => page.get("target").textContent).toBe("MILK");
});

test("Escape in the field cancels the edit and leaves the Modal around it open, and the next one closes it", async () => {
  const closed: string[] = [];
  using page = shown(() => (
    <Modal opened title="Drinks" onClose={() => closed.push("modal")}>
      <Editable aria-label="Drink" data-testid="target" defaultValue="Tea" />
    </Modal>
  ));
  await expect
    .poll(() => document.activeElement?.closest("dialog, [role=dialog]") !== null)
    .toBe(true);
  await userEvent.click(page.get("target").querySelectorAll("div")[0]);
  await expect.poll(() => document.activeElement === field()).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(field).toBeNull();
  expect(closed).toEqual([]);
  await expect.poll(() => page.get("target").contains(document.activeElement)).toBe(true);
  await userEvent.keyboard("{Escape}");
  expect(closed).toEqual(["modal"]);
});

test("Escape in the field leaves the Popover around it open", async () => {
  using page = shown(() => (
    <Popover defaultOpened transitionProps={{ duration: 0 }}>
      <Popover.Target>
        <button type="button">Target</button>
      </Popover.Target>
      <Popover.Dropdown data-testid="dropdown">
        <Editable aria-label="Drink" data-testid="target" defaultValue="Tea" />
      </Popover.Dropdown>
    </Popover>
  ));
  await userEvent.click(page.get("target").querySelectorAll("div")[0]);
  await expect.poll(() => document.activeElement === field()).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(field).toBeNull();
  expect(page.get("dropdown").checkVisibility()).toBe(true);
});

test("an Editable that leaves the page while it is edited submits nothing, though its controller stays", async () => {
  const [onPage, setOnPage] = createSignal(true);
  const heard: string[] = [];
  const Page = () => {
    const controller: Library.EditableController = createEditable({
      defaultEditing: true,
      defaultValue: "Tea",
      onValueCommit: (value) => heard.push(value),
    });
    return (
      <Show when={onPage()} fallback={<p data-testid="gone">Gone</p>}>
        <Editable aria-label="Drink" controller={controller} />
      </Show>
    );
  };
  using page = shown(() => <Page />);
  await expect.poll(() => document.activeElement === field()).toBe(true);
  setOnPage(false);
  await expect.poll(() => page.find("gone")).not.toBeNull();
  expect(heard).toEqual([]);
});

test("a second controller is shown and driven in place of the first, and the first keeps its edit", async () => {
  const [second, setSecond] = createSignal(false);
  const made: Library.EditableController[] = [];
  const Page = () => {
    made.push(
      createEditable({ defaultEditing: true, defaultValue: "Tea" }),
      createEditable({ defaultValue: "Milk" }),
    );
    return <Editable aria-label="Drink" controller={made[second() ? 1 : 0]} data-testid="target" />;
  };
  using page = shown(() => <Page />);
  await expect.poll(() => field()?.value).toBe("Tea");
  setSecond(true);
  await expect.poll(() => page.get("target").textContent).toBe("Milk");
  expect(made.map((each) => each.editing())).toEqual([true, false]);
});
