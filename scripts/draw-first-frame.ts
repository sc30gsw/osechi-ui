import { createRequire } from "node:module";
import { join } from "node:path";
import type * as playwright from "playwright";

const { webkit } = createRequire(join(process.cwd(), "package.json"))(
  "playwright",
) as typeof playwright;

const openingDialog = `
  <div style="position: fixed; inset: 0; background: rgb(0 0 0 / 50%); backdrop-filter: blur(4px)"></div>
  <div id="dialog" style="width: 200px; border-radius: 12px; box-shadow: 0 4px 20px rgb(0 0 0 / 50%); background: white">text</div>
`;

const browser = await webkit.launch();
try {
  const page = await browser.newPage();
  await page.setContent(openingDialog);
  await page.locator("#dialog").evaluate((dialog) =>
    dialog
      .animate(
        [
          { transform: "scale(1.05)", opacity: 0 },
          { transform: "none", opacity: 1 },
        ],
        200,
      )
      .finished.then(() => undefined),
  );
} finally {
  await browser.close();
}
