import fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { createForm, type CreateFormReturn } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/harness.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

type Values = { name: string; tags: string[] };

type Real = { form: CreateFormReturn<Values>; heard: Heard };

type Heard = { name: [string, string][]; tags: [string[], string[]][] };

type Model = {
  values: Values;
  snapshot: Values;
  initialized: boolean;
  nameError: string | undefined;
  tagErrors: (string | undefined)[];
  nameTouched: boolean;
  tagsTouched: boolean[];
  nameDirty: boolean | undefined;
  tagsDirty: boolean | undefined;
  heard: Heard;
};

const text = fc.constantFrom("", "a", "b");

const tagList = fc.array(text, { maxLength: 3 });

function sameTags(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((tag, index) => tag === right[index]);
}

function moved<Item>(list: readonly Item[], from: number, to: number): Item[] {
  const copy = list.slice();
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item as Item);
  return copy;
}

function nameChanged(model: Model, previous: Values): void {
  if (previous.name !== model.values.name)
    model.heard.name.push([previous.name, model.values.name]);
}

function tagsChanged(model: Model, previous: Values): void {
  if (previous.tags !== model.values.tags)
    model.heard.tags.push([previous.tags, model.values.tags]);
}

function observe(model: Model, { form, heard }: Real): void {
  expect(form.getValues(), "the values").toStrictEqual(model.values);
  expect(form.getInitialValues(), "the initial values").toStrictEqual(model.snapshot);
  expect(form.isTouched("name"), "name is touched").toBe(model.nameTouched);
  expect(form.isTouched("tags"), "a tag is touched").toBe(model.tagsTouched.includes(true));
  for (const [index, touched] of model.tagsTouched.entries()) {
    expect(form.isTouched(`tags.${index}`), `tag ${index} is touched`).toBe(touched);
  }
  expect(form.isDirty("name"), "name is dirty").toBe(
    model.nameDirty ?? model.values.name !== model.snapshot.name,
  );
  expect(form.isDirty("tags"), "the tags are dirty").toBe(
    model.tagsDirty ?? !sameTags(model.values.tags, model.snapshot.tags),
  );
  expect(heard.name, "what the name watcher heard").toStrictEqual(model.heard.name);
  expect(heard.tags, "what the tags watcher heard").toStrictEqual(model.heard.tags);
}

function errorsOf(model: Model): Record<string, string> {
  return Object.fromEntries([
    ...(model.nameError === undefined ? [] : [["name", model.nameError]]),
    ...model.tagErrors.flatMap((error, index) =>
      error === undefined ? [] : [[`tags.${index}`, error]],
    ),
  ]);
}

function command(
  label: string,
  check: (model: Model) => boolean,
  run: (model: Model, real: Real) => void,
): fc.Command<Model, Real> {
  return {
    check,
    run: (model, real) => {
      run(model, real);
      observe(model, real);
    },
    toString: () => label,
  };
}

const always = () => true;

