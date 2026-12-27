import { createSignal, flush, For } from "solid-js";
import { render } from "@solidjs/web";
import { afterEach, describe, expect, test } from "vite-plus/test";
import { mountForm } from "#/tests/support/harness.ts";

type Item = { name: string };

const hosts: (() => void)[] = [];

afterEach(() => {
  for (const dispose of hosts.splice(0)) dispose();
});

function renderRows(form: { readonly values: { items: Item[] } }) {
  const host = document.createElement("div");
  document.body.append(host);
  const marks: ((mark: string) => void)[] = [];
  const dispose = render(
    () => (
      <ul>
        <For each={form.values.items}>
          {(item) => {
            const [mark, setMark] = createSignal("");
            marks.push(setMark);
            return (
              <li>
                {item.name}
                {mark()}
              </li>
            );
          }}
        </For>
      </ul>
    ),
    host,
  );
  hosts.push(() => {
    dispose();
    host.remove();
  });
  const rows = () => Array.from(host.querySelectorAll("li"), (row) => row.textContent);
  return { marks, rows, elements: () => Array.from(host.querySelectorAll("li")) };
}

describe("a <For> over a list of form.values", () => {
  test("drops the removed row's state and keeps the surviving rows' state", () => {
    const form = mountForm({ initialValues: { items: [{ name: "a" }, { name: "b" }] } });
    const view = renderRows(form);
    const survivor = form.values.items[1];
    view.marks[0]?.("-first");
    view.marks[1]?.("-second");
    flush();

    form.removeListItem("items", 0);
    flush();

    expect(view.rows()).toStrictEqual(["b-second"]);
    expect(form.values.items[0]).toBe(survivor);
  });

  test("keeps each row's state through an insert, a reorder and a replace", () => {
    const form = mountForm({ initialValues: { items: [{ name: "a" }, { name: "b" }] } });
    const view = renderRows(form);
    view.marks[0]?.("-first");
    view.marks[1]?.("-second");
    flush();
    const [first, second] = view.elements();

    form.insertListItem("items", { name: "c" }, 0);
    flush();
    expect(view.rows()).toStrictEqual(["c", "a-first", "b-second"]);

    form.reorderListItem("items", { from: 1, to: 2 });
    flush();
    expect(view.rows()).toStrictEqual(["c", "b-second", "a-first"]);

    form.replaceListItem("items", 2, { name: "z" });
    flush();
    expect(view.rows()).toStrictEqual(["c", "b-second", "z-first"]);
    expect(view.elements().slice(1)).toStrictEqual([second, first]);
  });

  test("keeps a row while a field of its item changes", () => {
    const form = mountForm({ initialValues: { items: [{ name: "a" }, { name: "b" }] } });
    const view = renderRows(form);
    view.marks[1]?.("-second");
    flush();
    const [, second] = view.elements();

    form.setFieldValue("items.1.name", "bb");
    flush();

    expect(view.rows()).toStrictEqual(["a", "bb-second"]);
    expect(view.elements()[1]).toBe(second);
  });

  test("keeps an edited row's state when a row before it is removed", () => {
    const form = mountForm({ initialValues: { items: [{ name: "a" }, { name: "b" }] } });
    const view = renderRows(form);
    view.marks[1]?.("-second");
    flush();

    form.setFieldValue("items.1.name", "bb");
    flush();
    expect(view.rows()).toStrictEqual(["a", "bb-second"]);
    form.removeListItem("items", 0);
    flush();
    expect(view.rows()).toStrictEqual(["bb-second"]);
    form.setFieldValue("items.0.name", "bbb");
    form.insertListItem("items", { name: "c" }, 0);
    flush();

    expect(view.rows()).toStrictEqual(["c", "bbb-second"]);
  });
});

