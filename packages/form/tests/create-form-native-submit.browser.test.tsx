import { type JSX, render } from "@solidjs/web";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { disposeOnUnmount, mountForm } from "#/tests/support/harness.ts";
import { at, deferred, nextTask, submitEvent } from "#/tests/support/submits.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

function nativeSubmits() {
  const prototype: HTMLFormElement = Object.getPrototypeOf(document.createElement("form"));
  return vi.spyOn(prototype, "submit").mockImplementation(() => undefined);
}

type Submission = {
  prevented: boolean;
  submitter: HTMLElement | null;
  action: string;
  data: Record<string, string>;
};

function submissions(): Submission[] {
  const seen: Submission[] = [];
  const listener = (event: Event) => {
    const prevented = event.defaultPrevented;
    event.preventDefault();
    const target = event.target;
    if (!(target instanceof HTMLFormElement) || !(event instanceof SubmitEvent)) return;
    const submitter = event.submitter;
    const data = new FormData(target, submitter);
    seen.push({
      prevented,
      submitter,
      action: submitter instanceof HTMLButtonElement ? submitter.formAction : target.action,
      data: Object.fromEntries(
        Array.from(data, ([key, value]) => [key, typeof value === "string" ? value : value.name]),
      ),
    });
  };
  window.addEventListener("submit", listener);
  disposeOnUnmount(() => {
    window.removeEventListener("submit", listener);
  });
  return seen;
}

function renderView(view: () => JSX.Element): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  disposeOnUnmount(() => {
    dispose();
    host.remove();
  });
  return host;
}

function buttonIn(host: HTMLElement): HTMLButtonElement {
  const button = host.querySelector("button");
  if (button === null) throw new Error("the button did not render");
  return button;
}