const commands = [
  text.map((name) =>
    command(`setFieldValue name ${name}`, always, (model, { form }) => {
      form.setFieldValue("name", name);
      const previous = model.values;
      model.nameTouched = true;
      model.nameError = undefined;
      if (name !== previous.name) model.values = { ...previous, name };
      model.nameDirty = name !== model.snapshot.name;
      nameChanged(model, previous);
    }),
  ),
  fc.tuple(fc.nat(2), text).map(([index, tag]) =>
    command(
      `setFieldValue tags.${index} ${tag}`,
      (model) => index < model.values.tags.length,
      (model, { form }) => {
        form.setFieldValue(`tags.${index}`, tag);
        const previous = model.values;
        model.tagsTouched[index] = true;
        model.tagErrors[index] = undefined;
        if (previous.tags[index] !== tag) {
          model.values = { ...previous, tags: previous.tags.with(index, tag) };
        }
        if (model.tagsDirty !== undefined) {
          model.tagsDirty = !sameTags(model.values.tags, model.snapshot.tags);
        }
        tagsChanged(model, previous);
      },
    ),
  ),
  fc.tuple(text, fc.option(fc.nat(3), { nil: undefined })).map(([tag, index]) =>
    command(
      `insertListItem tags ${tag} at ${index}`,
      (model) => index === undefined || index <= model.values.tags.length,
      (model, { form }) => {
        form.insertListItem("tags", tag, index);
        const previous = model.values;
        const at = index ?? previous.tags.length;
        model.values = { ...previous, tags: previous.tags.toSpliced(at, 0, tag) };
        model.tagErrors = model.tagErrors.toSpliced(at, 0, undefined);
        model.tagsTouched = model.tagsTouched.toSpliced(at, 0, false);
        model.tagsDirty = !sameTags(model.values.tags, model.snapshot.tags);
        tagsChanged(model, previous);
      },
    ),
  ),
  fc.nat(2).map((index) =>
    command(
      `removeListItem tags ${index}`,
      (model) => index < model.values.tags.length,
      (model, { form }) => {
        form.removeListItem("tags", index);
        const previous = model.values;
        model.values = { ...previous, tags: previous.tags.toSpliced(index, 1) };
        model.tagErrors = model.tagErrors.toSpliced(index, 1);
        model.tagsTouched = model.tagsTouched.toSpliced(index, 1);
        model.tagsDirty = !sameTags(model.values.tags, model.snapshot.tags);
        tagsChanged(model, previous);
      },
    ),
  ),
  fc.tuple(fc.nat(2), fc.nat(2)).map(([from, to]) =>
    command(
      `reorderListItem tags ${from} to ${to}`,
      (model) => from < model.values.tags.length && to < model.values.tags.length,
      (model, { form }) => {
        form.reorderListItem("tags", { from, to });
        const previous = model.values;
        model.values = { ...previous, tags: moved(previous.tags, from, to) };
        model.tagErrors = moved(model.tagErrors, from, to);
        model.tagsTouched = moved(model.tagsTouched, from, to);
        model.tagsDirty = !sameTags(model.values.tags, model.snapshot.tags);
        tagsChanged(model, previous);
      },
    ),
  ),
  fc.tuple(fc.nat(2), text).map(([index, tag]) =>
    command(
      `replaceListItem tags ${index} ${tag}`,
      (model) => index < model.values.tags.length,
      (model, { form }) => {
        form.replaceListItem("tags", index, tag);
        const previous = model.values;
        model.values = { ...previous, tags: previous.tags.with(index, tag) };
        model.tagsDirty = !sameTags(model.values.tags, model.snapshot.tags);
        tagsChanged(model, previous);
      },
    ),
  ),
  text.map((name) =>
    command(`setValues name ${name}`, always, (model, { form }) => {
      form.setValues({ name });
      const previous = model.values;
      model.values = { ...previous, name };
      model.nameDirty = name !== model.snapshot.name;
      model.nameError = undefined;
      model.tagErrors = model.tagErrors.map(() => undefined);
      nameChanged(model, previous);
    }),
  ),
  fc
    .tuple(fc.constantFrom("name", "tags.0", "tags.1"), fc.constantFrom("wrong", ""))
    .map(([path, error]) =>
      command(
        `setFieldError ${path} ${error}`,
        (model) => path === "name" || Number(path.slice(5)) < model.values.tags.length,
        (model, { form }) => {
          form.setFieldError(path, error === "" ? null : error);
          const next = error === "" ? undefined : error;
          if (path === "name") model.nameError = next;
          else model.tagErrors[Number(path.slice(5))] = next;
        },
      ),
    ),
  fc.constant(
    command("clearErrors", always, (model, { form }) => {
      form.clearErrors();
      model.nameError = undefined;
      model.tagErrors = model.tagErrors.map(() => undefined);
    }),
  ),
  fc.constantFrom("name", "tags.0").map((path) =>
    command(
      `focus ${path}`,
      (model) => path === "name" || model.values.tags.length > 0,
      (model, { form }) => {
        form.getInputProps(path).onFocus?.();
        if (path === "name") model.nameTouched = true;
        else model.tagsTouched[0] = true;
      },
    ),
  ),
  fc.constant(
    command("reset", always, (model, { form }) => {
      form.reset();
      const previous = model.values;
      model.values = model.snapshot;
      model.nameError = undefined;
      model.tagErrors = model.values.tags.map(() => undefined);
      model.nameTouched = false;
      model.tagsTouched = model.values.tags.map(() => false);
      model.nameDirty = undefined;
      model.tagsDirty = undefined;
      nameChanged(model, previous);
      tagsChanged(model, previous);
    }),
  ),
  fc.tuple(text, tagList).map(([name, tags]) =>
    command(`initialize ${name} ${tags.join(",")}`, always, (model, { form }) => {
      const given = { name, tags };
      form.initialize(given);
      const previous = model.values;
      if (!model.initialized) {
        model.initialized = true;
        model.values = { ...previous, ...given };
        model.snapshot = given;
        model.tagsTouched = Array.from(
          { length: Math.max(model.tagsTouched.length, model.values.tags.length) },
          (_touched, index) => model.tagsTouched[index] ?? false,
        );
      }
      model.nameError = undefined;
      model.tagErrors = model.values.tags.map(() => undefined);
      nameChanged(model, previous);
      tagsChanged(model, previous);
    }),
  ),
  fc.constant(
    command("flush", always, (model, { form }) => {
      flush();
      expect(form.values, "form.values after the flush").toStrictEqual(model.values);
      expect({ ...form.errors }, "form.errors after the flush").toStrictEqual(errorsOf(model));
      expect(form.initialized, "form.initialized after the flush").toBe(model.initialized);
    }),
  ),
];

test(
  "for every generated sequence of commands and flushes, values, touched, dirty, errors, lists, reset, initialize and watchers agree with a model",
  { tags: ["rule:form-create-form-model"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(
        text,
        tagList,
        fc.commands(commands, { maxCommands: 40, size: "medium" }),
        (name, tags, sequence) => {
          const initialValues = { name, tags };
          const real = mount((): Real => {
            const form = createForm<Values>({ initialValues });
            const heard: Heard = { name: [], tags: [] };
            form.watch("name", ({ previousValue, value }) =>
              heard.name.push([previousValue, value]),
            );
            form.watch("tags", ({ previousValue, value }) =>
              heard.tags.push([previousValue, value]),
            );
            return { form, heard };
          });
          const model: Model = {
            values: initialValues,
            snapshot: initialValues,
            initialized: false,
            nameError: undefined,
            tagErrors: tags.map(() => undefined),
            nameTouched: false,
            tagsTouched: tags.map(() => false),
            nameDirty: undefined,
            tagsDirty: undefined,
            heard: { name: [], tags: [] },
          };
          observe(model, real);
          fc.modelRun(() => ({ model, real }), sequence);
          unmount();
        },
      ),
    );
  },
);