describe("a <For> over a list that holds one item twice", () => {
  test("keeps the second row through writes to another field and to the row", () => {
    const form = mountForm({ initialValues: { items: [] as Item[], other: "" } });
    const view = renderRows(form);
    const empty = { name: "" };
    form.insertListItem("items", empty);
    form.insertListItem("items", empty);
    flush();
    view.marks[1]?.("-second");
    flush();
    const [, second] = view.elements();

    form.setFieldValue("other", "a");
    flush();
    form.setFieldValue("other", "ab");
    flush();
    form.setFieldValue("other", "abc");
    flush();
    expect(view.rows()).toStrictEqual(["", "-second"]);
    expect(view.elements()[1]).toBe(second);

    form.setFieldValue("items.1.name", "x");
    flush();
    expect(view.rows()).toStrictEqual(["", "x-second"]);
    expect(view.elements()[1]).toBe(second);
    expect(view.marks).toHaveLength(2);
  });

  test("keeps both rows when the first of them changes", () => {
    const empty = { name: "" };
    const form = mountForm({ initialValues: { items: [empty, empty] } });
    const view = renderRows(form);
    view.marks[0]?.("-first");
    view.marks[1]?.("-second");
    flush();
    const rows = view.elements();

    form.setFieldValue("items.0.name", "x");
    flush();

    expect(view.rows()).toStrictEqual(["x-first", "-second"]);
    expect(view.elements()).toStrictEqual(rows);
  });

  test("keeps both rows when setValues holds an item and its edited copy", () => {
    const form = mountForm({ initialValues: { items: [{ name: "a" }], other: "" } });
    const [original] = form.getValues().items;
    form.setFieldValue("items.0.name", "aa");
    const [edited] = form.getValues().items;
    if (original === undefined || edited === undefined) throw new Error("the list has an item");
    form.setValues({ items: [original, edited] });
    flush();
    const view = renderRows(form);
    view.marks[0]?.("-first");
    view.marks[1]?.("-second");
    flush();
    const rows = view.elements();

    form.setFieldValue("other", "a");
    flush();
    form.setFieldValue("other", "ab");
    flush();

    expect(view.rows()).toStrictEqual(["a-first", "aa-second"]);
    expect(view.elements()).toStrictEqual(rows);
  });

  test("keeps the second row when the first is removed", () => {
    const form = mountForm({ initialValues: { items: [] as Item[] } });
    const view = renderRows(form);
    const empty = { name: "" };
    form.insertListItem("items", empty);
    form.insertListItem("items", empty);
    flush();
    view.marks[0]?.("-first");
    view.marks[1]?.("-second");
    flush();
    const [, second] = view.elements();

    form.removeListItem("items", 0);
    flush();

    expect(view.rows()).toStrictEqual(["-second"]);
    expect(view.elements()).toStrictEqual([second]);
  });

  test("moves each row with its item when a reorder puts another item before both", () => {
    const form = mountForm({ initialValues: { items: [] as Item[] } });
    const view = renderRows(form);
    const empty = { name: "" };
    form.insertListItem("items", empty);
    form.insertListItem("items", empty);
    form.insertListItem("items", { name: "b" });
    flush();
    view.marks[0]?.("-first");
    view.marks[1]?.("-second");
    view.marks[2]?.("-third");
    flush();
    const [first, second, third] = view.elements();

    form.reorderListItem("items", { from: 2, to: 0 });
    flush();

    expect(view.rows()).toStrictEqual(["b-third", "-first", "-second"]);
    expect(view.elements()).toStrictEqual([third, first, second]);
  });
});

describe("a <For> over a list while validations run", () => {
  test("keeps the second row when the first is removed after a staged validation step", async () => {
    const pending: (() => void)[] = [];
    const form = mountForm({
      initialValues: { items: [] as Item[] },
      validate: {
        items: {
          name: () =>
            new Promise<null>((resolve) => {
              pending.push(() => resolve(null));
            }),
        },
      },
    });
    const view = renderRows(form);
    const empty = { name: "" };
    form.insertListItem("items", empty);
    form.insertListItem("items", empty);
    flush();
    view.marks[0]?.("-first");
    view.marks[1]?.("-second");
    flush();
    const [, second] = view.elements();

    const first = form.validate();
    const latest = form.validate();
    form.removeListItem("items", 0);
    flush();

    expect(form.validating).toBe(true);
    expect(view.rows()).toStrictEqual(["-second"]);
    expect(view.elements()).toStrictEqual([second]);

    for (const resolve of pending.splice(0)) resolve();
    await Promise.all([first, latest]);
    flush();

    expect(form.validating).toBe(false);
    expect(view.rows()).toStrictEqual(["-second"]);
    expect(view.elements()).toStrictEqual([second]);
  });
});

describe("a <For> over a list given again in another order", () => {
  test("keeps each row whose item it still holds, and gives a new item in a kept row's old place a new one", () => {
    const [a, b] = [{ name: "a" }, { name: "b" }];
    const form = mountForm({ initialValues: { items: [a, b] } });
    const view = renderRows(form);
    view.marks[0]?.("-first");
    view.marks[1]?.("-second");
    flush();

    form.setFieldValue("items", [b, a]);
    flush();
    expect(view.rows()).toStrictEqual(["b-second", "a-first"]);

    form.setFieldValue("items", [{ name: "c" }, b]);
    flush();
    expect(view.rows()).toStrictEqual(["c", "b-second"]);
  });

  test("moves the row of an item held twice, and leaves the one that stays in place", () => {
    const [empty, b] = [{ name: "" }, { name: "b" }];
    const form = mountForm({ initialValues: { items: [empty, b, empty] } });
    const view = renderRows(form);
    view.marks[0]?.("-first");
    view.marks[2]?.("-third");
    flush();

    form.setFieldValue("items", [empty, empty]);
    flush();

    expect(view.rows()).toStrictEqual(["-first", "-third"]);
  });

  test("keeps the rows of a list inside a row whose item is given again", () => {
    const [a, b] = [{ name: "a" }, { name: "b" }];
    const form = mountForm({ initialValues: { groups: [{ items: [a, b] }] } });
    const view = renderRows({
      get values() {
        return { items: form.values.groups[0]?.items ?? [] };
      },
    });
    view.marks[0]?.("-first");
    view.marks[1]?.("-second");
    flush();

    form.setFieldValue("groups", [{ items: [b, a] }]);
    flush();

    expect(view.rows()).toStrictEqual(["b-second", "a-first"]);
  });
});
