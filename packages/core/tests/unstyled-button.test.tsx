import { type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { UnstyledButton } from "#/dist/index.js";
import { rootElementOf, valuesOf } from "#/tests/markup.ts";

function ResetButton(props: JSX.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="reset" {...props} />;
}

test("UnstyledButton does not clobber type on renderRoot or a custom component", () => {
  const viaRenderRoot = rootElementOf(
    renderToString(() => (
      <UnstyledButton renderRoot={(rootProps) => <button type="reset" {...rootProps} />}>
        Reset
      </UnstyledButton>
    )),
  );
  expect(valuesOf(viaRenderRoot, "type")).toEqual(["reset"]);

  const viaComponent = rootElementOf(
    renderToString(() => <UnstyledButton component={ResetButton}>Reset</UnstyledButton>),
  );
  expect(valuesOf(viaComponent, "type")).toEqual(["reset"]);
});

test("UnstyledButton defaults to type=button when given explicit type=undefined and keeps explicit type", () => {
  const withUndefined = rootElementOf(
    renderToString(() => <UnstyledButton type={undefined}>Preview</UnstyledButton>),
  );
  expect(valuesOf(withUndefined, "type")).toEqual(["button"]);

  const withSubmit = rootElementOf(
    renderToString(() => <UnstyledButton type="submit">Submit</UnstyledButton>),
  );
  expect(valuesOf(withSubmit, "type")).toEqual(["submit"]);
});
