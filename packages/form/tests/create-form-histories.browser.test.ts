import { flush } from "solid-js";
import * as fc from "fast-check";
import { expect, test, vi } from "vite-plus/test";
import { createForm } from "#/src/index.ts";
import { mount, settleMicrotasks, unmount } from "#/tests/support/harness.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

type Item = { id: number };

type Row = {
  key: number;
  id: number;
  error: string | undefined;
  touched: boolean;
  waiting: boolean;
};

type Group = readonly Row[];

type Judged = { key: number; id: number };

type Run = {
  scope: "form" | "field";
  submitted: number[][] | undefined;
  judged: readonly Judged[];
  current: boolean;
};

type Handled = { handler: "submit" | "failure"; ids: number[][] };

type Model = {
  groups: Group[];
  runs: Run[];
  handled: Handled[];
};

const debounce = 50;

const at = fc.nat(2);

const step = fc.oneof(
  fc.record({ kind: fc.constant("insert group" as const), at, size: at }),
  fc.record({ kind: fc.constant("remove group" as const), at }),
  fc.record({ kind: fc.constant("reorder groups" as const), from: at, to: at }),
  fc.record({ kind: fc.constant("insert" as const), group: at, at }),
  fc.record({ kind: fc.constant("remove" as const), group: at, at }),
  fc.record({ kind: fc.constant("reorder" as const), group: at, from: at, to: at }),
  fc.record({ kind: fc.constant("replace" as const), group: at, at }),
  fc.record({ kind: fc.constant("edit" as const), group: at, at }),
  fc.record({ kind: fc.constant("edit" as const), group: at, at }),
  fc.record({ kind: fc.constant("validateField" as const), group: at, at }),
  fc.record({ kind: fc.constant("validate" as const) }),
  fc.record({ kind: fc.constant("submit" as const) }),
  fc.record({ kind: fc.constant("debounce passes" as const) }),
  fc.record({ kind: fc.constant("settle" as const), which: fc.nat(3) }),
  fc.record({ kind: fc.constant("settle" as const), which: fc.nat(3) }),
  fc.record({ kind: fc.constant("reset" as const) }),
);

function verdict(id: number): string | null {
  return id % 3 === 0 ? null : `bad:${id}`;
}

function rowsOf(ids: readonly number[]): Row[] {
  return ids.map((id) => ({ key: id, id, error: undefined, touched: false, waiting: false }));
}

function moved<Entry>(list: readonly Entry[], from: number, to: number): Entry[] {
  const [entry] = list.slice(from, from + 1);
  return entry === undefined ? [...list] : list.toSpliced(from, 1).toSpliced(to, 0, entry);
}

function withRow(model: Model, group: number, index: number, change: Partial<Row>): void {
  const row = model.groups[group]?.[index];
  if (row === undefined) return;
  model.groups[group] = (model.groups[group] ?? []).with(index, { ...row, ...change });
}

function supersede(model: Model, scope: Run["scope"], keys: readonly number[]): void {
  model.runs = model.runs.map((run) =>
    run.scope === scope && (scope === "form" || run.judged.some(({ key }) => keys.includes(key)))
      ? { ...run, current: false }
      : run,
  );
}

function idsOf(groups: readonly Group[]): number[][] {
  return groups.map((group) => group.map(({ id }) => id));
}

function fieldRun(model: Model, group: number, index: number): void {
  const row = model.groups[group]?.[index];
  if (row === undefined) return;
  supersede(model, "field", [row.key]);
  model.runs.push({
    scope: "field",
    submitted: undefined,
    judged: [{ key: row.key, id: row.id }],
    current: true,
  });
  withRow(model, group, index, { waiting: false });
}

function formRun(model: Model, submit: boolean): void {
  supersede(model, "form", []);
  const judged = model.groups.flat().map(({ key, id }) => ({ key, id }));
  const submitted = submit ? idsOf(model.groups) : undefined;
  if (judged.length > 0) model.runs.push({ scope: "form", submitted, judged, current: true });
  else if (submitted) model.handled.push({ handler: "submit", ids: submitted });
}

