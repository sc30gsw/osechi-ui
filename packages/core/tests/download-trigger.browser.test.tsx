import { type JSX, render } from "@solidjs/web";
import { createMemo, flush, Loading } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { DownloadTrigger } = (await import("#/dist/index.js")) as typeof Library;

const nextTask = () => new Promise((resolve) => setTimeout(resolve));

function mount(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => <Loading>{view()}</Loading>, host);
  flush();
  return {
    control: () => {
      const control = host.querySelector("button");
      if (control === null) throw new Error("The DownloadTrigger drew no control.");
      return control;
    },
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
}

const control = ({ download, loading }: Library.DownloadTriggerPayload) => (
  <button onClick={download}>{loading() ? "Loading" : "Download"}</button>
);

test("onError is called when data is read from a computation that failed", async () => {
  const refused = new Error("refused");
  const onError = vi.fn();
  using mounted = mount(() => {
    const report = createMemo((): Promise<string> => Promise.reject(refused));
    return (
      <DownloadTrigger data={report()} onError={onError}>
        {control}
      </DownloadTrigger>
    );
  });
  await nextTask();

  mounted.control().click();

  expect(onError).toHaveBeenCalledTimes(1);
  expect(onError.mock.calls[0]?.[0]).toHaveProperty("cause", refused);
});

test("a data function that reads what is still loading saves nothing, raises nothing and ends loading, and saves once it is there", async () => {
  const answer = Promise.withResolvers<string>();
  const onError = vi.fn();
  const onDownloadComplete = vi.fn();
  using _click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
  using mounted = mount(() => {
    const report = createMemo(() => answer.promise);
    return (
      <DownloadTrigger
        data={() => report()}
        onError={onError}
        onDownloadComplete={onDownloadComplete}
      >
        {control}
      </DownloadTrigger>
    );
  });

  mounted.control().click();
  await nextTask();
  expect(onError, "while it loads").not.toHaveBeenCalled();
  expect(onDownloadComplete, "while it loads").not.toHaveBeenCalled();
  expect(mounted.control().textContent).toBe("Download");

  answer.resolve("box,price");
  await nextTask();
  mounted.control().click();
  await nextTask();
  expect(onDownloadComplete, "once it is there").toHaveBeenCalledTimes(1);
  expect(onError).not.toHaveBeenCalled();
});
