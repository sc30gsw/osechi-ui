import { flush } from "solid-js";
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { createField, type CreateFieldReturn } from "#/src/index.ts";
import { mount, unmount } from "#/tests/support/harness.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

type Settings = { validateOnChange: boolean; validateOnBlur: boolean; clearErrorOnChange: boolean };

type Real = {
  field: CreateFieldReturn<string>;
  calls: ((error: string | null) => void)[];
  heard: string[];
};

type Model = {
  settings: Settings;
  value: string;
  initial: string;
  error: string | undefined;
  touched: boolean;
  key: number;
  runs: boolean[];
  current: number | undefined;
  heard: string[];
};

const text = fc.constantFrom("", "a", "b");

const always = () => true;

function started(model: Model): void {
  model.current = model.runs.length;
  model.runs.push(false);
}

function observe(model: Model, { field, heard }: Real): void {
  expect(field.getValue(), "the value").toBe(model.value);
  expect(field.isTouched(), "the field is touched").toBe(model.touched);
  expect(field.isDirty(), "the field is dirty").toBe(model.value !== model.initial);
  expect(heard, "what onValueChange heard").toStrictEqual(model.heard);
}

function command(
  label: string,
  check: (model: Model) => boolean,
  run: (model: Model, real: Real) => Promise<void> | void,
): fc.AsyncCommand<Model, Real> {
  return {
    check,
    run: async (model, real) => {
      await run(model, real);
      observe(model, real);
    },
    toString: () => label,
  };
}

async function settleMicrotasks(): Promise<void> {
  for (const _round of Array.from({ length: 8 })) await Promise.resolve();
}

function changed(model: Model, value: string): void {
  if (value === model.value) return;
  model.value = value;
  model.heard.push(value);
  if (model.settings.clearErrorOnChange) model.error = undefined;
  if (model.settings.validateOnChange) started(model);
}

const commands = [
  text.map((value) =>
    command(`setValue ${value}`, always, (model, { field }) => {
      field.setValue(value);
      changed(model, value);
    }),
  ),
  text.map((value) =>
    command(`onChange ${value}`, always, (model, { field }) => {
      field.getInputProps().onChange(value);
      changed(model, value);
    }),
  ),
  fc.constant(
    command("focus", always, (model, { field }) => {
      field.getInputProps().onFocus?.();
      model.touched = true;
    }),
  ),
  fc.constant(
    command("blur", always, (model, { field }) => {
      field.getInputProps().onBlur?.();
      if (model.settings.validateOnBlur) started(model);
    }),
  ),
  fc.constant(
    command("validate", always, (model, { field }) => {
      void field.validate();
      started(model);
    }),
  ),
  fc.tuple(fc.nat(9), fc.constantFrom("wrong", "")).map(([index, error]) =>
    command(
      `result ${index} ${error}`,
      (model) => index < model.runs.length,
      async (model, { calls }) => {
        calls[index]?.(error === "" ? null : error);
        await settleMicrotasks();
        if (model.runs[index] === true) return;
        model.runs[index] = true;
        if (model.current !== index) return;
        model.current = undefined;
        model.error = error === "" ? undefined : error;
      },
    ),
  ),
  fc.constantFrom("wrong", "").map((error) =>
    command(`setError ${error}`, always, (model, { field }) => {
      field.setError(error === "" ? null : error);
      model.error = error === "" ? undefined : error;
    }),
  ),
  fc.constant(
    command("resetTouched", always, (model, { field }) => {
      field.resetTouched();
      model.touched = false;
    }),
  ),
  fc.constant(
    command("reset", always, (model, { field }) => {
      field.reset();
      if (model.value !== model.initial) model.heard.push(model.initial);
      model.value = model.initial;
      model.error = undefined;
      model.touched = false;
      model.key += 1;
      model.current = undefined;
    }),
  ),
  fc.constant(
    command("flush", always, (model, { field }) => {
      flush();
      expect(field.error, "field.error after the flush").toBe(model.error ?? null);
      expect(field.isValidating, "field.isValidating after the flush").toBe(
        model.current !== undefined,
      );
      expect(field.key, "field.key after the flush").toBe(model.key);
      expect(field.getInputProps().value, "the input's value after the flush").toBe(model.value);
    }),
  ),
];

test(
  "for every generated sequence of edits, focus, blurs, validations, results in any order, errors set, resets and flushes, createField agrees with a model",
  { tags: ["rule:form-create-field-model"] },
  async (context) => {
    await assertProperty(
      context,
      fc.property(
        text,
        fc.record({
          validateOnChange: fc.boolean(),
          validateOnBlur: fc.boolean(),
          clearErrorOnChange: fc.boolean(),
        }),
        fc.commands(commands, { maxCommands: 40, size: "medium" }),
        async (initial, settings, sequence) => {
          const real = mount((): Real => {
            const calls: Real["calls"] = [];
            const heard: string[] = [];
            const field = createField<string>({
              initialValue: initial,
              ...settings,
              onValueChange: (value) => heard.push(value),
              validate: () =>
                new Promise<string | null>((resolve) => {
                  calls.push(resolve);
                }),
            });
            return { field, calls, heard };
          });
          const model: Model = {
            settings,
            value: initial,
            initial,
            error: undefined,
            touched: false,
            key: real.field.key,
            runs: [],
            current: undefined,
            heard: [],
          };
          observe(model, real);
          await fc.asyncModelRun(() => ({ model, real }), sequence);
          unmount();
        },
      ),
    );
  },
);
