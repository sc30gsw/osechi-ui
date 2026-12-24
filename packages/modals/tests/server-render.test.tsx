import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { createModals, ModalsProvider } from "#/src/index.ts";

test("the server renders the app inside ModalsProvider, and no modal", () => {
  const App = () => {
    const context = createModals();
    return <p>{context.modals.length} open</p>;
  };
  const html = renderToString(() => (
    <ModalsProvider labels={{ confirm: "Yes", cancel: "No" }}>
      <App />
    </ModalsProvider>
  ));

  expect(html).toContain("open</p>");
  expect(html).not.toContain("dialog");
});