function landed(model: Model, run: Run): void {
  if (!run.current) return;
  if (run.submitted) {
    const valid = run.judged.every(({ id }) => verdict(id) === null);
    model.handled.push({ handler: valid ? "submit" : "failure", ids: run.submitted });
  }
  model.groups = model.groups.map((group) =>
    group.map((row) => {
      const judged = run.judged.find(({ key }) => key === row.key);
      return judged === undefined ? row : { ...row, error: verdict(judged.id) ?? undefined };
    }),
  );
}

type Gate = { id: number; open: () => void };

function groupsForm(sizes: readonly number[], next: () => number) {
  const gates: Gate[] = [];
  const handled: Handled[] = [];
  const initial = sizes.map((size) => Array.from({ length: size }, next));
  const form = mount(() =>
    createForm({
      initialValues: { groups: initial.map((ids) => ({ items: ids.map((id): Item => ({ id })) })) },
      validateInputOnChange: true,
      validateDebounce: debounce,
      validate: {
        groups: {
          items: {
            id: (id: number) =>
              new Promise<string | null>((resolve) => {
                gates.push({
                  id,
                  open: () => {
                    resolve(verdict(id));
                  },
                });
              }),
          },
        },
      },
    }),
  );
  const ids = (values: { groups: { items: Item[] }[] }) =>
    values.groups.map(({ items }) => items.map(({ id }) => id));
  return {
    form,
    gates,
    handled,
    initial,
    ids,
    submit: form.onSubmit(
      (values) => {
        handled.push({ handler: "submit", ids: ids(values) });
      },
      (_errors, values) => {
        handled.push({ handler: "failure", ids: ids(values) });
      },
    ),
  };
}

