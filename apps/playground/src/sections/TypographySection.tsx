import { Card, Stack, Typography } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const settings = ["Unstyled"] as const;

const article = `
<h2>Brewing green tea</h2>
<p>Use <a href="#typography">fresh water</a>, cooled to about <strong>70 degrees</strong>. Press <kbd>Enter</kbd> to start the <mark>timer</mark>.</p>
<p>You need:</p>
<ul><li>A small pot</li><li>Two spoons of leaves</li></ul>
<blockquote>A cup is a pause.<cite>A guest</cite></blockquote>
<pre><code>const minutes = tea === "green" ? 2 : 4; // a line too long for a small screen</code></pre>
<table><thead><tr><th>Tea</th><th>Minutes</th></tr></thead><tbody><tr><td>Green</td><td>2</td></tr><tr><td>Black</td><td>4</td></tr></tbody></table>
<details><summary>Cleaning the pot</summary><p>Rinse it with hot water only.</p></details>
`;

export function TypographySection() {
  const { has, flip } = createToggles<(typeof settings)[number]>([]);
  return (
    <section id="typography" aria-label="Typography">
      <h2>Typography</h2>
      <Stack>
        <Card>
          <Typography ref={refOf("Typography")} unstyled={has("Unstyled")} innerHTML={article} />
        </Card>
        <ToggleButtons names={settings} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(TypographySection, 516);
