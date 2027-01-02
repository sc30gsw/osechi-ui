import { renderToString } from "@solidjs/web";
import { expect, expectTypeOf, test } from "vite-plus/test";
import { PasswordInput, type PasswordInputProps } from "#/dist/index.js";

test("the server hides the password, and shows it with defaultVisible or visible", () => {
  const typeOf = (props: PasswordInputProps) =>
    /<input[^>]*\stype="?([a-z]+)/.exec(renderToString(() => <PasswordInput {...props} />))?.[1];
  expect(typeOf({}), "nothing given").toBe("password");
  expect(typeOf({ defaultVisible: true }), "defaultVisible").toBe("text");
  expect(typeOf({ visible: false, defaultVisible: true }), "visible over defaultVisible").toBe(
    "password",
  );
});

test("the type of PasswordInput takes no pointer, type, component or renderRoot, and its ref is an input", () => {
  type Taken = keyof PasswordInputProps;
  expectTypeOf<Extract<Taken, "pointer" | "component" | "renderRoot">>().toBeNever();
  expectTypeOf<PasswordInputProps["type"]>().toEqualTypeOf<undefined>();
  expectTypeOf<{ ref: (element: HTMLInputElement) => void }>().toExtend<PasswordInputProps>();
});

test("an attributes entry of the toggle is written on it, also when IconButton has a prop of that name", () => {
  const html = renderToString(() => (
    <PasswordInput attributes={{ visibilityToggle: { size: "from-the-app" } }} />
  ));
  expect(/<button[^>]*\ssize="?from-the-app/.test(html), html).toBe(true);
});
