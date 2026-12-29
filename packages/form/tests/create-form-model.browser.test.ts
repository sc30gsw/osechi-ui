import { flush } from "solid-js";
import * as fc from "fast-check";
import { expect, test, vi } from "vite-plus/test";
import { createForm, type CreateFormReturn } from "#/src/index.ts";
import { mount, settleMicrotasks, unmount } from "#/tests/support/harness.ts";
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
  nameDirtyGiven: boolean;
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

function initialChanged(model: Model): void {
  const compared = (differs: boolean, flag: boolean | undefined) =>
    differs || (flag === undefined ? undefined : false);
  if (!model.nameDirtyGiven) {
    model.nameDirty = compared(model.values.name !== model.snapshot.name, model.nameDirty);
  }
  model.tagsDirty = compared(!sameTags(model.values.tags, model.snapshot.tags), model.tagsDirty);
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
      model.nameDirtyGiven = false;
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
        model.tagErrors[index] = undefined;
        model.tagsTouched[index] = false;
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
      model.nameDirtyGiven = false;
      model.nameError = undefined;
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
      model.nameDirtyGiven = false;
      nameChanged(model, previous);
      tagsChanged(model, previous);
    }),
  ),
  fc.boolean().map((asField) =>
    command(asField ? "getField name reset" : "resetField name", always, (model, { form }) => {
      if (asField) form.getField("name").reset();
      else form.resetField("name");
      const previous = model.values;
      if (previous.name !== model.snapshot.name) {
        model.values = { ...previous, name: model.snapshot.name };
      }
      model.nameError = undefined;
      if (asField) model.nameTouched = false;
      model.nameDirty = undefined;
      model.nameDirtyGiven = false;
      nameChanged(model, previous);
    }),
  ),
  fc.constant(
    command("resetField tags", always, (model, { form }) => {
      form.resetField("tags");
      const previous = model.values;
      model.values = { ...previous, tags: model.snapshot.tags };
      model.tagErrors = model.values.tags.map(() => undefined);
      model.tagsTouched = Array.from(
        { length: Math.max(model.tagsTouched.length, model.values.tags.length) },
        (_touched, index) => model.tagsTouched[index] ?? false,
      );
      model.tagsDirty = undefined;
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
        initialChanged(model);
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
  fc.tuple(text, tagList).map(([name, tags]) =>
    command(`setInitialValues ${name} ${tags.join(",")}`, always, (model, { form }) => {
      const given = { name, tags };
      form.setInitialValues(given);
      model.snapshot = given;
      initialChanged(model);
    }),
  ),
  fc.boolean().map((dirty) =>
    command(`setDirty name ${dirty}`, always, (model, { form }) => {
      form.setDirty({ name: dirty });
      model.nameDirty = dirty;
      model.tagsDirty = undefined;
      model.nameDirtyGiven = true;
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
            nameDirtyGiven: false,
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

type Run = { scope: "form" | "name"; submit: boolean; values: { name: string }; settled: boolean };

type TimingReal = {
  form: CreateFormReturn<{ name: string }, { name: string }, TimingRules>;
  calls: { resolve: (error: string | null) => void }[];
  succeeded: { name: string }[];
  failed: { name: string }[];
  handlers: (() => void)[];
  debounce: number;
};

type TimingRules = { name: () => Promise<string | null> };

type TimingModel = {
  name: string;
  snapshot: string;
  runs: Run[];
  current: { form: number | undefined; name: number | undefined };
  waiting: boolean;
  error: string | undefined;
  submits: number;
  succeeded: { name: string }[];
  failed: { name: string }[];
  handlers: { inFlight: boolean }[];
};

function observeTiming(model: TimingModel, { form, succeeded, failed }: TimingReal): void {
  expect(form.getValues(), "the values").toStrictEqual({ name: model.name });
  const nameValidates = model.waiting || model.current.name !== undefined;
  const validates = model.current.form !== undefined || nameValidates;
  expect(form.isValidating(), "the form is validating").toBe(validates);
  expect(form.isValidating("name"), "name is validating").toBe(nameValidates);
  expect(succeeded, "the values handleSubmit was given").toStrictEqual(model.succeeded);
  expect(failed, "the values handleFailure was given").toStrictEqual(model.failed);
  flush();
  expect({ ...form.errors }, "form.errors after the flush").toStrictEqual(
    model.error === undefined ? {} : { name: model.error },
  );
  expect(form.validating, "form.validating after the flush").toBe(validates);
  expect(form.submitting, "form.submitting after the flush").toBe(model.submits > 0);
}

function started(model: TimingModel, scope: Run["scope"], submit: boolean): void {
  const superseded = model.current[scope];
  const older = superseded === undefined ? undefined : model.runs[superseded];
  const submitWaits = older?.submit === true;
  if (older !== undefined) older.submit = false;
  if (submit && submitWaits) model.submits -= 1;
  model.current[scope] = model.runs.length;
  if (scope === "name") model.waiting = false;
  model.runs.push({
    scope,
    submit: submit || submitWaits,
    values: { name: model.name },
    settled: false,
  });
}

function changed(model: TimingModel, debounce: number): void {
  model.error = undefined;
  if (debounce > 0) {
    model.waiting = true;
    model.current.name = undefined;
  } else started(model, "name", false);
}

function inFlight({ runs }: TimingModel): { index: number; run: Run }[] {
  return runs.flatMap((run, index) => (run.settled ? [] : [{ index, run }]));
}

function timingCommand(
  label: string,
  check: (model: TimingModel) => boolean,
  run: (model: TimingModel, real: TimingReal) => Promise<void> | void,
): fc.AsyncCommand<TimingModel, TimingReal> {
  return {
    check,
    run: async (model, real) => {
      await run(model, real);
      observeTiming(model, real);
    },
    toString: () => label,
  };
}

const timingCommands = [
  text.map((name) =>
    timingCommand(`setFieldValue name ${name}`, always, (model, real) => {
      real.form.setFieldValue("name", name);
      if (name === model.name) return;
      model.name = name;
      changed(model, real.debounce);
    }),
  ),
  fc.constant(
    timingCommand("blur name", always, (model, real) => {
      real.form.getInputProps("name").onBlur?.();
      changed(model, real.debounce);
    }),
  ),
  fc.constant(
    timingCommand("debounce passes", always, (model, real) => {
      vi.advanceTimersByTime(real.debounce);
      if (model.waiting) changed(model, 0);
    }),
  ),
  fc.constant(
    timingCommand("validate", always, (model, { form }) => {
      void form.validate();
      started(model, "form", false);
    }),
  ),
  fc.constant(
    timingCommand("validateField name", always, (model, { form }) => {
      void form.validateField("name");
      started(model, "name", false);
    }),
  ),
  fc.constant(
    timingCommand("submit", always, (model, real) => {
      real.form.onSubmit(
        (values) => {
          real.succeeded.push(values);
          const { promise, resolve } = Promise.withResolvers<void>();
          real.handlers.push(resolve);
          return promise;
        },
        (_errors, values) => {
          real.failed.push(values);
        },
      )();
      model.submits += 1;
      started(model, "form", true);
    }),
  ),
  fc.tuple(fc.nat(9), fc.constantFrom("wrong", "")).map(([pick, error]) =>
    timingCommand(
      `result ${pick} from the newest in flight ${error}`,
      (model) => inFlight(model).length > 0,
      async (model, real) => {
        const pending = inFlight(model);
        const picked = pending.at(-1 - (pick % pending.length));
        if (picked === undefined) return;
        const { index, run } = picked;
        real.calls[index]?.resolve(error === "" ? null : error);
        await settleMicrotasks();
        model.runs[index] = { ...run, settled: true };
        const current = model.current[run.scope] === index;
        if (current) {
          model.current[run.scope] = undefined;
          model.error = error === "" ? undefined : error;
        }
        if (!run.submit) return;
        if (current && error === "") {
          model.succeeded.push(run.values);
          model.handlers.push({ inFlight: true });
          return;
        }
        if (current) model.failed.push(run.values);
        model.submits -= 1;
      },
    ),
  ),
  fc.constant(
    timingCommand(
      "handleSubmit settles",
      (model) => model.handlers.length > 0,
      async (model, real) => {
        real.handlers.shift()?.();
        await settleMicrotasks();
        if (model.handlers.shift()?.inFlight === true) model.submits -= 1;
      },
    ),
  ),
  fc.constant(
    timingCommand("reset", always, (model, { form }) => {
      form.reset();
      model.name = model.snapshot;
      model.current = { form: undefined, name: undefined };
      model.waiting = false;
      model.error = undefined;
      model.submits = 0;
      model.runs = model.runs.map((run) => ({ ...run, submit: false }));
      model.handlers = model.handlers.map(() => ({ inFlight: false }));
    }),
  ),
];

test(
  "for every generated sequence of edits, blurs, debounces, validations, submits, results in any order, settled handlers and resets, the errors, validating, submitting and the handlers called agree with a model",
  { tags: ["rule:form-create-form-model"] },
  async (context) => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      await assertProperty(
        context,
        fc.property(
          text,
          fc.constantFrom(0, 50),
          fc.commands(timingCommands, { maxCommands: 30, size: "medium" }),
          async (name, debounce, sequence) => {
            const real = mount((): TimingReal => {
              const calls: TimingReal["calls"] = [];
              const rules: TimingRules = {
                name: () =>
                  new Promise<string | null>((resolve) => {
                    calls.push({ resolve });
                  }),
              };
              return {
                form: createForm<{ name: string }, { name: string }, TimingRules>({
                  initialValues: { name },
                  validate: rules,
                  validateInputOnChange: true,
                  validateInputOnBlur: true,
                  validateDebounce: debounce,
                }),
                calls,
                succeeded: [],
                failed: [],
                handlers: [],
                debounce,
              };
            });
            const model: TimingModel = {
              name,
              snapshot: name,
              runs: [],
              current: { form: undefined, name: undefined },
              waiting: false,
              error: undefined,
              submits: 0,
              succeeded: [],
              failed: [],
              handlers: [],
            };
            observeTiming(model, real);
            await fc.asyncModelRun(() => ({ model, real }), sequence);
            unmount();
            vi.clearAllTimers();
          },
        ),
      );
    } finally {
      vi.useRealTimers();
    }
  },
);
