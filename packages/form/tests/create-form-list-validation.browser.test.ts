import { flush } from "solid-js";
import * as fc from "fast-check";
import { describe, expect, test, vi } from "vite-plus/test";
import { createForm, formRootRule } from "#/src/index.ts";
import { mount, settleMicrotasks, unmount } from "#/tests/support/harness.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

type Item = { id: number };

type Row = { key: number; id: number; error: string | undefined };

type Judged = { key: number; id: number };

type Run = { scope: "form" | "field"; judged: readonly Judged[]; current: boolean };

type Model = { rows: Row[]; runs: Run[]; next: number };

type Step =
  | { kind: "insert"; at: number }
  | { kind: "remove"; at: number }
  | { kind: "reorder"; from: number; to: number }
  | { kind: "replace"; at: number }
  | { kind: "validate" }
  | { kind: "validateField"; at: number }
  | { kind: "settle"; which: number };

const at = fc.nat(3);

const step: fc.Arbitrary<Step> = fc.oneof(
  fc.record({ kind: fc.constant("insert" as const), at }),
  fc.record({ kind: fc.constant("remove" as const), at }),
  fc.record({ kind: fc.constant("reorder" as const), from: at, to: at }),
  fc.record({ kind: fc.constant("replace" as const), at }),
  fc.record({ kind: fc.constant("validate" as const) }),
  fc.record({ kind: fc.constant("validateField" as const), at }),
  fc.record({ kind: fc.constant("settle" as const), which: at }),
);

function superseding(runs: readonly Run[], scope: Run["scope"], key?: number): Run[] {
  return runs.map((run) =>
    run.scope === scope && (scope === "form" || run.judged[0]?.key === key)
      ? { ...run, current: false }
      : run,
  );
}

function settled(rows: readonly Row[], run: Run): Row[] {
  if (!run.current) return [...rows];
  return rows.map((row) => {
    const judged = run.judged.find(({ key }) => key === row.key);
    return judged === undefined ? row : { ...row, error: `bad:${judged.id}` };
  });
}

type ListStep = Extract<Step, { kind: "insert" | "remove" | "reorder" | "replace" }>;

function listEdited(model: Model, taken: ListStep): Model {
  const { rows, runs, next } = model;
  switch (taken.kind) {
    case "insert":
      return taken.at > rows.length
        ? model
        : {
            rows: rows.toSpliced(taken.at, 0, { key: next, id: next, error: undefined }),
            runs,
            next: next + 1,
          };
    case "remove": {
      const removed = rows[taken.at];
      return removed === undefined
        ? model
        : {
            rows: rows.toSpliced(taken.at, 1),
            runs: superseding(runs, "field", removed.key),
            next,
          };
    }
    case "reorder": {
      const moving = rows[taken.from];
      return moving === undefined || taken.to >= rows.length
        ? model
        : { rows: rows.toSpliced(taken.from, 1).toSpliced(taken.to, 0, moving), runs, next };
    }
    case "replace": {
      const replaced = rows[taken.at];
      return replaced === undefined
        ? model
        : {
            rows: rows.with(taken.at, { key: next, id: next, error: undefined }),
            runs: superseding(runs, "field", replaced.key),
            next: next + 1,
          };
    }
  }
}

function formStarted({ rows, runs, next }: Model): Model {
  const judged = rows.map(({ key, id }) => ({ key, id }));
  const earlier = superseding(runs, "form");
  return judged.length === 0
    ? { rows, runs: earlier, next }
    : { rows, runs: [...earlier, { scope: "form", judged, current: true }], next };
}

function fieldStarted(model: Model, index: number): Model {
  const { rows, runs, next } = model;
  const row = rows[index];
  if (row === undefined) return model;
  return {
    rows,
    runs: [
      ...superseding(runs, "field", row.key),
      { scope: "field", judged: [{ key: row.key, id: row.id }], current: true },
    ],
    next,
  };
}

