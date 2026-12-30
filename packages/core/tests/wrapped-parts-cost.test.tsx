import { type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { JsonInput, Textarea } from "#/dist/index.js";

type Given = "classes" | "styles" | "vars";
type Drawn = (props: { readonly [Prop in Given]: () => object }) => JSX.Element;

function callsIn(Field: Drawn): Record<Given, number> {
  const calls = { classes: 0, styles: 0, vars: 0 };
  const counted = (prop: Given) => () => {
    calls[prop] += 1;
    return {};
  };
  renderToString(() => (
    <Field classes={counted("classes")} styles={counted("styles")} vars={counted("vars")} />
  ));
  return calls;
}

test("JsonInput, which draws a Textarea, calls the functions given to classes, styles and vars no more often in a server render than the Textarea alone does", () => {
  const alone = callsIn((props) => <Textarea {...props} />);
  expect(alone.classes).toBeGreaterThan(0);
  expect(callsIn((props) => <JsonInput {...props} />)).toEqual(alone);
});
