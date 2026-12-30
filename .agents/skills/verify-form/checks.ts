import { skillChecks } from "#/scripts/skill-checks.ts";

const seed = 1406221187;

const formTests = [
  "packages/form/tests/create-field-model.browser.test.ts",
  "packages/form/tests/create-field.browser.test.ts",
  "packages/form/tests/create-form-actions.browser.test.ts",
  "packages/form/tests/create-form-async.browser.test.ts",
  "packages/form/tests/create-form-context.browser.test.tsx",
  "packages/form/tests/create-form-fields.browser.test.ts",
  "packages/form/tests/create-form-field.browser.test.tsx",
  "packages/form/tests/create-form-focus-input.browser.test.tsx",
  "packages/form/tests/create-form-get-field.browser.test.ts",
  "packages/form/tests/create-form-histories.browser.test.ts",
  "packages/form/tests/create-form-instances.browser.test.ts",
  "packages/form/tests/create-form-list-validation.browser.test.ts",
  "packages/form/tests/create-form-lists.browser.test.ts",
  "packages/form/tests/create-form-model.browser.test.ts",
  "packages/form/tests/create-form-native-submit.browser.test.tsx",
  "packages/form/tests/create-form-native.browser.test.tsx",
  "packages/form/tests/create-form-readers.browser.test.ts",
  "packages/form/tests/create-form-rows.browser.test.tsx",
  "packages/form/tests/create-form-submit.browser.test.tsx",
  "packages/form/tests/create-form-timing.browser.test.tsx",
  "packages/form/tests/create-form-types.test.ts",
  "packages/form/tests/create-form-validation.browser.test.ts",
  "packages/form/tests/create-form-watch.browser.test.tsx",
  "packages/form/tests/create-form.browser.test.ts",
  "packages/form/tests/has-length.test.ts",
  "packages/form/tests/internal-lists.test.ts",
  "packages/form/tests/internal-outcome.test.ts",
  "packages/form/tests/internal-paths.test.ts",
  "packages/form/tests/internal-runs.test.ts",
  "packages/form/tests/internal-status.test.ts",
  "packages/form/tests/internal-timing.test.ts",
  "packages/form/tests/internal-validate.test.ts",
  "packages/form/tests/internal-values.test.ts",
  "packages/form/tests/is-email.test.ts",
  "packages/form/tests/is-in-range.test.ts",
  "packages/form/tests/is-json-string.test.ts",
  "packages/form/tests/is-not-empty-html.test.ts",
  "packages/form/tests/is-not-empty.test.ts",
  "packages/form/tests/is-one-of.test.ts",
  "packages/form/tests/is-url.test.ts",
  "packages/form/tests/matches-field.test.ts",
  "packages/form/tests/matches.test.ts",
  "packages/form/tests/schema-resolver.test.ts",
  "packages/form/tests/server-render.test.ts",
  "packages/form/tests/when.test.ts",
];

const fieldModel = "packages/form/tests/create-field-model.browser.test.ts";
const fieldModelTest =
  "for every generated sequence of edits, focus, blurs, validations, results in any order, errors set, resets and flushes, createField agrees with a model";
const formModel = "packages/form/tests/create-form-model.browser.test.ts";
const formModelTest =
  "for every generated sequence of edits, blurs, debounces, validations, submits, results in any order, settled handlers and resets, the errors, validating, submitting and the handlers called agree with a model";
const native = "packages/form/tests/create-form-native.browser.test.tsx";
const actions = "packages/form/tests/create-form-actions.browser.test.ts";
const context = "packages/form/tests/create-form-context.browser.test.tsx";
const serverRender = "packages/form/tests/server-render.test.ts";
const listValidation = "packages/form/tests/create-form-list-validation.browser.test.ts";
const listValidationTest =
  "for generated list changes, validations and results in any order, each error is on the row its validation judged";

const histories = "packages/form/tests/create-form-histories.browser.test.ts";
const historiesTest =
  "for every history of edits, changes to a list and to a list inside it, debounced and direct validations, submits, resets and results in any order, each field shows the verdict of the last result of its own that counts";

const formField = "packages/form/tests/create-form-field.browser.test.tsx";
const formFieldTest =
  "for any writes and inputs, a field hears the ones that reach it and no other";