function runSettled(model: Model, which: number): Model {
  const { rows, runs, next } = model;
  const index = which % runs.length;
  const run = runs[index];
  return run === undefined
    ? model
    : { rows: settled(rows, run), runs: runs.toSpliced(index, 1), next };
}

function applied(model: Model, taken: Step): Model {
  switch (taken.kind) {
    case "validate":
      return formStarted(model);
    case "validateField":
      return fieldStarted(model, taken.at);
    case "settle":
      return runSettled(model, taken.which);
    default:
      return listEdited(model, taken);
  }
}

function errorsIn(rows: readonly Row[]): Record<string, string> {
  return Object.fromEntries(
    rows.flatMap((row, index) =>
      row.error === undefined ? [] : [[`items.${index}.id`, row.error] as const],
    ),
  );
}

function rowsForm(count: number, signals: AbortSignal[] = []) {
  const gates: (() => void)[] = [];
  const form = mount(() =>
    createForm({
      initialValues: { items: Array.from({ length: count }, (_row, id): Item => ({ id })) },
      validate: {
        items: {
          id: (id: unknown, _values: unknown, _path: string, signal: AbortSignal) => {
            signals.push(signal);
            return new Promise<string>((resolve) => gates.push(() => resolve(`bad:${String(id)}`)));
          },
        },
      },
    }),
  );
  const runs: (() => void)[][] = [];
  const started = (validate: () => unknown) => {
    const before = gates.length;
    void validate();
    if (gates.length > before) runs.push(gates.splice(before));
  };
  const settle = async (which: number) => {
    for (const gate of runs.splice(which, 1).flat()) gate();
    await settleMicrotasks();
    flush();
  };
  return { form, runs, started, settle };
}

test(
  "for generated list changes, validations and results in any order, each error is on the row its validation judged",
  { tags: ["rule:form-list-result-follows-row"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(
        fc.integer({ min: 1, max: 3 }),
        fc.array(step, { maxLength: 10 }),
        async (count, steps) => {
          const { form, runs, started, settle } = rowsForm(count);
          let next = count;
          let model: Model = {
            rows: Array.from({ length: count }, (_row, id) => ({ key: id, id, error: undefined })),
            runs: [],
            next: count,
          };
          for (const taken of steps) {
            const length = form.getValues().items.length;
            if (taken.kind === "insert" && taken.at <= length) {
              form.insertListItem("items", { id: next++ }, taken.at);
            } else if (taken.kind === "remove" && taken.at < length) {
              form.removeListItem("items", taken.at);
            } else if (taken.kind === "reorder" && taken.from < length && taken.to < length) {
              form.reorderListItem("items", { from: taken.from, to: taken.to });
            } else if (taken.kind === "replace" && taken.at < length) {
              form.replaceListItem("items", taken.at, { id: next++ });
            } else if (taken.kind === "validate") {
              started(() => form.validate());
            } else if (taken.kind === "validateField" && taken.at < length) {
              started(() => form.validateField(`items.${taken.at}.id`));
            } else if (taken.kind === "settle" && runs.length > 0) {
              await settle(taken.which % runs.length);
            }
            flush();
            model = applied(model, taken);
            expect(form.getValues().items.map((item) => item.id)).toStrictEqual(
              model.rows.map((row) => row.id),
            );
            expect({ ...form.errors }).toStrictEqual(errorsIn(model.rows));
          }
          unmount();
        },
      ),
    );
  },
);

test(
  "a row's validation in flight is aborted, resolves superseded and writes nothing once the row is removed",
  { tags: ["rule:form-list-result-follows-row"] },
  async () => {
    const signals: AbortSignal[] = [];
    const { form, started, settle } = rowsForm(2, signals);

    let validating: unknown;
    started(() => (validating = form.validateField("items.0.id")));
    form.removeListItem("items", 0);

    expect(signals.map((signal) => signal.aborted)).toStrictEqual([true]);

    await settle(0);

    await expect(validating).resolves.toMatchObject({ superseded: true });
    expect({ ...form.errors }).toStrictEqual({});
  },
);

