import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { OsechiProvider, Timer } from "#/dist/index.js";
import { elementsOf } from "#/tests/markup.ts";

test("a part inside a Timer takes the classes that the Timer and the theme's Timer give it", () => {
  const themed = "Timer";
  const html = renderToString(() => (
    <OsechiProvider
      theme={{ components: { [themed]: { classes: { segment: "from-the-theme" } } } }}
    >
      <Timer classes={{ segment: "from-the-timer" }}>
        <Timer.Segment type="minutes" />
      </Timer>
    </OsechiProvider>
  ));
  const classes = elementsOf(html)
    .flatMap(({ attributes }) => attributes.filter(([name]) => name === "class"))
    .map(([, value]) => String(value).split(" "));
  const segment = classes.find((each) => each.includes("from-the-timer"));
  expect(segment).toEqual(
    expect.arrayContaining(["from-the-timer", "from-the-theme", "osechi-Timer-segment"]),
  );
});
