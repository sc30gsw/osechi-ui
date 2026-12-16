import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { createForm } from "#/src/index.ts";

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
            key: form.key("name"),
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
      key: "0-name",
      valid: true,
      touched: false,
      dirty: false,
      transformed: { name: "Ada", agreed: true, tags: ["a"] },
    });
  },
);