describe("the event's default", () => {
  test("is prevented always by default, only on failure with validation-failed, and never with never", () => {
    const valid = (prevents: "always" | "never" | "validation-failed", value: string) => {
      const form = mountForm({
        initialValues: { a: value },
        validate: { a: (input: string) => (input === "" ? "required" : null) },
        onSubmitPreventDefault: prevents,
      });
      const event = submitEvent();
      form.onSubmit(() => undefined)(event);
      return event.defaultPrevented;
    };

    expect([valid("always", "x"), valid("always", "")]).toStrictEqual([true, true]);
    expect([valid("validation-failed", "x"), valid("validation-failed", "")]).toStrictEqual([
      false,
      true,
    ]);
    expect([valid("never", "x"), valid("never", "")]).toStrictEqual([false, false]);
  });

  test("is prevented at once with asynchronous rules, and the form is submitted natively when they pass", async () => {
    const pending = deferred();
    const blocked = nativeSubmits();
    const submits = submissions();
    const form = mountForm({
      initialValues: { a: "" },
      validate: { a: () => pending.promise },
      onSubmitPreventDefault: "validation-failed",
    });
    const handleSubmit = vi.fn();
    const host = renderView(() => (
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <input {...form.getInputProps("a")} />
        <button type="submit">Send</button>
      </form>
    ));

    buttonIn(host).click();

    expect(submits.map((submit) => submit.prevented)).toStrictEqual([true]);
    pending.resolve(null);
    await vi.waitFor(() => {
      expect(submits.map((submit) => submit.prevented)).toStrictEqual([true, false]);
    });
    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(blocked).not.toHaveBeenCalled();
  });

  test.each(["never", "validation-failed"] as const)(
    "with %s, a click on a button that does not submit runs handleSubmit and submits nothing once asynchronous rules pass",
    async (prevents) => {
      const blocked = nativeSubmits();
      const submits = submissions();
      const form = mountForm({
        initialValues: { a: "" },
        validate: { a: async () => null },
        onSubmitPreventDefault: prevents,
      });
      const handleSubmit = vi.fn();
      const host = renderView(() => (
        <form>
          <input {...form.getInputProps("a")} />
          <button type="button" onClick={form.onSubmit(handleSubmit)}>
            Save
          </button>
        </form>
      ));

      buttonIn(host).click();

      await vi.waitFor(() => {
        expect(handleSubmit).toHaveBeenCalledTimes(1);
      });
      await Promise.resolve();
      expect(submits).toStrictEqual([]);
      expect(blocked).not.toHaveBeenCalled();
    },
  );

  test("a submit whose default an earlier listener prevented is not submitted natively once asynchronous rules pass", async () => {
    const blocked = nativeSubmits();
    const submits = submissions();
    const form = mountForm({
      initialValues: { a: "" },
      validate: { a: async () => null },
      onSubmitPreventDefault: "never",
    });
    const handleSubmit = vi.fn();
    const host = renderView(() => (
      <form
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <input {...form.getInputProps("a")} />
        <button type="submit">Send</button>
      </form>
    ));
    host.querySelector("form")?.addEventListener("submit", form.onSubmit(handleSubmit));

    buttonIn(host).click();

    await vi.waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });
    await Promise.resolve();
    expect(submits.map((submit) => submit.prevented)).toStrictEqual([true]);
    expect(blocked).not.toHaveBeenCalled();
  });

  test.each(["never", "validation-failed"] as const)(
    "with %s, the resumed submit carries the pressed button and its formaction, from the form's submit or the button's click",
    async (prevents) => {
      const blocked = nativeSubmits();
      const submits = submissions();
      const form = mountForm({
        initialValues: { a: "" },
        validate: { a: async () => null },
        onSubmitPreventDefault: prevents,
      });
      const handleSubmit = vi.fn();
      const host = renderView(() => (
        <>
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <input {...form.getInputProps("a")} />
            <button type="submit">Send</button>
            <button type="submit" formaction="/elsewhere" name="intent" value="save">
              Save
            </button>
          </form>
          <form>
            <button type="submit" formaction="/clicked" onClick={form.onSubmit(handleSubmit)}>
              Click
            </button>
          </form>
        </>
      ));
      const [, save, click] = Array.from(host.querySelectorAll("button"));
      if (save === undefined || click === undefined) throw new Error("the buttons did not render");

      save.click();
      await vi.waitFor(() => {
        expect(submits.filter((submit) => !submit.prevented)).toHaveLength(1);
      });
      click.click();
      await vi.waitFor(() => {
        expect(submits.filter((submit) => !submit.prevented)).toHaveLength(2);
      });

      const resumed = submits.filter((submit) => !submit.prevented);
      expect(resumed.map((submit) => submit.submitter)).toStrictEqual([save, click]);
      expect(resumed.map((submit) => new URL(submit.action).pathname)).toStrictEqual([
        "/elsewhere",
        "/clicked",
      ]);
      expect(at(resumed, 0).data).toStrictEqual({ intent: "save" });
      expect(handleSubmit).toHaveBeenCalledTimes(2);
      expect(blocked).not.toHaveBeenCalled();
    },
  );

  test.each(["never", "validation-failed"] as const)(
    "with %s, a user's press of a submit button is resumed once when asynchronous rules settle at once",
    async (prevents) => {
      const blocked = nativeSubmits();
      const submits = submissions();
      const form = mountForm({
        initialValues: { a: "" },
        validate: { a: async () => null },
        onSubmitPreventDefault: prevents,
      });
      const handleSubmit = vi.fn();
      const host = renderView(() => (
        <>
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <input {...form.getInputProps("a")} />
            <button type="submit">Send</button>
          </form>
          <form>
            <button type="submit" onClick={form.onSubmit(handleSubmit)}>
              Click
            </button>
          </form>
        </>
      ));
      const [send, click] = Array.from(host.querySelectorAll("button"));
      if (send === undefined || click === undefined) throw new Error("the buttons did not render");

      await userEvent.click(send);
      await vi.waitFor(() => {
        expect(submits.map((submit) => submit.submitter)).toStrictEqual([send, send]);
      });
      await userEvent.click(click);
      await vi.waitFor(() => {
        expect(submits.map((submit) => submit.submitter)).toStrictEqual([send, send, click]);
      });
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(submits.map((submit) => submit.prevented)).toStrictEqual([true, false, false]);
      expect(handleSubmit).toHaveBeenCalledTimes(2);
      expect(blocked).not.toHaveBeenCalled();
    },
  );

  test("a reset before the resume drops it", async () => {
    const blocked = nativeSubmits();
    const submits = submissions();
    const form = mountForm({
      initialValues: { a: "" },
      validate: { a: async () => null },
      onSubmitPreventDefault: "never",
    });
    const handleSubmit = vi.fn(() => {
      queueMicrotask(() => {
        form.reset();
      });
    });
    const host = renderView(() => (
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <input {...form.getInputProps("a")} />
        <button type="submit">Send</button>
      </form>
    ));

    await userEvent.click(buttonIn(host));
    await vi.waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(submits.map((submit) => submit.prevented)).toStrictEqual([true]);
    expect(blocked).not.toHaveBeenCalled();
  });

  test("a required input the browser finds empty blocks the resumed submit", async () => {
    const blocked = nativeSubmits();
    const submits = submissions();
    const invalid = vi.fn();
    const form = mountForm({
      initialValues: { a: "" },
      validate: { a: async () => null },
      onSubmitPreventDefault: "never",
    });
    const handleSubmit = vi.fn();
    const host = renderView(() => (
      <form>
        <input name="native" required onInvalid={invalid} />
        <input {...form.getInputProps("a")} />
        <button type="submit" onClick={form.onSubmit(handleSubmit)}>
          Send
        </button>
      </form>
    ));

    buttonIn(host).click();

    await vi.waitFor(() => {
      expect(invalid).toHaveBeenCalledTimes(1);
    });
    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(submits).toStrictEqual([]);
    expect(blocked).not.toHaveBeenCalled();
  });

  test("the resumed submit runs no second validation of this form", async () => {
    const blocked = nativeSubmits();
    const submits = submissions();
    const rule = vi.fn(async () => null);
    const form = mountForm({
      initialValues: { a: "" },
      validate: { a: rule },
      onSubmitPreventDefault: "never",
    });
    const handleSubmit = vi.fn();
    const host = renderView(() => (
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <input {...form.getInputProps("a")} />
        <button type="submit">Send</button>
      </form>
    ));

    buttonIn(host).click();

    await vi.waitFor(() => {
      expect(submits.map((submit) => submit.prevented)).toStrictEqual([true, false]);
    });
    await Promise.resolve();
    expect(rule).toHaveBeenCalledTimes(1);
    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(blocked).not.toHaveBeenCalled();
  });

  test.each(["submit", "requestSubmit", "form"])(
    "a form with a control named %s is still submitted natively once asynchronous rules pass",
    async (name) => {
      const blocked = nativeSubmits();
      const submits = submissions();
      const form = mountForm({
        initialValues: { a: "" },
        validate: { a: async () => null },
        onSubmitPreventDefault: "never",
      });
      const handleSubmit = vi.fn();
      const host = renderView(() => (
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <input {...form.getInputProps("a")} />
          <button type="submit" name={name}>
            Send
          </button>
        </form>
      ));

      buttonIn(host).click();

      await vi.waitFor(() => {
        expect(submits.map((submit) => submit.prevented)).toStrictEqual([true, false]);
      });
      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(blocked).not.toHaveBeenCalled();
    },
  );

  test("an edit while asynchronous rules run keeps the form from being submitted natively with values nobody validated", async () => {
    const blocked = nativeSubmits();
    const submits = submissions();
    const pending = deferred();
    const outcomes = [pending.promise];
    const form = mountForm({
      initialValues: { a: "first" },
      validate: { a: () => outcomes.shift() ?? Promise.resolve(null) },
      onSubmitPreventDefault: "never",
    });
    const handleSubmit = vi.fn();
    const host = renderView(() => (
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <input name="a" {...form.getInputProps("a")} />
        <button type="submit">Send</button>
      </form>
    ));
    const input = host.querySelector("input");
    if (input === null) throw new Error("the input did not render");

    buttonIn(host).click();
    input.value = "edited";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    pending.resolve(null);

    await vi.waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });
    await Promise.resolve();
    expect(handleSubmit).toHaveBeenCalledWith({ a: "first" }, expect.anything());
    expect(submits.filter((submit) => !submit.prevented)).toStrictEqual([]);
    buttonIn(host).click();
    await vi.waitFor(() => {
      expect(
        submits.filter((submit) => !submit.prevented).map((submit) => submit.data),
      ).toStrictEqual([{ a: "edited" }]);
    });
    expect(blocked).not.toHaveBeenCalled();
  });

  test("a file swapped while asynchronous rules run keeps the form from being submitted natively", async () => {
    const blocked = nativeSubmits();
    const submits = submissions();
    const pending = deferred();
    const form = mountForm({
      initialValues: { photo: new File(["a"], "a.png") },
      validate: { photo: () => pending.promise },
      onSubmitPreventDefault: "never",
    });
    const handleSubmit = vi.fn();
    const host = renderView(() => (
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <button type="submit">Send</button>
      </form>
    ));

    buttonIn(host).click();
    form.setFieldValue("photo", new File(["b"], "b.png"));
    pending.resolve(null);
    await vi.waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });

    expect(submits.filter((submit) => !submit.prevented)).toStrictEqual([]);
    expect(blocked).not.toHaveBeenCalled();
  });

  test("a browser without requestSubmit gets submit() once asynchronous rules pass", async () => {
    const blocked = nativeSubmits();
    const prototype: HTMLFormElement = Object.getPrototypeOf(document.createElement("form"));
    const requestSubmit = Object.getOwnPropertyDescriptor(prototype, "requestSubmit");
    if (requestSubmit === undefined) throw new Error("this browser has no requestSubmit");
    Reflect.deleteProperty(prototype, "requestSubmit");
    disposeOnUnmount(() => {
      Object.defineProperty(prototype, "requestSubmit", requestSubmit);
    });
    const form = mountForm({
      initialValues: { a: "" },
      validate: { a: async () => null },
      onSubmitPreventDefault: "never",
    });
    const handleSubmit = vi.fn();
    const host = renderView(() => (
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <input {...form.getInputProps("a")} />
        <button type="submit">Send</button>
      </form>
    ));

    buttonIn(host).click();

    await vi.waitFor(() => {
      expect(blocked).toHaveBeenCalledTimes(1);
    });
    expect(handleSubmit).toHaveBeenCalledTimes(1);
  });
});

