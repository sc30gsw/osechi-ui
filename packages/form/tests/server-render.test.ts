import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import {
  createField,
  createForm,
  createFormField,
  createFormActions,
  createFormContext,
  type FormActions,
} from "#/src/index.ts";

const everyAction = {
  setFieldValue: true,
  setValues: true,
  setInitialValues: true,
  setErrors: true,
  setFieldError: true,
  clearFieldError: true,
  clearErrors: true,
  reset: true,
  validate: true,
  validateField: true,
  reorderListItem: true,
  removeListItem: true,
  insertListItem: true,
  setDirty: true,
  setTouched: true,
  resetDirty: true,
  resetTouched: true,
} satisfies Record<keyof FormActions<object>, true>;

const browserResources = [
  "window",
  "document",
  "navigator",
  "location",
  "history",
  "screen",
  "localStorage",
  "sessionStorage",
  "matchMedia",
  "getComputedStyle",
  "HTMLElement",
  "Element",
  "Event",
  "addEventListener",
  "removeEventListener",
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "queueMicrotask",
  "dispatchEvent",
  "CustomEvent",
  "CSS",
  "MutationObserver",
  "ResizeObserver",
  "IntersectionObserver",
] as const;

function browserResourcesReadDuring(run: () => void): string[] {
  const touched: string[] = [];
  const saved = browserResources.map((name) => ({
    name,
    descriptor: Object.getOwnPropertyDescriptor(globalThis, name),
  }));
  for (const name of browserResources) {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      get() {
        touched.push(name);
        throw new ReferenceError(`${name} is not available on the server`);
      },
    });
  }
  try {
    run();
    return touched;
  } catch (error) {
    if (touched.length === 0) throw error;
    return touched;
  } finally {
    for (const { name, descriptor } of saved) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
}

test(
  "createForm renders on the server with its initial values and reads no browser resource",
  { tags: ["rule:form-create-form-server-render"] },
  () => {
    const rendered = { html: "", values: undefined as unknown, props: undefined as unknown };

    const touched = browserResourcesReadDuring(() => {
      rendered.html = renderToString(() =>
        createComponent(() => {
          const form = createForm({
            name: "profile",
            initialValues: { name: "Ada", agreed: true, tags: ["a"] },
            validate: { name: (value) => (value === "" ? "Required" : null) },
          });
          rendered.values = form.values;
          const name = form.getInputProps("name");
          const agreed = form.getInputProps("agreed", { type: "checkbox" });
          rendered.props = {
            value: name.value,
            checked: agreed.checked,
            error: name.error,
            path: name["data-path"],
            valid: form.isValid(),
            touched: form.isTouched("name"),
            dirty: form.isDirty(),
            transformed: form.getTransformedValues(),
          };
          return `${String(name.value)}:${String(agreed.checked)}`;
        }, {}),
      );
    });

    expect(touched).toEqual([]);
    expect(rendered.html).toBe("Ada:true");
    expect({ ...(rendered.values as object) }).toStrictEqual({
      name: "Ada",
      agreed: true,
      tags: ["a"],
    });
    expect(rendered.props).toStrictEqual({
      value: "Ada",
      checked: true,
      error: undefined,
      path: "profile-name",
      valid: true,
      touched: false,
      dirty: false,
      transformed: { name: "Ada", agreed: true, tags: ["a"] },
    });
  },
);

test(
  "createForm with on-change, on-blur and debounced validation and a submit handler renders on the server, starts no timer and reads no browser resource",
  { tags: ["rule:form-create-form-server-render"] },
  () => {
    const rendered = { html: "", status: undefined as unknown };

    const touched = browserResourcesReadDuring(() => {
      rendered.html = renderToString(() =>
        createComponent(() => {
          const form = createForm({
            initialValues: { name: "Ada" },
            validate: { name: async (value: string) => (value === "" ? "Required" : null) },
            validateInputOnChange: true,
            validateInputOnBlur: ["name"],
            validateDebounce: 200,
            onSubmitPreventDefault: "validation-failed",
          });
          const name = form.getInputProps("name");
          const submit = form.onSubmit(() => undefined);
          rendered.status = {
            validating: form.validating,
            submitting: form.submitting,
            isValidating: form.isValidating("name"),
            blur: typeof name.onBlur,
            submit: typeof submit,
            reset: typeof form.onReset,
          };
          return String(name.value);
        }, {}),
      );
    });

    expect(touched).toEqual([]);
    expect(rendered.html).toBe("Ada");
    expect(rendered.status).toStrictEqual({
      validating: false,
      submitting: false,
      isValidating: false,
      blur: "function",
      submit: "function",
      reset: "function",
    });
  },
);

test(
  "createField, createFormField, createFormContext and createFormActions render on the server, start no timer and read no browser resource",
  { tags: ["rule:form-create-form-server-render"] },
  () => {
    const rendered = {
      html: "",
      field: undefined as unknown,
      named: undefined as unknown,
      actions: [] as string[],
    };

    const touched = browserResourcesReadDuring(() => {
      const [FormProvider, useFormContext, createNamedForm] = createFormContext<{ name: string }>();
      const Reader = () => {
        const form = useFormContext();
        rendered.named = {
          value: form.getInputProps("name").value,
          path: form.getInputProps("name")["data-path"],
          node: form.getInputNode("name"),
        };
        return String(form.values.name);
      };
      rendered.html = renderToString(() =>
        createComponent(() => {
          const field = createField({
            initialValue: "Ada",
            initialError: "Taken",
            validate: async (value: string) => (value === "" ? "Required" : null),
            validateOnChange: true,
            validateOnBlur: true,
          });
          const props = field.getInputProps();
          rendered.field = {
            value: props.value,
            error: field.error,
            validating: field.isValidating,
            touched: field.isTouched(),
            dirty: field.isDirty(),
            blur: typeof props.onBlur,
            bound: createFormField(() => props.onChange).value(),
          };
          const form = createNamedForm({ name: "profile", initialValues: { name: "Grace" } });
          rendered.actions = Object.entries(createFormActions<{ name: string }>("profile")).map(
            ([action, member]) => `${action}: ${typeof member}`,
          );
          return [
            String(props.value),
            createComponent(FormProvider, {
              form,
              get children() {
                return createComponent(Reader, {});
              },
            }),
          ];
        }, {}),
      );
    });

    expect(touched).toEqual([]);
    expect(rendered.html.replaceAll(/<!--.*?-->/g, "")).toBe("AdaGrace");
    expect(rendered.field).toStrictEqual({
      value: "Ada",
      error: "Taken",
      validating: false,
      touched: false,
      dirty: false,
      blur: "function",
      bound: "Ada",
    });
    expect(rendered.named).toStrictEqual({ value: "Grace", path: "profile-name", node: null });
    expect(rendered.actions.toSorted()).toStrictEqual(
      Object.keys(everyAction)
        .map((action) => `${action}: function`)
        .toSorted(),
    );
  },
);