test(
  "a replaced row is a new row, so the validation in flight of the one before resolves superseded and writes nothing",
  { tags: ["rule:form-list-result-follows-row"] },
  async () => {
    const { form, started, settle } = rowsForm(2);

    let validating: unknown;
    started(() => (validating = form.validateField("items.0.id")));
    form.replaceListItem("items", 0, { id: 7 });
    await settle(0);

    await expect(validating).resolves.toMatchObject({ superseded: true });
    expect({ ...form.errors }).toStrictEqual({});
  },
);

test(
  "a form result says nothing of a row replaced while it ran, and keeps the error the new row got since",
  { tags: ["rule:form-list-result-follows-row"] },
  async () => {
    const { form, started, settle } = rowsForm(2);

    started(() => form.validate());
    form.replaceListItem("items", 0, { id: 7 });
    form.setFieldError("items.0.id", "mine");
    await settle(0);

    expect({ ...form.errors }).toStrictEqual({ "items.0.id": "mine", "items.1.id": "bad:1" });
  },
);

describe("the rule of the list itself", () => {
  const listForm = (options: {
    validateInputOnChange?: boolean | string[];
    validateDebounce?: number;
    clearInputErrorOnChange?: boolean;
  }) =>
    mount(() =>
      createForm({
        initialValues: { jobs: [{ title: "" }, { title: "" }] },
        initialErrors: { jobs: "old", "jobs.0.title": "row", name: "beside" },
        validate: {
          jobs: {
            [formRootRule]: (jobs: unknown[]) => (jobs.length === 0 ? "Add a job" : null),
            title: () => "row",
          },
        },
        ...options,
      }),
    );
  const row = { "jobs.0.title": "row", name: "beside" };

  test.for(["insert", "remove", "reorder", "replace"] as const)(
    "%s clears the error of the list, and none beside it",
    (command) => {
      const form = listForm({});

      if (command === "insert") form.insertListItem("jobs", { title: "" });
      if (command === "remove") form.removeListItem("jobs", 1);
      if (command === "reorder") form.reorderListItem("jobs", { from: 0, to: 0 });
      if (command === "replace") form.replaceListItem("jobs", 1, { title: "" });
      flush();

      expect({ ...form.errors }).toStrictEqual(row);
    },
  );

  test("a command keeps the error of the list when clearInputErrorOnChange is false", () => {
    const form = listForm({ clearInputErrorOnChange: false });

    form.insertListItem("jobs", { title: "" });
    flush();

    expect({ ...form.errors }).toStrictEqual({ jobs: "old", ...row });
  });

  test("a command runs the rule of a list that validateInputOnChange names, and not those of its rows", () => {
    const form = listForm({ validateInputOnChange: ["jobs"] });

    form.removeListItem("jobs", 0);
    form.removeListItem("jobs", 0);
    flush();
    expect({ ...form.errors }).toStrictEqual({ jobs: "Add a job", name: "beside" });

    form.insertListItem("jobs", { title: "" });
    flush();
    expect({ ...form.errors }).toStrictEqual({ name: "beside" });
  });

  test("a command waits for validateDebounce before it runs the rule of the list", () => {
    vi.useFakeTimers();
    const form = listForm({ validateInputOnChange: ["jobs"], validateDebounce: 100 });

    form.removeListItem("jobs", 0);
    form.removeListItem("jobs", 0);
    flush();
    expect({ ...form.errors }).toStrictEqual({ name: "beside" });
    expect(form.isValidating("jobs")).toBe(true);

    vi.advanceTimersByTime(100);
    flush();
    expect({ ...form.errors }).toStrictEqual({ jobs: "Add a job", name: "beside" });
    expect(form.isValidating("jobs")).toBe(false);
    vi.useRealTimers();
  });

  test("a command leaves the wait of what holds the list, whose rule then reads the changed list", () => {
    vi.useFakeTimers();
    const judged: unknown[] = [];
    const form = mount(() =>
      createForm({
        initialValues: { team: { jobs: [1] } },
        validateInputOnChange: ["team"],
        validateDebounce: 100,
        validate: {
          team: {
            [formRootRule]: (team: unknown) => {
              judged.push(team);
              return "refused";
            },
          },
        },
      }),
    );

    form.setFieldValue("team", { jobs: [2] });
    form.insertListItem("team.jobs", 3);
    vi.advanceTimersByTime(100);
    flush();

    expect(judged).toStrictEqual([{ jobs: [2, 3] }]);
    expect({ ...form.errors }).toStrictEqual({ team: "refused" });
    vi.useRealTimers();
  });

  test("a list with no rule of its own is not validated by a command", () => {
    const form = mount(() =>
      createForm({
        initialValues: { jobs: [] as { title: string }[] },
        validateInputOnChange: true,
        validate: { jobs: { title: () => "row" } },
      }),
    );

    form.insertListItem("jobs", { title: "" });
    flush();

    expect({ ...form.errors }).toStrictEqual({});
  });

  test("a command drops a validation in flight of the list and of what holds it", async () => {
    const gates: (() => void)[] = [];
    const late = () => new Promise<string>((resolve) => gates.push(() => resolve("late")));
    const form = mount(() =>
      createForm({
        initialValues: { team: { jobs: [1] } },
        validate: { team: { [formRootRule]: late, jobs: late } },
      }),
    );

    const list = form.validateField("team.jobs");
    const team = form.validateField("team");
    form.insertListItem("team.jobs", 2);
    for (const open of gates) open();
    flush();

    await expect(list).resolves.toMatchObject({ superseded: true });
    await expect(team).resolves.toMatchObject({ superseded: true });
    expect({ ...form.errors }).toStrictEqual({});
  });
});