describe("the resumed submit", () => {
  const asynchronousForm = (prevents: "always" | "never" = "never") =>
    mountForm({
      initialValues: { a: "" },
      validate: { a: async () => null },
      onSubmitPreventDefault: prevents,
    });

  test("never comes with the default always", async () => {
    const submits = submissions();
    const form = asynchronousForm("always");
    const handleSubmit = vi.fn();
    const host = renderView(() => (
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <button type="submit">Send</button>
      </form>
    ));

    buttonIn(host).click();
    await vi.waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });
    await nextTask();

    expect(submits.map((submit) => submit.prevented)).toStrictEqual([true]);
  });

  test("is dropped by a newer submit that is still validating", async () => {
    const submits = submissions();
    const answers = [Promise.resolve(null), deferred().promise];
    const form = mountForm({
      initialValues: { a: "" },
      validate: { a: () => answers.shift() ?? null },
      onSubmitPreventDefault: "never",
    });
    const handleSubmit = vi.fn(() => {
      queueMicrotask(() => {
        buttonIn(host).click();
      });
    });
    const host = renderView(() => (
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <button type="submit">Send</button>
      </form>
    ));

    buttonIn(host).click();
    await vi.waitFor(() => {
      expect(submits).toHaveLength(2);
    });
    await nextTask();

    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(submits.map((submit) => submit.prevented)).toStrictEqual([true, true]);
  });

  test("comes once, from the newer one, when the handler of a submit presses another button", async () => {
    const submits = submissions();
    const form = asynchronousForm();
    const host = renderView(() => (
      <form>
        <button type="submit" onClick={form.onSubmit(() => other()?.click())}>
          Send
        </button>
        <button type="submit" onClick={form.onSubmit(() => undefined)}>
          Other
        </button>
      </form>
    ));
    const other = () => host.querySelectorAll("button")[1];

    buttonIn(host).click();
    await vi.waitFor(() => {
      expect(submits.length).toBeGreaterThan(0);
    });
    await nextTask();

    expect(submits.map((submit) => submit.submitter)).toStrictEqual([other()]);
  });

  test("that the browser's constraints block leaves the next submit to onSubmit", async () => {
    const submits = submissions();
    const invalid = vi.fn();
    const form = asynchronousForm();
    const handleSubmit = vi.fn(() => {
      native().required = true;
    });
    const host = renderView(() => (
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <input name="native" onInvalid={invalid} />
        <button type="submit">Send</button>
      </form>
    ));
    const native = () => {
      const input = host.querySelector("input");
      if (input === null) throw new Error("the input did not render");
      return input;
    };

    buttonIn(host).click();
    await vi.waitFor(() => {
      expect(invalid).toHaveBeenCalledTimes(1);
    });
    native().value = "filled";
    buttonIn(host).click();
    await vi.waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(2);
    });

    expect(submits.slice(0, 2).map((submit) => submit.prevented)).toStrictEqual([true, true]);
  });

  test.each([
    ["no button was pressed", (form: HTMLFormElement) => form.requestSubmit()],
    [
      "the pressed button left the form",
      (form: HTMLFormElement) => {
        const button = buttonIn(form);
        button.click();
        button.remove();
      },
    ],
    [
      "the pressed button became one that does not submit",
      (form: HTMLFormElement) => {
        const button = buttonIn(form);
        button.click();
        button.type = "button";
      },
    ],
  ] as const)("carries no button when %s", async (_name, press) => {
    const submits = submissions();
    const form = asynchronousForm();
    const host = renderView(() => (
      <form onSubmit={form.onSubmit(() => undefined)}>
        <button type="submit">Send</button>
      </form>
    ));
    const element = host.querySelector("form");
    if (element === null) throw new Error("the form did not render");

    press(element);
    await vi.waitFor(() => {
      expect(submits.map((submit) => submit.prevented)).toStrictEqual([true, false]);
    });

    expect(submits.at(1)?.submitter).toBeNull();
  });

  test("carries the button when the click lands on an element inside it", async () => {
    const submits = submissions();
    const form = asynchronousForm();
    const host = renderView(() => (
      <form>
        <button type="submit" onClick={form.onSubmit(() => undefined)}>
          <span>Send</span>
        </button>
      </form>
    ));

    host.querySelector("span")?.click();
    await vi.waitFor(() => {
      expect(submits).toHaveLength(1);
    });

    expect(submits[0]?.submitter).toBe(buttonIn(host));
  });

  test("does not come from an onSubmit on an element around the form, which still runs its handler", async () => {
    const submits = submissions();
    const form = asynchronousForm();
    const handleSubmit = vi.fn();
    const host = renderView(() => (
      <div>
        <form>
          <button type="submit">Send</button>
        </form>
      </div>
    ));
    host.querySelector("div")?.addEventListener("submit", form.onSubmit(handleSubmit));

    buttonIn(host).click();
    await vi.waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });
    await nextTask();

    expect(submits.map((submit) => submit.prevented)).toStrictEqual([true]);
  });

  test("does not come from a key on the button, nor from a button of no form", async () => {
    const submits = submissions();
    const blocked = nativeSubmits();
    const form = asynchronousForm();
    const handleSubmit = vi.fn();
    const host = renderView(() => (
      <>
        <form>
          <button type="submit" onKeyDown={form.onSubmit(handleSubmit)}>
            Send
          </button>
        </form>
        <button type="submit" onClick={form.onSubmit(handleSubmit)}>
          Alone
        </button>
      </>
    ));
    const [inside, alone] = Array.from(host.querySelectorAll("button"));

    inside?.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }));
    await vi.waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(1);
    });
    await nextTask();
    alone?.click();
    await vi.waitFor(() => {
      expect(handleSubmit).toHaveBeenCalledTimes(2);
    });
    await nextTask();

    expect(submits).toStrictEqual([]);
    expect(blocked).not.toHaveBeenCalled();
  });
});
