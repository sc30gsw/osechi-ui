import { createRoot, createSignal, flush, merge } from "solid-js";
import { expect, test } from "vite-plus/test";
import { bindSlot } from "#/dist/headless.js";
import { attachProps } from "#/src/sole-element.ts";

test("a part keeps its handler of an event when a handler of another event joins it", () => {
  const [focuses, setFocuses] = createSignal(false);
  const { bound, dispose } = createRoot((end) => {
    const consumer = merge({ onClick: () => undefined } as Readonly<Record<string, unknown>>, () =>
      focuses() ? { onFocus: () => undefined } : {},
    );
    return { bound: bindSlot(consumer, {}, () => ({})), dispose: end };
  });
  const before = bound["onClick"];
  expect(bound["onFocus"]).toBeUndefined();

  setFocuses(true);
  flush();

  expect(bound["onFocus"]).toBeTypeOf("function");
  expect(bound["onClick"]).toBe(before);
  dispose();
});

type Ref = (element: Element) => void;

const partOf = (element: Element) => {
  const heard: string[] = [];
  const { bound, dispose } = createRoot((end) => ({
    bound: bindSlot(
      {},
      { ref: () => heard.push("component") },
      () => ({
        ref: [
          undefined,
          [
            (element: Element) => {
              heard.push("sdk");
              element.setAttribute("role", "button");
              element.setAttribute("title", "sdk");
            },
          ],
        ],
      }),
      { bindsInThePage: { leaving: ["role"] } },
    ),
    dispose: end,
  }));
  for (const ref of bound["ref"] as Ref[]) ref(element);
  return { heard, element, dispose };
};

const notInThePage = () => partOf(document.createElement("div"));

test("a part that binds in the page gives its element to the component at once and to the SDK once it is in the page, and writes back the attributes it leaves", async () => {
  const { heard, element, dispose } = notInThePage();
  flush();
  expect(heard).toEqual(["component"]);

  document.body.append(element);
  await Promise.resolve();

  expect(heard).toEqual(["component", "sdk"]);
  expect(element.outerHTML).toBe('<div title="sdk"></div>');
  dispose();
  element.remove();
});

test("the SDK gets an element that is in the page already at once, and one that comes within a flush at its end", () => {
  const first = partOf(document.body.appendChild(document.createElement("div")));
  expect(first.heard).toEqual(["component", "sdk"]);
  const second = notInThePage();
  document.body.append(second.element);
  expect(second.heard).toEqual(["component"]);
  flush();
  expect(second.heard).toEqual(["component", "sdk"]);
  for (const { dispose, element } of [first, second]) {
    dispose();
    element.remove();
  }
});

test("a part that is gone before its element reaches the page is not given to the SDK", async () => {
  const { heard, element, dispose } = notInThePage();
  dispose();

  document.body.append(element);
  await Promise.resolve();

  expect(heard).toEqual(["component"]);
  element.remove();
});

test("what runs around the SDK's handler leaves out the component's own", () => {
  const heard: string[] = [];
  const { bound, dispose } = createRoot((end) => ({
    bound: bindSlot(
      {},
      { onClick: () => heard.push("component") },
      () => ({ onClick: () => heard.push("sdk") }),
      {
        around: (theSdkHears) => {
          heard.push("before");
          theSdkHears();
          heard.push("after");
        },
      },
    ),
    dispose: end,
  }));
  (bound["onClick"] as (event: Event) => void)(new MouseEvent("click"));

  expect(heard).toEqual(["component", "before", "sdk", "after"]);
  dispose();
});

test("an element keeps its own id over the one that a ref writes, unless the part gives one", () => {
  const written = (props: object) => {
    const element = document.createElement("div");
    element.id = "own";
    const dispose = createRoot((end) => {
      attachProps(element, { ref: (made: Element) => made.setAttribute("id", "ref"), ...props });
      return end;
    });
    flush();
    const { id } = element;
    dispose();
    return id;
  };

  expect(written({})).toBe("own");
  expect(written({ id: "given" })).toBe("given");
});