test(
  "for every history of edits, changes to a list and to a list inside it, debounced and direct validations, submits, resets and results in any order, each field shows the verdict of the last result of its own that counts",
  { tags: ["rule:form-list-result-follows-row"] },
  async (context) => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      await assertProperty(
        context,
        fc.asyncProperty(
          fc.array(at, { minLength: 1, maxLength: 2 }),
          fc.array(step, { maxLength: 14 }),
          async (sizes, steps) => {
            const counter = { next: 0 };
            const next = () => (counter.next += 1);
            const real = groupsForm(sizes, next);
            const { form } = real;
            const model: Model = {
              groups: real.initial.map(rowsOf),
              runs: [],
              handled: [],
            };
            const opened: Gate[][] = [];
            const start = (command: () => unknown) => {
              const before = model.runs.length;
              const seen = real.gates.length;
              void command();
              return () => {
                const fresh = real.gates.slice(seen);
                for (const run of model.runs.slice(before)) {
                  opened.push(
                    run.judged.map(({ id }) => {
                      const gate = fresh.find((each) => each.id === id);
                      expect(gate, `a rule ran for ${id}`).toBeDefined();
                      fresh.splice(fresh.indexOf(gate as Gate), 1);
                      return gate as Gate;
                    }),
                  );
                }
                expect(fresh, "no other rule ran").toStrictEqual([]);
              };
            };

            for (const taken of steps) {
              const { groups } = model;
              switch (taken.kind) {
                case "insert group": {
                  if (taken.at > groups.length) break;
                  const ids = Array.from({ length: taken.size }, next);
                  form.insertListItem("groups", { items: ids.map((id) => ({ id })) }, taken.at);
                  model.groups = groups.toSpliced(taken.at, 0, rowsOf(ids));
                  break;
                }
                case "remove group":
                  form.removeListItem("groups", taken.at);
                  supersede(
                    model,
                    "field",
                    (groups[taken.at] ?? []).map(({ key }) => key),
                  );
                  model.groups = groups.toSpliced(taken.at, 1);
                  break;
                case "reorder groups":
                  if (taken.from >= groups.length || taken.to >= groups.length) break;
                  form.reorderListItem("groups", { from: taken.from, to: taken.to });
                  model.groups = moved(groups, taken.from, taken.to);
                  break;
                case "insert": {
                  const group = groups[taken.group];
                  if (group === undefined || taken.at > group.length) break;
                  const id = next();
                  form.insertListItem(`groups.${taken.group}.items`, { id }, taken.at);
                  groups[taken.group] = group.toSpliced(taken.at, 0, ...rowsOf([id]));
                  break;
                }
                case "remove": {
                  const row = groups[taken.group]?.[taken.at];
                  if (row === undefined) break;
                  form.removeListItem(`groups.${taken.group}.items`, taken.at);
                  supersede(model, "field", [row.key]);
                  groups[taken.group] = (groups[taken.group] ?? []).toSpliced(taken.at, 1);
                  break;
                }
                case "reorder": {
                  const group = groups[taken.group] ?? [];
                  if (taken.from >= group.length || taken.to >= group.length) break;
                  form.reorderListItem(`groups.${taken.group}.items`, {
                    from: taken.from,
                    to: taken.to,
                  });
                  groups[taken.group] = moved(group, taken.from, taken.to);
                  break;
                }
                case "replace": {
                  if (groups[taken.group]?.[taken.at] === undefined) break;
                  const id = next();
                  form.replaceListItem(`groups.${taken.group}.items`, taken.at, { id });
                  withRow(model, taken.group, taken.at, { id });
                  break;
                }
                case "edit": {
                  if (groups[taken.group]?.[taken.at] === undefined) break;
                  const id = next();
                  form.setFieldValue(`groups.${taken.group}.items.${taken.at}.id`, id);
                  withRow(model, taken.group, taken.at, { id, touched: true, waiting: true });
                  break;
                }
                case "validateField": {
                  if (groups[taken.group]?.[taken.at] === undefined) break;
                  const ran = start(() =>
                    form.validateField(`groups.${taken.group}.items.${taken.at}.id`),
                  );
                  fieldRun(model, taken.group, taken.at);
                  ran();
                  break;
                }
                case "validate": {
                  const ran = start(() => form.validate());
                  formRun(model, false);
                  ran();
                  break;
                }
                case "submit": {
                  const ran = start(() => real.submit());
                  formRun(model, true);
                  ran();
                  break;
                }
                case "debounce passes": {
                  const ran = start(() => vi.advanceTimersByTime(debounce));
                  for (const [group, rows] of groups.entries())
                    for (const [index, row] of rows.entries())
                      if (row.waiting) fieldRun(model, group, index);
                  ran();
                  break;
                }
                case "settle": {
                  const which = taken.which % Math.max(model.runs.length, 1);
                  const run = model.runs[which];
                  if (run === undefined) break;
                  for (const gate of opened.splice(which, 1).flat()) gate.open();
                  model.runs.splice(which, 1);
                  await settleMicrotasks();
                  landed(model, run);
                  break;
                }
                case "reset":
                  form.reset();
                  model.groups = real.initial.map(rowsOf);
                  model.runs = model.runs.map((run) => ({ ...run, current: false }));
                  break;
              }
              await settleMicrotasks();
              flush();

              const fields = model.groups.flatMap((group, inGroup) =>
                group.map((row, index) => ({
                  path: `groups.${inGroup}.items.${index}.id` as const,
                  row,
                })),
              );
              expect(real.ids(form.getValues()), "the values").toStrictEqual(idsOf(model.groups));
              expect(real.ids(form.values), "form.values").toStrictEqual(idsOf(model.groups));
              expect({ ...form.errors }, "form.errors").toStrictEqual(
                Object.fromEntries(
                  fields.flatMap(({ path, row }) =>
                    row.error === undefined ? [] : [[path, row.error]],
                  ),
                ),
              );
              expect(real.handled, "what the submit handlers got").toStrictEqual(model.handled);
              for (const { path, row } of fields) {
                expect(form.isTouched(path), `${path} is touched`).toBe(row.touched);
                expect(form.isValidating(path), `${path} is validating`).toBe(
                  model.runs.some(
                    (run) => run.current && run.scope === "field" && run.judged[0]?.key === row.key,
                  ),
                );
              }
              expect(form.isValidating(), "the form is validating").toBe(
                model.runs.some((run) => run.current),
              );
            }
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