test(
  "validate() resolves with the errors at the paths it judged, and a form result keeps the error of a row inserted after it started",
  { tags: ["rule:form-list-result-follows-row"] },
  async () => {
    const { form, runs, started, settle } = rowsForm(1);

    let validating: unknown;
    started(() => (validating = form.validate()));
    form.insertListItem("items", { id: 9 }, 0);
    started(() => form.validateField("items.0.id"));
    await settle(runs.length - 1);
    await settle(0);

    await expect(validating).resolves.toMatchObject({ errors: { "items.0.id": "bad:0" } });
    expect({ ...form.errors }).toStrictEqual({ "items.0.id": "bad:9", "items.1.id": "bad:0" });
  },
);

test(
  "an error set on a row inserted after validate() started moves with the row when another is inserted before it",
  { tags: ["rule:form-list-result-follows-row"] },
  async () => {
    const gates: ((error: string | null) => void)[] = [];
    const form = mount(() =>
      createForm({
        initialValues: { l: [{ id: 1 }] },
        validate: {
          l: { id: () => new Promise<string | null>((resolve) => gates.push(resolve)) },
        },
      }),
    );

    void form.validate();
    form.insertListItem("l", { id: 2 }, 0);
    form.setFieldError("l.0.id", "mine");
    form.insertListItem("l", { id: 3 }, 0);
    for (const open of gates) open(null);
    await settleMicrotasks();
    flush();

    expect({ ...form.errors }).toStrictEqual({ "l.1.id": "mine" });
  },
);

test(
  "a rule that changes its own list while it starts leaves nothing validating",
  { tags: ["rule:form-list-result-follows-row"] },
  async () => {
    let inserted = false;
    const form = mount(() =>
      createForm({
        initialValues: { items: [{ id: "a" }, { id: "b" }] },
        validate: {
          items: {
            id: (id: unknown): Promise<string> => {
              if (!inserted) {
                inserted = true;
                form.insertListItem("items", { id: "z" }, 0);
              }
              return Promise.resolve(`bad:${String(id)}`);
            },
          },
        },
      }),
    );

    void form.validateField("items.1.id");
    await settleMicrotasks();
    flush();

    expect({ ...form.errors }).toStrictEqual({ "items.2.id": "bad:b" });
    expect(form.isValidating()).toBe(false);
    expect(form.validating).toBe(false);
  },
);

