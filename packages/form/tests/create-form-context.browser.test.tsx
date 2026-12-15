import { flush } from "solid-js";
import { render, type JSX } from "@solidjs/web";
import { afterEach, describe, expect, expectTypeOf, test } from "vite-plus/test";
import {
  createFormContext,
  type FormFieldValidationResult,
  type FormValidationResult,
} from "#/src/index.ts";
import { mount } from "#/tests/support/harness.ts";

type Values = { name: string };

const hosts: (() => void)[] = [];

afterEach(() => {
  for (const dispose of hosts.splice(0)) dispose();
});

function renderInto(view: () => JSX.Element): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  hosts.push(() => {
    dispose();
    host.remove();
  });
  return host;
}

describe("createFormContext", () => {
  test("a child reads the form its provider was given, and binds an input to it", () => {
    const [FormProvider, useFormContext, createUserForm] = createFormContext<Values>();
    function NameInput() {
      const form = useFormContext();
      return <input aria-label="name" {...form.getInputProps("name")} />;
    }
    function Shown() {
      const form = useFormContext();
      return <output>{form.values.name}</output>;
    }
    const host = renderInto(() => {
      const form = createUserForm({ initialValues: { name: "Ada" } });
      return (
        <FormProvider form={form}>
          <NameInput />
          <Shown />
        </FormProvider>
      );
    });
    const input = host.querySelector("input");
    expect(input?.value).toBe("Ada");
    if (input === null) return;
    input.value = "Grace";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    flush();
    expect(host.querySelector("output")?.textContent).toBe("Grace");
  });

  test("useFormContext throws outside a provider", () => {
    const [, useFormContext] = createFormContext<Values>();
    function Reader() {
      useFormContext();
      return <p />;
    }
    expect(() => renderInto(() => <Reader />)).toThrow(
      "useFormContext was called outside of FormProvider context",
    );
  });

  test("two contexts keep their forms apart", () => {
    const [FirstProvider, useFirst, createFirst] = createFormContext<Values>();
    const [SecondProvider, useSecond, createSecond] = createFormContext<Values>();
    function Both() {
      return (
        <output>
          {useFirst().values.name}-{useSecond().values.name}
        </output>
      );
    }
    const host = renderInto(() => (
      <FirstProvider form={createFirst({ initialValues: { name: "first" } })}>
        <SecondProvider form={createSecond({ initialValues: { name: "second" } })}>
          <Both />
        </SecondProvider>
      </FirstProvider>
    ));
    expect(host.querySelector("output")?.textContent).toBe("first-second");
  });

  test("the form it creates infers asynchronous rules", async () => {
    const [FormProvider, , createUserForm] = createFormContext<Values>();
    const form = mount(() =>
      createUserForm({
        initialValues: { name: "" },
        validate: { name: async (value) => (value === "" ? "required" : null) },
      }),
    );
    expectTypeOf(form.validate).returns.toEqualTypeOf<
      FormValidationResult | Promise<FormValidationResult>
    >();
    expectTypeOf(form.validateField).returns.toEqualTypeOf<
      FormFieldValidationResult | Promise<FormFieldValidationResult>
    >();
    const host = renderInto(() => <FormProvider form={form}>content</FormProvider>);
    expect((await form.validate()).hasErrors).toBe(true);
    expect(host.textContent).toBe("content");
  });

  test("the form it creates keeps synchronous types for synchronous rules and for none", () => {
    const [FormProvider, useFormContext, createUserForm] = createFormContext<Values>();
    const withRules = mount(() =>
      createUserForm({
        initialValues: { name: "" },
        validate: { name: (value) => (value === "" ? "required" : null) },
      }),
    );
    const withoutRules = mount(() => createUserForm({ initialValues: { name: "" } }));
    expectTypeOf(withRules.validate).returns.toEqualTypeOf<FormValidationResult>();
    expectTypeOf(withoutRules.validate).returns.toEqualTypeOf<FormValidationResult>();
    expectTypeOf<
      ReturnType<ReturnType<typeof useFormContext>["validate"]>
    >().toEqualTypeOf<FormValidationResult>();
    expect([withRules.validate().hasErrors, withoutRules.validate().hasErrors]).toStrictEqual([
      true,
      false,
    ]);
    renderInto(() => (
      <FormProvider form={withRules}>
        <FormProvider form={withoutRules}>content</FormProvider>
      </FormProvider>
    ));
  });

  test("the form it creates infers transformed values and asynchronous validation of the values as a whole", () => {
    const [FormProvider, , createUserForm] = createFormContext<Values, { upper: string }>();
    renderInto(() => {
      const form = createUserForm({
        initialValues: { name: "" },
        transformValues: (values) => ({ upper: values.name.toUpperCase() }),
        validate: async (values) => (values.name === "" ? { name: "required" } : {}),
      });
      expectTypeOf(form.validate).returns.toEqualTypeOf<
        FormValidationResult | Promise<FormValidationResult>
      >();
      expect(form.getTransformedValues({ name: "a" })).toStrictEqual({ upper: "A" });
      return <FormProvider form={form}>content</FormProvider>;
    });
  });
});
