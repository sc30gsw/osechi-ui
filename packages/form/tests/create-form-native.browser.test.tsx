import { flush, omit } from "solid-js";
import { For, render, type JSX } from "@solidjs/web";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createField, createForm, type InputProps, isEmail, isNotEmpty } from "#/src/index.ts";
import { mount, mountForm } from "#/tests/support/harness.ts";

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

function elementOf<Kind extends Element>(host: ParentNode, selector: string): Kind {
  const element = host.querySelector<Kind>(selector);
  if (element === null) throw new Error(`${selector} was not rendered`);
  return element;
}

function typeInto(control: HTMLInputElement | HTMLTextAreaElement, text: string): void {
  control.value = text;
  control.dispatchEvent(new Event("input", { bubbles: true }));
}

function choose(select: HTMLSelectElement, values: readonly string[]): void {
  for (const option of Array.from(select.options)) option.selected = values.includes(option.value);
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

type Profile = {
  name: string;
  bio: string;
  size: string;
  tags: string[];
  agreed: boolean;
  color: string;
};

const profile: Profile = { name: "Ada", bio: "", size: "s", tags: [], agreed: false, color: "red" };

function profileForm() {
  return mount(() =>
    createForm<Profile>({
      initialValues: profile,
      validate: { name: isNotEmpty("Required") },
    }),
  );
}

function ProfileControls(props: { form: ReturnType<typeof profileForm> }) {
  return (
    <>
      <input aria-label="name" {...props.form.getInputProps("name")} />
      <textarea aria-label="bio" {...props.form.getInputProps("bio")} />
      <select aria-label="size" {...props.form.getInputProps("size")}>
        <option value="s">S</option>
        <option value="m">M</option>
      </select>
      <select aria-label="tags" multiple {...props.form.getInputProps("tags")}>
        <option value="x">X</option>
        <option value="y">Y</option>
        <option value="z">Z</option>
      </select>
      <input
        type="checkbox"
        aria-label="agreed"
        {...props.form.getInputProps("agreed", { type: "checkbox" })}
      />
      <For each={["red", "blue"]}>
        {(color) => (
          <input
            type="radio"
            name="color"
            aria-label={color}
            {...props.form.getInputProps("color", { type: "radio", value: color })}
          />
        )}
      </For>
    </>
  );
}

describe("createForm bound to native controls", () => {
  test("a text input, a textarea, two selects, a checkbox and a radio group write the form and show it", () => {
    const form = profileForm();
    const host = renderInto(() => <ProfileControls form={form} />);

    typeInto(elementOf(host, "[aria-label=name]"), "Grace");
    typeInto(elementOf(host, "[aria-label=bio]"), "Admiral");
    choose(elementOf(host, "[aria-label=size]"), ["m"]);
    choose(elementOf(host, "[aria-label=tags]"), ["x", "z"]);
    elementOf<HTMLInputElement>(host, "[aria-label=agreed]").click();
    elementOf<HTMLInputElement>(host, "[aria-label=blue]").click();
    flush();

    expect(form.getValues()).toStrictEqual({
      name: "Grace",
      bio: "Admiral",
      size: "m",
      tags: ["x", "z"],
      agreed: true,
      color: "blue",
    });
    expect(
      [
        elementOf<HTMLInputElement>(host, "[aria-label=agreed]").checked,
        elementOf<HTMLInputElement>(host, "[aria-label=red]").checked,
        elementOf<HTMLInputElement>(host, "[aria-label=blue]").checked,
      ],
      "the checkbox and the radios",
    ).toStrictEqual([true, false, true]);
  });

  test("a write through the form reaches every control after the next flush", () => {
    const form = profileForm();
    const host = renderInto(() => <ProfileControls form={form} />);

    form.setValues({ name: "Linus", bio: "Kernel", size: "m", agreed: true, color: "blue" });
    flush();

    expect([
      elementOf<HTMLInputElement>(host, "[aria-label=name]").value,
      elementOf<HTMLTextAreaElement>(host, "[aria-label=bio]").value,
      elementOf<HTMLSelectElement>(host, "[aria-label=size]").value,
      elementOf<HTMLInputElement>(host, "[aria-label=agreed]").checked,
      elementOf<HTMLInputElement>(host, "[aria-label=blue]").checked,
    ]).toStrictEqual(["Linus", "Kernel", "m", true, true]);
  });

  test("getInputNode gives the control bound to a path, the first in document order for a group, and null for a path bound to none", () => {
    const form = profileForm();
    const host = renderInto(() => <ProfileControls form={form} />);

    expect(form.getInputNode("name")).toBe(elementOf(host, "[aria-label=name]"));
    expect(form.getInputNode("bio")).toBe(elementOf(host, "[aria-label=bio]"));
    expect(form.getInputNode("color")).toBe(elementOf(host, "[aria-label=red]"));
    expect(form.getInputNode("missing")).toBeNull();
  });

  test("getInputNode drops a control once it leaves the document", () => {
    const form = profileForm();
    const host = renderInto(() => <ProfileControls form={form} />);
    elementOf(host, "[aria-label=name]").remove();
    expect(form.getInputNode("name")).toBeNull();
  });

  test("getInputNode finds the control that takes the place of one the browser has collected", () => {
    const collected = new WeakSet<WeakKey>();
    class Collectable<Target extends WeakKey> extends WeakRef<Target> {
      override deref() {
        const target = super.deref();
        return target === undefined || collected.has(target) ? undefined : target;
      }
    }
    vi.stubGlobal("WeakRef", Collectable);
    onTestFinished(() => void vi.unstubAllGlobals());
    const form = mountForm({ initialValues: { name: "" } });
    const [gone, next] = [document.createElement("input"), document.createElement("input")];
    onTestFinished(() => next.remove());
    document.body.append(next);
    form.getInputProps("name").ref(gone);
    collected.add(gone);
    form.getInputProps("name").ref(next);
    expect(form.getInputNode("name")).toBe(next);
  });

  test("getInputNode finds a control again once it is back in the document", () => {
    const form = profileForm();
    const host = renderInto(() => <ProfileControls form={form} />);
    const name = elementOf(host, "[aria-label=name]");
    name.remove();
    expect(form.getInputNode("name")).toBeNull();
    host.prepend(name);
    expect(form.getInputNode("name")).toBe(name);
  });

  test("getInputNode gives the first in the document, also when it was bound last", () => {
    const form = profileForm();
    const host = renderInto(() => <input id="bound-first" {...form.getInputProps("name")} />);
    const other = renderInto(() => <input id="bound-last" {...form.getInputProps("name")} />);
    host.before(other);

    expect(form.getInputNode("name")).toBe(elementOf(other, "input"));
  });

  test("getInputNode tells apart two forms with no name and the same path", () => {
    const first = profileForm();
    const second = profileForm();
    const host = renderInto(() => (
      <>
        <input id="first" {...first.getInputProps("name")} />
        <input id="second" {...second.getInputProps("name")} />
      </>
    ));
    expect([first.getInputNode("name"), second.getInputNode("name")]).toStrictEqual([
      elementOf(host, "#first"),
      elementOf(host, "#second"),
    ]);
  });

  test("getInputNode finds a path that would break a selector", () => {
    const form = mount(() => createForm({ initialValues: { 'a"b\\c': "" } }));
    const host = renderInto(() => <input {...form.getInputProps('a"b\\c')} />);
    expect(form.getInputNode('a"b\\c')).toBe(elementOf(host, "input"));
  });
});

describe("createForm on a real form element", () => {
  function SubmitForm(props: {
    form: ReturnType<typeof profileForm>;
    submitted: (values: Profile) => void;
    failed: () => void;
  }) {
    return (
      <form
        onSubmit={props.form.onSubmit(props.submitted, props.failed)}
        onReset={props.form.onReset}
      >
        <ProfileControls form={props.form} />
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
      </form>
    );
  }

  test("a click on the submit button submits the values once and prevents the page's navigation", () => {
    const form = profileForm();
    const submitted = vi.fn();
    const failed = vi.fn();
    const host = renderInto(() => <SubmitForm form={form} submitted={submitted} failed={failed} />);
    const prevented = vi.fn((event: Event) => event.defaultPrevented);
    host.addEventListener("submit", prevented);

    typeInto(elementOf(host, "[aria-label=name]"), "Grace");
    elementOf<HTMLButtonElement>(host, "button[type=submit]").click();

    expect(submitted).toHaveBeenCalledTimes(1);
    expect(submitted.mock.calls[0]?.[0]).toMatchObject({ name: "Grace" });
    expect(failed).not.toHaveBeenCalled();
    expect(prevented.mock.results[0]?.value).toBe(true);
  });

  test("requestSubmit runs the same handler, and a failed submit focuses the invalid control", () => {
    const form = profileForm();
    const submitted = vi.fn();
    const failed = vi.fn();
    const host = renderInto(() => <SubmitForm form={form} submitted={submitted} failed={failed} />);

    typeInto(elementOf(host, "[aria-label=name]"), "");
    elementOf<HTMLFormElement>(host, "form").requestSubmit();
    flush();

    expect(submitted).not.toHaveBeenCalled();
    expect(failed).toHaveBeenCalledTimes(1);
    expect({ ...form.errors }).toStrictEqual({ name: "Required" });
    expect(document.activeElement).toBe(elementOf(host, "[aria-label=name]"));
  });

  test("the reset button and the form's reset() restore the initial values in the form and in every control", () => {
    const form = profileForm();
    const host = renderInto(() => (
      <SubmitForm form={form} submitted={() => undefined} failed={() => undefined} />
    ));

    typeInto(elementOf(host, "[aria-label=name]"), "Grace");
    elementOf<HTMLInputElement>(host, "[aria-label=agreed]").click();
    elementOf<HTMLInputElement>(host, "[aria-label=blue]").click();
    flush();
    elementOf<HTMLButtonElement>(host, "button[type=reset]").click();
    flush();

    expect(form.getValues()).toStrictEqual(profile);
    expect([
      elementOf<HTMLInputElement>(host, "[aria-label=name]").value,
      elementOf<HTMLInputElement>(host, "[aria-label=agreed]").checked,
      elementOf<HTMLInputElement>(host, "[aria-label=red]").checked,
    ]).toStrictEqual(["Ada", false, true]);

    typeInto(elementOf(host, "[aria-label=name]"), "Linus");
    flush();
    elementOf<HTMLFormElement>(host, "form").reset();
    flush();
    expect(form.getValues().name).toBe("Ada");
    expect(elementOf<HTMLInputElement>(host, "[aria-label=name]").value).toBe("Ada");
  });
});

describe("createField bound to native controls", () => {
  test("a text input, a textarea and a select write the field and show it", () => {
    const text = mount(() => createField({ initialValue: "" }));
    const area = mount(() => createField({ initialValue: "" }));
    const size = mount(() => createField({ initialValue: "s" }));
    const host = renderInto(() => (
      <>
        <input aria-label="text" {...text.getInputProps()} />
        <textarea aria-label="area" {...area.getInputProps()} />
        <select aria-label="size" {...size.getInputProps()}>
          <option value="s">S</option>
          <option value="m">M</option>
        </select>
      </>
    ));

    typeInto(elementOf(host, "[aria-label=text]"), "typed");
    typeInto(elementOf(host, "[aria-label=area]"), "lines");
    choose(elementOf(host, "[aria-label=size]"), ["m"]);
    expect([text.getValue(), area.getValue(), size.getValue()]).toStrictEqual([
      "typed",
      "lines",
      "m",
    ]);

    text.setValue("set");
    flush();
    expect(elementOf<HTMLInputElement>(host, "[aria-label=text]").value).toBe("set");
  });

  test("a select with multiple bound to a list field writes and shows the chosen options", () => {
    const tags = mount(() => createField<string[]>({ initialValue: ["x"] }));
    const host = renderInto(() => (
      <select aria-label="tags" multiple {...tags.getInputProps()}>
        <option value="x">X</option>
        <option value="y">Y</option>
      </select>
    ));
    const select = elementOf<HTMLSelectElement>(host, "select");

    choose(select, ["y"]);
    flush();

    expect(tags.getValue()).toStrictEqual(["y"]);
    expect(Array.from(select.selectedOptions, (option) => option.value)).toStrictEqual(["y"]);
  });

  test("a choice in a select with multiple writes a field and a form once", async () => {
    const fieldChanges = vi.fn<(value: string[]) => void>();
    const formChanges = vi.fn<(values: { tags: string[] }) => void>();
    const tags = mount(() =>
      createField<string[]>({ initialValue: ["x"], onValueChange: fieldChanges }),
    );
    const form = mount(() =>
      createForm({ initialValues: { tags: ["x"] }, onValuesChange: formChanges }),
    );
    const host = renderInto(() => (
      <>
        <select aria-label="field" multiple {...tags.getInputProps()}>
          <option value="x">X</option>
          <option value="y">Y</option>
        </select>
        <select aria-label="form" multiple {...form.getInputProps("tags")}>
          <option value="x">X</option>
          <option value="y">Y</option>
        </select>
      </>
    ));

    await userEvent.selectOptions(elementOf(host, "[aria-label=field]"), ["y"]);
    await userEvent.selectOptions(elementOf(host, "[aria-label=form]"), ["y"]);
    flush();

    expect({
      field: fieldChanges.mock.calls,
      form: formChanges.mock.calls.map(([values]) => values),
    }).toStrictEqual({ field: [[["y"]]], form: [{ tags: ["y"] }] });
    expect([tags.getValue(), form.getValues().tags]).toStrictEqual([["y"], ["y"]]);
  });

  test("a checkbox and a radio group with numeric values write the field and stay checked", () => {
    const agreed = mount(() => createField({ initialValue: false, type: "checkbox" }));
    const size = mount(() => createField({ initialValue: 1, type: "radio" }));
    const host = renderInto(() => (
      <>
        <input type="checkbox" aria-label="agreed" {...agreed.getInputProps()} />
        <For each={[1, 2]}>
          {(value) => (
            <input
              type="radio"
              name="size"
              aria-label={`size ${value}`}
              {...size.getInputProps({ value })}
            />
          )}
        </For>
      </>
    ));

    elementOf<HTMLInputElement>(host, "[aria-label=agreed]").click();
    elementOf<HTMLInputElement>(host, "[aria-label='size 2']").click();
    flush();

    expect([agreed.getValue(), size.getValue()]).toStrictEqual([true, 2]);
    expect([
      elementOf<HTMLInputElement>(host, "[aria-label=agreed]").checked,
      elementOf<HTMLInputElement>(host, "[aria-label='size 1']").checked,
      elementOf<HTMLInputElement>(host, "[aria-label='size 2']").checked,
    ]).toStrictEqual([true, false, true]);
  });

  test("focus touches the field and blur validates it when validateOnBlur is true", () => {
    const field = mount(() =>
      createField({ initialValue: "", validateOnBlur: true, validate: isNotEmpty("Required") }),
    );
    const host = renderInto(() => (
      <>
        <input aria-label="text" {...field.getInputProps()} />
        <output>{field.error}</output>
      </>
    ));
    const input = elementOf<HTMLInputElement>(host, "input");

    input.focus();
    input.blur();
    flush();

    expect(field.isTouched()).toBe(true);
    expect(elementOf(host, "output").textContent).toBe("Required");
  });
});

describe("isValid", () => {
  test("a button disabled while the form or a field is invalid enables once the input is fixed", () => {
    const form = mountForm({
      initialValues: { email: "" },
      validate: { email: isEmail("Invalid email") },
    });
    const host = renderInto(() => (
      <>
        <input {...form.getInputProps("email")} aria-label="email" />
        <button id="form" type="button" disabled={!form.isValid()}>
          Send
        </button>
        <button id="field" type="button" disabled={!form.isValid("email")}>
          Check
        </button>
      </>
    ));
    const input = elementOf<HTMLInputElement>(host, "input");
    const buttons = () =>
      [
        elementOf<HTMLButtonElement>(host, "#form"),
        elementOf<HTMLButtonElement>(host, "#field"),
      ].map((button) => button.disabled);
    expect(buttons()).toStrictEqual([true, true]);

    typeInto(input, "user@example.com");
    flush();
    expect(buttons()).toStrictEqual([false, false]);

    typeInto(input, "user");
    flush();
    expect(buttons()).toStrictEqual([true, true]);
  });
});

describe("a radio group bound with getInputProps", () => {
  test("stores the clicked radio's own number and keeps it checked", () => {
    const form = mountForm({ initialValues: { size: 1 } });
    const host = renderInto(() => (
      <>
        {[1, 2, 3].map((size) => (
          <input
            {...form.getInputProps("size", { type: "radio", value: size })}
            type="radio"
            name="size"
            aria-label={String(size)}
          />
        ))}
      </>
    ));
    const radios = Array.from(host.querySelectorAll("input"));
    const checked = () => radios.map((radio) => radio.checked);
    expect(checked()).toStrictEqual([true, false, false]);

    radios[1]?.click();
    flush();

    expect(form.getValues()).toStrictEqual({ size: 2 });
    expect(checked()).toStrictEqual([false, true, false]);
  });

  test("keeps the raw value a custom radio gives", () => {
    const form = mountForm({ initialValues: { size: 1 } });

    form.getInputProps("size", { type: "radio", value: 2 }).onChange("2");

    expect(form.getValues()).toStrictEqual({ size: "2" });
  });
});

describe("the inputs of a group whose root takes getInputProps", () => {
  const code = (value: string) => (value.length < 2 ? "too short" : null);

  function focusFrom(host: ParentNode, selector: string): void {
    elementOf<HTMLElement>(host, selector).focus();
    flush();
  }

  test("focus in one of them touches the field, and each time one loses it the field is validated once", () => {
    const rule = vi.fn(code);
    const form = mountForm({
      initialValues: { code: "" },
      validate: { code: rule },
      validateInputOnBlur: true,
    });
    const host = renderInto(() => (
      <>
        <div role="group" {...form.getInputProps("code")}>
          <input id="first" />
          <input id="second" />
        </div>
        <button id="after" type="button">
          After
        </button>
      </>
    ));

    expect(form.isTouched("code")).toBe(false);
    focusFrom(host, "#first");
    expect([form.isTouched("code"), rule.mock.calls.length]).toStrictEqual([true, 0]);
    focusFrom(host, "#second");
    expect(rule).toHaveBeenCalledTimes(1);
    focusFrom(host, "#after");
    expect(rule).toHaveBeenCalledTimes(2);
    expect(form.errors).toStrictEqual({ code: "too short" });
  });

  test("createField hears them too", () => {
    const field = mount(() =>
      createField({ initialValue: "", validate: code, validateOnBlur: true }),
    );
    const host = renderInto(() => (
      <>
        <div role="group" {...field.getInputProps()}>
          <input id="first" />
        </div>
        <button id="after" type="button">
          After
        </button>
      </>
    ));

    focusFrom(host, "#first");
    expect(field.isTouched()).toBe(true);
    focusFrom(host, "#after");
    expect(field.error).toBe("too short");
  });

  test("withFocus: false leaves them alone", () => {
    const form = mountForm({ initialValues: { code: "" } });
    const host = renderInto(() => (
      <div role="group" {...form.getInputProps("code", { withFocus: false })}>
        <input id="first" />
      </div>
    ));

    focusFrom(host, "#first");
    expect(form.isTouched("code")).toBe(false);
  });
});

describe("one input that loses the focus", () => {
  function checksOnBlur(
    view: (props: InputProps<string, "input">) => JSX.Element,
    whileFocused?: () => void,
  ) {
    const rule = vi.fn(() => null);
    const form = mountForm({
      initialValues: { name: "" },
      validate: { name: rule },
      validateInputOnBlur: true,
    });
    const input = elementOf<HTMLInputElement>(
      renderInto(() => view(form.getInputProps("name", { type: "input" }))),
      "input",
    );
    input.focus();
    whileFocused?.();
    input.blur();
    flush();
    return rule.mock.calls.length;
  }

  test("is validated once", () => {
    expect(checksOnBlur((props) => <input {...props} />)).toBe(1);
  });

  test("is validated once when a component gives onBlur to its input and the other props to its root", () => {
    function Split(props: InputProps<string, "input">) {
      return (
        <div {...omit(props, "onBlur", "onFocus")}>
          <input onBlur={props.onBlur} onFocus={props.onFocus} />
        </div>
      );
    }
    expect(checksOnBlur((props) => <Split {...props} />)).toBe(1);
  });

  test("is validated when it leaves after its component called onBlur while it kept the focus", () => {
    let close = () => {};
    function Combobox(props: InputProps<string, "input">) {
      close = () => props.onBlur?.();
      return (
        <div {...omit(props, "onBlur", "onFocus")}>
          <input />
        </div>
      );
    }
    expect(
      checksOnBlur(
        (props) => <Combobox {...props} />,
        () => close(),
      ),
    ).toBe(2);
  });

  test("is not touched by its focus when the app gives it an onFocus in place of the form's", () => {
    const form = mountForm({ initialValues: { name: "" } });
    const host = renderInto(() => (
      <input {...form.getInputProps("name")} onFocus={() => undefined} />
    ));

    elementOf<HTMLInputElement>(host, "input").focus();

    expect(form.isTouched("name")).toBe(false);
  });

  test("is not validated when the app gives it an onBlur in place of the form's", () => {
    expect(checksOnBlur((props) => <input {...props} onBlur={() => undefined} />)).toBe(0);
  });
});