test(
  "a rule that removes its own row while it starts resolves superseded and leaves nothing validating",
  { tags: ["rule:form-list-result-follows-row"] },
  async () => {
    const form = mount(() =>
      createForm({
        initialValues: { items: [{ id: "a" }] },
        validate: {
          items: {
            id: (): Promise<string> => {
              form.removeListItem("items", 0);
              return Promise.resolve("bad");
            },
          },
        },
      }),
    );

    const validating = form.validateField("items.0.id");

    await expect(validating).resolves.toMatchObject({ superseded: true });
    flush();
    expect({ ...form.errors }).toStrictEqual({});
    expect(form.validating).toBe(false);
  },
);

test(
  "a rule that rewrites its own field and then changes the list puts no error on a row it did not judge",
  { tags: ["rule:form-list-result-follows-row"] },
  async () => {
    const form = mount(() =>
      createForm({
        initialValues: { items: [{ id: " a " }, { id: "b" }] },
        validateInputOnChange: true,
        validate: {
          items: {
            id: async (id: unknown) => {
              const text = String(id);
              if (text !== text.trim()) {
                form.setFieldValue("items.0.id", text.trim());
                form.insertListItem("items", { id: "new" }, 0);
                return "untrimmed";
              }
              return null;
            },
          },
        },
      }),
    );

    void form.validateField("items.0.id");
    await settleMicrotasks();
    flush();

    expect({ ...form.errors }).toStrictEqual({});
    expect(form.validating).toBe(false);
  },
);

test(
  "a validation that throws while it starts leaves nothing validating after a list change",
  { tags: ["rule:form-list-result-follows-row"] },
  async () => {
    const gates: (() => void)[] = [];
    const form = mount(() =>
      createForm({
        initialValues: { items: [{ id: "a" }] },
        validate: () => {
          if (gates.length > 0) throw new Error("broken");
          return new Promise<{ "items.0.id": string }>((resolve) =>
            gates.push(() => resolve({ "items.0.id": "bad" })),
          );
        },
        resolveValidationError: (error) => {
          throw error;
        },
      }),
    );

    void form.validateField("items.0.id");
    expect(() => form.validateField("items.0.id")).toThrow("broken");
    form.insertListItem("items", { id: "new" }, 0);
    for (const open of gates) open();
    await settleMicrotasks();
    flush();

    expect(form.validating).toBe(false);
    expect(form.isValidating("items.1.id")).toBe(false);
  },
);

test(
  "isValidating follows a row that moves while its validation runs",
  { tags: ["rule:form-list-result-follows-row"] },
  async () => {
    const { form, started, settle } = rowsForm(2);

    started(() => form.validateField("items.0.id"));
    form.reorderListItem("items", { from: 0, to: 1 });
    flush();

    expect(form.isValidating("items.1.id")).toBe(true);
    expect(form.isValidating("items.0.id")).toBe(false);

    form.insertListItem("items", { id: 9 }, 0);
    flush();

    expect(form.isValidating("items.2.id")).toBe(true);
    expect(form.isValidating("items.1.id")).toBe(false);

    await settle(0);

    expect(form.isValidating()).toBe(false);
    expect({ ...form.errors }).toStrictEqual({ "items.2.id": "bad:0" });
  },
);

