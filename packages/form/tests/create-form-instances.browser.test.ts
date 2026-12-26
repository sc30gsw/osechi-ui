import { flush, markRaw } from "solid-js";
import { describe, expect, test } from "vite-plus/test";
import { createField } from "#/src/index.ts";
import { mount, mountForm } from "#/tests/support/harness.ts";

class Price {
  readonly #cents: number;
  constructor(cents: number) {
    this.#cents = cents;
  }
  show(): string {
    return (this.#cents / 100).toFixed(2);
  }
}

class Money {
  currency: string;
  readonly #cents: number;
  constructor(cents: number, currency: string) {
    this.#cents = cents;
    this.currency = currency;
  }
  show(): string {
    return `${this.#cents} ${this.currency}`;
  }
}
markRaw(Money);

describe.each([
  {
    kind: "a class instance with only private fields",
    first: () => new Price(150),
    next: () => new Price(275),
    before: "1.50",
    after: "2.75",
  },
  {
    kind: "an instance of a class given to markRaw",
    first: () => new Money(150, "JPY"),
    next: () => new Money(275, "JPY"),
    before: "150 JPY",
    after: "275 JPY",
  },
])("$kind", ({ first, next, before, after }) => {
  test("keeps its methods in every place a form serves it, before and after a write", () => {
    const form = mountForm({ initialValues: { price: first(), prices: [first()], name: "" } });
    const props = form.getInputProps("price");
    const watched = form.watchValue("price");
    const shown = () => [
      form.getValues().price.show(),
      form.values.price.show(),
      form.values.prices[0]?.show(),
      props.value?.show(),
      watched().show(),
    ];
    expect(shown()).toStrictEqual(Array.from({ length: 5 }, () => before));

    form.setFieldValue("name", "a");
    form.setFieldValue("price", next());
    form.replaceListItem("prices", 0, next());
    flush();

    expect(shown()).toStrictEqual(Array.from({ length: 5 }, () => after));
  });

  test("keeps its methods in a field", () => {
    const field = mount(() => createField({ initialValue: first() }));
    expect(field.getInputProps().value.show()).toBe(before);

    field.setValue(next());
    flush();

    expect(field.getInputProps().value.show()).toBe(after);
  });
});

test("a path into an instance of a class given to markRaw writes nothing", () => {
  const price = new Money(150, "JPY");
  const form = mountForm({ initialValues: { price } });

  form.setFieldValue("price.currency", "USD");

  expect(form.getValues().price).toBe(price);
  expect(price.show()).toBe("150 JPY");
});

test("a path into another class instance writes a copy with its class", () => {
  class Item {
    name = "a";
    greet(): string {
      return `hello ${this.name}`;
    }
  }
  const item = new Item();
  const form = mountForm({ initialValues: { items: [item] } });

  form.setFieldValue("items.0.name", "b");
  flush();

  expect(item.name).toBe("a");
  expect(form.values.items[0]?.greet()).toBe("hello b");
  expect(form.getValues().items[0]).toBeInstanceOf(Item);
});

function filesOf(...names: string[]): FileList {
  const transfer = new DataTransfer();
  for (const name of names)
    transfer.items.add(new File([name], name, { type: "text/plain", lastModified: 1 }));
  return transfer.files;
}

test("a changed file, list of files, Map or Set makes its field and the form dirty, and an equal one does not", () => {
  const photo = new File(["a"], "a", { lastModified: 1 });
  const papers = filesOf("a");
  const start = () => ({
    photo: photo as File | null,
    papers,
    none: filesOf(),
    tags: new Set(["a"]),
    counts: new Map([["a", 1]]),
  });
  const form = mountForm({ initialValues: start() });

  form.setValues(start());
  expect(form.isDirty()).toBe(false);

  const changes = {
    photo: new File(["a"], "a", { lastModified: 1 }),
    papers: filesOf("a", "b"),
    none: filesOf("b"),
    tags: new Set(["b"]),
    counts: new Map([["a", 2]]),
  };
  for (const path of Object.keys(changes) as (keyof typeof changes)[]) {
    form.setFieldValue(path, changes[path]);
    expect(form.isDirty(path), path).toBe(true);
    expect(form.isDirty(), path).toBe(true);
    form.reset();
  }
  expect(form.isDirty()).toBe(false);
});

test("a date object set back to the same moment leaves the form clean, whatever it cached", () => {
  class Moment {
    readonly time: number;
    label: string | undefined = undefined;
    constructor(time: number) {
      this.time = time;
    }
    valueOf(): number {
      return this.time;
    }
    format(): string {
      return (this.label ??= new Date(this.time).toISOString());
    }
  }
  const start = new Moment(1);
  const form = mountForm({ initialValues: { at: start } });
  start.format();

  form.setFieldValue("at", new Moment(2));
  expect(form.isDirty("at")).toBe(true);
  form.setFieldValue("at", new Moment(1));
  expect(form.isDirty("at")).toBe(false);
  expect(form.isDirty()).toBe(false);
});

test("a Map or a Set of another window is compared by what it holds too, and a file by identity", () => {
  const frame = document.createElement("iframe");
  document.body.append(frame);
  const other = frame.contentWindow as (Window & typeof globalThis) | null;
  if (other === null) throw new Error("the frame has no window");
  const photoOf = () => new other.File(["a"], "a", { lastModified: 1 });
  const photo = photoOf();
  const start = (text: string) => ({
    tags: new other.Set([text]),
    counts: new other.Map([[text, 1]]),
    photo: text === "a" ? photo : photoOf(),
  });
  const form = mountForm({ initialValues: start("a") });

  form.setValues(start("a"));
  expect(form.isDirty()).toBe(false);
  form.setValues(start("b"));
  expect(form.getDirty()).toStrictEqual({ tags: true, counts: true, photo: true });
  frame.remove();
});

test("a Map or a Set whose contents point back to it is written and compared as any other", () => {
  const start = (title: string) => {
    const folder = { title, files: new Map<string, unknown>(), tags: new Set<unknown>() };
    folder.files.set("parent", folder);
    folder.tags.add(folder);
    return { files: folder.files, tags: folder.tags };
  };
  const form = mountForm({ initialValues: start("a") });
  const next = start("b");

  form.setFieldValue("files", next.files);
  form.setFieldValue("tags", next.tags);
  flush();

  expect(form.values.files).toBe(next.files);
  expect(form.values.tags).toBe(next.tags);
  expect(form.getDirty()).toStrictEqual({ files: true, tags: true });
  form.setValues(start("a"));
  expect(form.isDirty()).toBe(false);
});
