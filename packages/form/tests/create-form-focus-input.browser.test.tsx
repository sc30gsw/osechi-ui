import { type JSX, render } from "@solidjs/web";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { createForm, type CreateFormReturn } from "#/src/index.ts";

type Values = { name: string; size: string; custom: string; list: string; none: string };
type Form = CreateFormReturn<Values>;

const hosts: (() => void)[] = [];

afterEach(() => {
  for (const dispose of hosts.splice(0)) dispose();
});

function rendered(view: (form: Form) => JSX.Element): { form: Form; focused: () => string } {
  const host = document.createElement("div");
  document.body.append(host);
  const made: { form?: Form } = {};
  const dispose = render(() => {
    const form = createForm<Values>({
      initialValues: { name: "", size: "", custom: "", list: "", none: "" },
    });
    made.form = form;
    return (
      <>
        <button type="button" id="before" />
        {view(form)}
      </>
    );
  }, host);
  hosts.push(() => {
    dispose();
    host.remove();
  });
  host.querySelector<HTMLElement>("#before")?.focus();
  if (made.form === undefined) throw new Error("the form was not rendered");
  return { form: made.form, focused: () => document.activeElement?.id ?? "" };
}

const refOf = (form: Form, path: keyof Values) => form.getInputProps(path).ref;

test("focusInput focuses the input of a path, and hands on the options", () => {
  const { form, focused } = rendered((form) => <input id="name" {...form.getInputProps("name")} />);
  const input = form.getInputNode("name");
  if (input === null) throw new Error("the input was not bound");
  const focus = vi.spyOn(input, "focus");

  form.focusInput("name", { preventScroll: true });

  expect(focused()).toBe("name");
  expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
});

test("focusInput passes a disabled radio and focuses the next one of its group, past the other inputs of the path", () => {
  const { form, focused } = rendered((form) => (
    <>
      <input
        id="small"
        name="size"
        disabled
        {...form.getInputProps("size", { type: "radio", value: "s" })}
        type="radio"
      />
      <input
        id="other"
        name="another"
        {...form.getInputProps("size", { type: "radio", value: "o" })}
        type="radio"
      />
      <input
        id="check"
        name="size"
        {...form.getInputProps("size", { type: "checkbox" })}
        type="checkbox"
      />
      <form>
        <input
          id="elsewhere"
          name="size"
          {...form.getInputProps("size", { type: "radio", value: "e" })}
          type="radio"
        />
      </form>
      <input
        id="large"
        name="size"
        {...form.getInputProps("size", { type: "radio", value: "l" })}
        type="radio"
      />
    </>
  ));

  form.focusInput("size");

  expect(focused()).toBe("large");
});

test("focusInput goes into the element of a path, to the marked control before the first one", () => {
  const { form, focused } = rendered((form) => (
    <>
      <div ref={refOf(form, "custom")}>
        <div style={{ display: "none" }}>
          <button type="button" id="unseen" data-form-focus />
        </div>
        <input id="first" />
        <button type="button" id="marked" data-form-focus />
      </div>
      <div ref={refOf(form, "list")}>
        <input type="hidden" />
        <div hidden>
          <input id="hidden" />
        </div>
        <div inert>
          <input id="inert" />
        </div>
        <div aria-hidden="true">
          <input id="aria-hidden" />
        </div>
        <div style={{ visibility: "hidden" }}>
          <input id="invisible" />
        </div>
        <fieldset disabled>
          <input id="disabled" />
        </fieldset>
        <span id="out-of-order" tabindex="-1" />
        <span id="stop" tabindex="0" />
      </div>
    </>
  ));

  form.focusInput("custom");
  expect(focused()).toBe("marked");
  form.focusInput("list");
  expect(focused()).toBe("stop");
});

test("focusInput leaves the focus where it is when nothing at the path can take it", () => {
  const { form, focused } = rendered((form) => (
    <div ref={refOf(form, "none")}>
      <button type="button" id="off" disabled />
    </div>
  ));

  form.focusInput("none");
  form.focusInput("name");

  expect(focused()).toBe("before");
});

test("focusInput focuses a custom element that hands the focus to its shadow", () => {
  const { form, focused } = rendered((form) => (
    <div
      id="custom"
      ref={(element) => {
        const shadow = element.attachShadow({ mode: "open", delegatesFocus: true });
        shadow.append(document.createElement("input"));
        refOf(form, "custom")?.(element);
      }}
    />
  ));

  form.focusInput("custom");

  expect(focused()).toBe("custom");
});

test("focusInput leaves it to a custom element which part of its shadow takes the focus", () => {
  const { form, focused } = rendered((form) => (
    <div
      id="custom"
      ref={(element) => {
        const nested = document.createElement("div");
        const init = { mode: "open", delegatesFocus: true } as const;
        nested.attachShadow(init).append(document.createElement("input"));
        element.attachShadow(init).append(nested);
        refOf(form, "custom")?.(element);
      }}
    />
  ));

  form.focusInput("custom");

  expect(focused()).toBe("custom");
});

test("focusInput focuses the input a custom element was given, when its shadow has none", () => {
  const { form, focused } = rendered((form) => (
    <div
      ref={(element) => {
        const shadow = element.attachShadow({ mode: "open", delegatesFocus: true });
        shadow.append(document.createElement("slot"));
        refOf(form, "custom")?.(element);
      }}
    >
      <input id="given" />
    </div>
  ));

  form.focusInput("custom");

  expect(focused()).toBe("given");
});

test("focusInput leaves the focus where it is when the custom element is hidden from assistive technology", () => {
  const { form, focused } = rendered((form) => (
    <div aria-hidden="true">
      <div
        id="custom"
        ref={(element) => {
          const shadow = element.attachShadow({ mode: "open", delegatesFocus: true });
          shadow.append(document.createElement("input"));
          refOf(form, "custom")?.(element);
        }}
      />
    </div>
  ));

  form.focusInput("custom");

  expect(focused()).toBe("before");
});

test("focusInput leaves the focus where it is when a disabled fieldset holds the custom element", () => {
  const tag = "osechi-test-field";
  if (customElements.get(tag) === undefined) {
    customElements.define(
      tag,
      class extends HTMLElement {
        static formAssociated = true;
      },
    );
  }
  const { form, focused } = rendered((form) => (
    <fieldset
      disabled
      ref={(fieldset) => {
        const element = document.createElement(tag);
        element.id = "custom";
        element
          .attachShadow({ mode: "open", delegatesFocus: true })
          .append(document.createElement("input"));
        fieldset.append(element);
        refOf(form, "custom")?.(element);
      }}
    />
  ));

  form.focusInput("custom");

  expect(focused()).toBe("before");
});
