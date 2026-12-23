import { expect, test } from "vite-plus/test";
import { render } from "#/tests/fixture-markup.ts";
import { fixtures } from "#/tests/fixtures.ts";
import { rootElementOf } from "#/tests/markup.ts";

const withNativeButtonRoot = Object.entries(fixtures).flatMap(([name, fixture]) =>
  fixture.polymorphic && rootElementOf(render(name)).tag === "button" ? [name] : [],
);

test.each(withNativeButtonRoot)(
  "%s gives renderRoot the type=button its own root has, with component set to a link none, and leaves a type written after the spread",
  (name) => {
    const returned = (given: object) => <button {...given} />;
    const submitting = (given: object) => <button {...given} type="submit" />;
    const typeOf = (props: Record<string, unknown>): unknown =>
      Object.fromEntries(rootElementOf(render(name, props)).attributes)["type"];

    expect(typeOf({ renderRoot: returned })).toBe("button");
    expect(typeOf({ renderRoot: returned, component: "a" })).toBeUndefined();
    expect(typeOf({ renderRoot: submitting })).toBe("submit");
  },
);