export default skillChecks({
  run: [{ tool: "check" }, { tool: "vitest", files: formTests, seed }],
  breaks: [
    {
      name: "a superseded validation writes its result",
      why: "Only the newest validation of a field, of the form or of a path may write its error, or a stale result overwrites a newer one and a submit can pass on it.",
      edits: [
        {
          file: "packages/form/src/internal-runs.ts",
          replace: 'if (!advance({ kind: "settle", path: added.path, ticket })) return superseded(result);',
          with: 'advance({ kind: "settle", path: added.path, ticket });',
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [fieldModel], seed },
          expect: { fail: [{ file: fieldModel, saying: "Counterexample", test: fieldModelTest }] },
        },
        {
          run: { tool: "vitest", files: [formModel], seed },
          expect: { fail: [{ file: formModel, saying: "Counterexample", test: formModelTest }] },
        },
      ],
    },
    {
      name: "a list change leaves a validation in flight where it started",
      why: "A validation in flight across a list change must write each error on the row it judged, and nothing for a removed row.",
      edits: [
        {
          file: "packages/form/src/create-form.ts",
          replace: "    runs.move(follow, unjudgedRow(path, operation, length), running, follow);\n",
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [listValidation], seed },
          expect: { fail: [{ file: listValidation, test: listValidationTest }] },
        },
      ],
    },
    {
      name: "a list change leaves a debounced validation where it started",
      why: "A validation that waits on its debounce must move with its row, also when the row's list is inside a row that moves.",
      edits: [
        {
          file: "packages/form/src/create-form.ts",
          replace: "    moveTimers(follow);\n",
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [histories], seed },
          expect: { fail: [{ file: histories, saying: "Counterexample", test: historiesTest }] },
        },
      ],
    },
    {
      name: "a field reset keeps the validation in flight",
      why: "A reset must supersede every validation of the field, so a result that arrives after it writes nothing.",
      edits: [
        {
          file: "packages/form/src/create-field.ts",
          replace: '      timing: timingAfter(state().timing, { kind: "reset" }).timing,\n',
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [fieldModel], seed },
          expect: { fail: [{ file: fieldModel, saying: "Counterexample", test: fieldModelTest }] },
        },
      ],
    },
    {
      name: "an input gets the store's proxy of a list",
      why: "A select with multiple bound to a list must read a plain value, or Solid reports each read outside a tracking scope.",
      edits: [
        {
          file: "packages/form/src/internal-input.ts",
          replace: "  return isCopyable(value) ? snapshot(deep(value)) : value;",
          with: "  return value;",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [native] },
          expect: {
            fail: [
              {
                file: native,
                saying: "the form raised a Solid development diagnostic",
                test: "a select with multiple bound to a list field writes and shows the chosen options",
              },
            ],
          },
        },
      ],
    },
    {
      name: "a named form listens for nothing",
      why: "Every mounted form with a name must run the actions dispatched for that name.",
      edits: [
        {
          file: "packages/form/src/create-form.ts",
          replace: "(name) => listenForActions(name, form),",
          with: "() => undefined,",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [actions] },
          expect: {
            fail: [
              {
                file: actions,
                test: "sets values, initial values and fields of the form with its name",
              },
            ],
          },
        },
      ],
    },
    {
      name: "a named form keeps listening after its owner is disposed",
      why: "A form must remove its listeners with its owner, or a page that is gone keeps handling actions.",
      edits: [
        {
          file: "packages/form/src/internal-actions.ts",
          replace:
            "  return () => {\n    for (const { type, listener } of listeners) window.removeEventListener(type, listener);\n  };",
          with: "  return () => undefined;",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [actions] },
          expect: {
            fail: [{ file: actions, test: "reaches no form once its owner is disposed" }],
          },
        },
      ],
    },
    {
      name: "a named form listens on the server",
      why: "A form must add its listeners only in an effect, which the server never runs, so a server render reads no window.",
      edits: [
        {
          file: "packages/form/src/create-form.ts",
          replace: "    checkFormName(options.name);\n",
          with: "    checkFormName(options.name);\n    listenForActions(options.name, form);\n",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [serverRender] },
          expect: {
            fail: [
              {
                file: serverRender,
                saying: "window",
                test: "createForm renders on the server with its initial values and reads no browser resource",
              },
            ],
          },
        },
      ],
    },
    {
      name: "getInputNode gives the last bound element",
      why: "getInputNode must give the first element bound to a path in document order, as the focus a consumer moves to it expects.",
      edits: [
        {
          file: "packages/form/src/internal-input.ts",
          replace: "return left.compareDocumentPosition(right) & following ? -1 : 1;",
          with: "return left.compareDocumentPosition(right) & following ? 1 : -1;",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [native] },
          expect: {
            fail: [
              {
                file: native,
                test: "getInputNode gives the control bound to a path, the first in document order for a group, and null for a path bound to none",
              },
            ],
          },
        },
      ],
    },
    {
      name: "the provider hands its children no form",
      why: "useFormContext must return the form of the nearest provider.",
      edits: [
        {
          file: "packages/form/src/create-form-context.ts",
          replace: "      value: props.form,",
          with: "      value: null,",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [context] },
          expect: {
            fail: [
              {
                file: context,
                saying: "useFormContext was called outside of FormProvider context",
                test: "a child reads the form its provider was given, and binds an input to it",
              },
            ],
          },
        },
      ],
    },
    {
      name: "a radio field's value loses its type",
      why: "The props of a radio field must carry the field's value type, so a native radio takes them.",
      edits: [
        {
          file: "packages/form/src/types.ts",
          replace: "    ? { checked: boolean; value: Value }",
          with: "    ? { checked: boolean; value: unknown }",
        },
      ],
      steps: [
        {
          run: { tool: "check" },
          expect: { fail: [{ file: native, saying: "Type 'unknown' is not assignable to type" }] },
        },
      ],
    },
    {
      name: "a write of the form tells the field it names alone",
      why: "A write of an object or of a value inside a field changes that field too, so an input bound to it must hear it.",
      edits: [
        {
          file: "packages/form/src/internal-form-field.ts",
          replace:
            "if (written === undefined || isAtOrUnder(path, written) || isAtOrUnder(written, path)) {",
          with: "if (written === undefined || written === path) {",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [formField], seed },
          expect: { fail: [{ file: formField, saying: "Counterexample", test: formFieldTest }] },
        },
      ],
    },
  ],
});
