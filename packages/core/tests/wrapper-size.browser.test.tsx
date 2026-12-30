import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeAll, beforeEach, expect, test } from "vite-plus/test";
import { Checkbox, Input, OsechiProvider, createTheme } from "#/dist/index.js";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

beforeAll(linkLibraryStylesheets);

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

const words = ["Label", "Description", "Error", "Success"] as const;

function sizesIn(host: HTMLElement): readonly string[] {
  return words.map((word) => {
    const element = [...host.querySelectorAll("label, p")].find(
      ({ textContent }) => textContent === word,
    );
    return element === undefined ? "none" : getComputedStyle(element).fontSize;
  });
}

function Parts(props: { readonly size?: string }) {
  return (
    <>
      <Input.Label size={props.size}>Label</Input.Label>
      <Input.Description size={props.size}>Description</Input.Description>
      <Input.Error size={props.size}>Error</Input.Error>
      <Input.Success size={props.size}>Success</Input.Success>
    </>
  );
}

test("the label and the messages written in an Input.Wrapper follow its size, a size of their own wins, and a Checkbox in it keeps its own", () => {
  const [size, setSize] = createSignal<string | undefined>("xl");
  const themed = "InputLabel";
  const theme = createTheme({
    components: { [themed]: Input.Label.extend({ defaultProps: { size: "xs" } }) },
  });
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <OsechiProvider theme={theme}>
        <section>
          <Input.Wrapper size={size()}>
            <Parts />
          </Input.Wrapper>
        </section>
        <section>
          <Parts size="xl" />
        </section>
        <section>
          <Input.Wrapper size={size()}>
            <Parts size="30px" />
          </Input.Wrapper>
        </section>
        <section>
          <Input.Wrapper size={size()}>
            <Checkbox description="Description" />
          </Input.Wrapper>
        </section>
        <section>
          <Checkbox description="Description" />
        </section>
      </OsechiProvider>
    ),
    host,
  );
  flush();
  const sizes = () => [...host.querySelectorAll("section")].map(sizesIn);
  const [inWrapper, alone, own, checkboxInWrapper, checkbox] = sizes();
  expect(alone, "every part shows").not.toContain("none");
  expect(inWrapper, "in the wrapper").toEqual(alone);
  expect(own?.[0], "a size of its own").toBe("30px");
  expect(checkboxInWrapper, "a Checkbox").toEqual(checkbox);
  setSize(undefined);
  flush();
  expect(sizes()[0]?.[0], "the theme's size with none on the wrapper").toBe("12px");
  dispose();
  host.remove();
});