test(
  "a debounced validation waits for the row that moved, not for its old place",
  { tags: ["rule:form-list-result-follows-row"] },
  () => {
    vi.useFakeTimers();
    const judged: unknown[] = [];
    const form = mount(() =>
      createForm({
        initialValues: { items: [{ name: "a" }, { name: "b" }] },
        validateInputOnChange: true,
        validateDebounce: 100,
        validate: {
          items: {
            name: (name: unknown) => {
              judged.push(name);
              return `bad:${String(name)}`;
            },
          },
        },
      }),
    );

    form.setFieldValue("items.1.name", "typed");
    form.removeListItem("items", 0);
    vi.advanceTimersByTime(100);
    flush();

    expect(judged).toStrictEqual(["typed"]);
    expect({ ...form.errors }).toStrictEqual({ "items.0.name": "bad:typed" });
    vi.useRealTimers();
  },
);

test(
  "a debounced validation of a removed row is cancelled and leaves the next row its own time, and so is one of a replaced row",
  { tags: ["rule:form-list-result-follows-row"] },
  () => {
    vi.useFakeTimers();
    const judged: unknown[] = [];
    const form = mount(() =>
      createForm({
        initialValues: { items: [{ name: "a" }, { name: "b" }] },
        validateInputOnChange: true,
        validateDebounce: 100,
        validate: {
          items: {
            name: (name: unknown) => {
              judged.push(name);
              return null;
            },
          },
        },
      }),
    );

    form.setFieldValue("items.0.name", "first");
    vi.advanceTimersByTime(50);
    form.setFieldValue("items.1.name", "second");
    form.removeListItem("items", 0);
    vi.advanceTimersByTime(50);

    expect(judged).toStrictEqual([]);

    vi.advanceTimersByTime(50);

    expect(judged).toStrictEqual(["second"]);

    form.setFieldValue("items.0.name", "edited");
    form.replaceListItem("items", 0, { name: "replaced" });
    vi.advanceTimersByTime(100);

    expect(judged).toStrictEqual(["second"]);

    form.setFieldValue("items.0.name", "moved");
    form.insertListItem("items", { name: "new" }, 0);
    form.reorderListItem("items", { from: 1, to: 0 });
    vi.advanceTimersByTime(100);

    expect(judged).toStrictEqual(["second", "moved"]);
    vi.useRealTimers();
  },
);

test(
  "a valid submit still calls handleSubmit when the list changes while its validation runs",
  { tags: ["rule:form-list-result-follows-row"] },
  async () => {
    const submitted: unknown[] = [];
    const gates: (() => void)[] = [];
    const form = mount(() =>
      createForm({
        initialValues: { items: [{ id: 0 }, { id: 1 }] },
        validate: {
          items: { id: () => new Promise<null>((resolve) => gates.push(() => resolve(null))) },
        },
      }),
    );
    const submit = form.onSubmit((values) => submitted.push(values));

    submit();
    form.removeListItem("items", 0);
    for (const open of gates.splice(0)) open();
    await settleMicrotasks();
    flush();

    expect(submitted).toStrictEqual([{ items: [{ id: 0 }, { id: 1 }] }]);
    expect(form.submitting).toBe(false);
  },
);

test(
  "a submit goes on when the list changes while its validation runs",
  { tags: ["rule:form-list-result-follows-row"] },
  async () => {
    const submitted: unknown[] = [];
    const failed: unknown[] = [];
    const gates: ((error: string | null) => void)[] = [];
    const form = mount(() =>
      createForm({
        initialValues: { items: [{ id: 0 }, { id: 1 }] },
        validate: {
          items: { id: () => new Promise<string | null>((resolve) => gates.push(resolve)) },
        },
      }),
    );
    const submit = form.onSubmit(
      (values) => submitted.push(values),
      (errors) => failed.push(errors),
    );

    submit();
    form.reorderListItem("items", { from: 0, to: 1 });
    for (const [index, open] of gates.splice(0).entries()) open(index === 0 ? "bad" : null);
    await settleMicrotasks();
    flush();

    expect(submitted).toStrictEqual([]);
    expect(failed).toStrictEqual([{ "items.0.id": "bad" }]);
    expect({ ...form.errors }).toStrictEqual({ "items.1.id": "bad" });
    expect(form.submitting).toBe(false);
  },
);
