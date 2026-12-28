import { createMemo } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { lateWindowEventsPass } from "#/spec/scroll.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { ScrollSpyHeading } from "#/src/index.ts";

const apart = 1000;

function headings(count: number, parent: Element = document.body): HTMLHeadingElement[] {
  return Array.from({ length: count }, (_, index) => {
    const heading = document.createElement("h2");
    heading.textContent = `Part ${index + 1}`;
    Object.assign(heading.style, { height: "40px", margin: `0 0 ${apart - 40}px` });
    parent.append(heading);
    return heading;
  });
}

function jump(top: number): void {
  window.scrollTo({ top, behavior: "instant" });
}

function topOf(element: Element): number {
  return element.getBoundingClientRect().top + window.scrollY;
}

function host(): HTMLElement {
  const element = document.createElement("div");
  Object.assign(element.style, { height: "300px", overflow: "auto" });
  document.body.append(element);
  return element;
}

function stackedHeadings(tops: readonly number[]): void {
  for (const top of tops) {
    const heading = document.createElement("h2");
    Object.assign(heading.style, { position: "fixed", top: `${top}px`, margin: "0" });
    document.body.append(heading);
  }
}

const textsOf = (data: readonly ScrollSpyHeading[]) =>
  data.map(({ depth, value }) => [depth, value]);

export const createScrollSpySpec: PrimitiveSpec = {
  entries: [
    {
      id: "createScrollSpy.headings.read-once-the-page-is-there",
      says: "reads every h1 to h6 of the page, with its depth, its text and its id, once the owner's effects run",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const spy = mount(() => {
          const created = library.createScrollSpy();
          document.body.insertAdjacentHTML(
            "beforeend",
            "<h1 id=top>Guide</h1><h2>Install</h2><h6>Notes</h6><p>Text</p>",
          );
          expect([created.active(), created.data(), created.initialized()]).toEqual([
            -1,
            [],
            false,
          ]);
          return created;
        });
        flush();
        const [first, second, third] = spy.data();
        expect([textsOf(spy.data()), spy.initialized()]).toEqual([
          [
            [1, "Guide"],
            [2, "Install"],
            [6, "Notes"],
          ],
          true,
        ]);
        expect(first.id).toBe("top");
        expect(second.getNode()).toBe(document.querySelector("h2"));
        expect(second.id).not.toBe("");
        expect(second.id).not.toBe(third.id);
        expect(second.getNode().id).toBe("");
      },
    },
    {
      id: "createScrollSpy.headings.by-selector-depth-and-value",
      says: "reads the elements that selector matches, with what getDepth and getValue give, and reads again when selector changes",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        document.body.insertAdjacentHTML(
          "beforeend",
          "<p data-part=3 title=One></p><p data-part=4 title=Two></p><h2>Heading</h2>",
        );
        const [selector, setSelector] = createSignal("[data-part]");
        const spy = mount(() =>
          library.createScrollSpy({
            selector,
            getDepth: (element) => Number(element.dataset.part ?? 0),
            getValue: (element) => element.title,
          }),
        );
        flush();
        expect(textsOf(spy.data())).toEqual([
          [3, "One"],
          [4, "Two"],
        ]);
        setSelector("h2");
        flush();
        expect(textsOf(spy.data())).toEqual([[0, ""]]);
      },
    },
    {
      id: "createScrollSpy.headings.none",
      says: "has no active heading when the page has none, also after a scroll",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const spy = mount(() => library.createScrollSpy());
        flush();
        window.dispatchEvent(new Event("scroll"));
        flush();
        expect([spy.active(), spy.data(), spy.initialized()]).toEqual([-1, [], true]);
      },
    },
    {
      id: "createScrollSpy.active.follows-the-window",
      says: "is the heading nearest to the top of the viewport, at first and after each scroll of the window",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait }) => {
        const parts = headings(4);
        jump(topOf(parts[1]));
        const { active } = mount(() => library.createScrollSpy());
        flush();
        expect(active()).toBe(1);
        jump(topOf(parts[2]) - 400);
        await expect.poll(active, engineWait).toBe(2);
        jump(0);
        await expect.poll(active, engineWait).toBe(0);
      },
    },
    {
      id: "createScrollSpy.active.a-stopped-scroll-counts",
      says: "follows a scroll whose event the page stops",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait }) => {
        const parts = headings(3);
        const { active } = mount(() => library.createScrollSpy());
        flush();
        const stop = (event: Event) => event.stopPropagation();
        document.addEventListener("scroll", stop);
        try {
          jump(topOf(parts[1]));
          await expect.poll(active, engineWait).toBe(1);
        } finally {
          document.removeEventListener("scroll", stop);
        }
      },
    },
    {
      id: "createScrollSpy.active.nearest-to-the-offset",
      says: "measures from offset, takes the later of two headings as near, and measures again when offset changes",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        stackedHeadings([0, 100, 200]);
        const [offset, setOffset] = createSignal(0);
        const { active } = mount(() => library.createScrollSpy({ offset }));
        const activeAt = (next: number) => {
          setOffset(next);
          flush();
          return active();
        };
        flush();
        expect([0, 49, 50, 149, 150, 900].map(activeAt)).toEqual([0, 0, 1, 1, 2, 2]);
      },
    },
    {
      id: "createScrollSpy.active.last-at-the-end",
      says: "is the last heading while the window or scrollHost is scrolled to its end, to within a pixel, and the last one inside scrollHost, though another is nearer to the offset, at first and after a scroll",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait }) => {
        const section = (parent: Element) => {
          const parts = headings(4, parent);
          for (const part of parts.slice(1)) part.style.marginBottom = "0";
          return parts;
        };
        const element = host();
        const [, , , last] = section(element);
        const after = document.createElement("h2");
        document.body.append(after);
        const inHost = mount(() => library.createScrollSpy({ scrollHost: element }));
        flush();
        expect(inHost.active()).toBe(0);
        element.scrollTop = element.scrollHeight;
        await expect.poll(inHost.active, engineWait).toBe(3);
        element.scrollTop -= 1;
        element.dispatchEvent(new Event("scroll"));
        flush();
        expect(inHost.active()).toBe(3);
        element.scrollTop -= 100;
        await expect.poll(inHost.active, engineWait).not.toBe(3);
        expect(inHost.data()[3]?.getNode()).toBe(last);
        element.remove();
        after.remove();
        section(document.body);
        jump(document.documentElement.scrollHeight);
        const inWindow = mount(() => library.createScrollSpy());
        flush();
        expect(inWindow.active()).toBe(3);
        jump(0);
        await expect.poll(inWindow.active, engineWait).toBe(0);
      },
    },
    {
      id: "createScrollSpy.host.follows-the-element",
      says: "follows the scrolls of the scrollHost element, and those of another once it changes",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, createSignal, engineWait, record, witnessed }) => {
        const [first, second] = [host(), host()];
        headings(2, first);
        headings(2, second);
        const [scrollHost, setScrollHost] = createSignal(first);
        const { active } = mount(() => library.createScrollSpy({ scrollHost }));
        flush();
        expect(active()).toBe(0);
        first.scrollTop = apart;
        await expect.poll(active, engineWait).toBe(1);
        setScrollHost(second);
        first.scrollTop = 0;
        flush();
        expect(active()).toBe(0);
        const scrolls = record(first, "scroll");
        first.scrollTop = apart;
        await witnessed(scrolls, (seen) => seen.length > 0, "the scroll of the first host");
        flush();
        expect(active()).toBe(0);
        second.dispatchEvent(new Event("scroll"));
        flush();
        expect(active()).toBe(1);
      },
    },
    {
      id: "createScrollSpy.host.rendered-with-it",
      says: "takes an accessor of an element that is rendered with it, and the window while that is empty",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal, record }) => {
        const [scrollHost, setScrollHost] = createSignal<HTMLElement | undefined>(undefined);
        stackedHeadings([0, 100]);
        const { active } = mount(() => library.createScrollSpy({ scrollHost }));
        flush();
        const move = (top: number) => {
          for (const heading of document.querySelectorAll("h2")) heading.style.top = `${top}px`;
          document.querySelector("h2")?.style.setProperty("top", "0");
        };
        move(-10);
        window.dispatchEvent(new Event("scroll"));
        flush();
        expect(active()).toBe(0);
        move(0);
        const element = host();
        setScrollHost(element);
        flush();
        expect(active()).toBe(1);
        move(-10);
        const scrolls = record(element, "scroll");
        element.dispatchEvent(new Event("scroll"));
        flush();
        expect([scrolls.length, active()]).toEqual([1, 0]);
      },
    },
    {
      id: "createScrollSpy.node.found-again-after-it-is-replaced",
      says: "gives the element now on the page for a heading that was replaced, by its id, else by its place, and the old one when there is none",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const container = document.createElement("div");
        const markup = "<h2>First</h2><h2 id=named>Second</h2>";
        container.innerHTML = markup;
        document.body.append(container);
        const spy = mount(() => library.createScrollSpy({ selector: "h2" }));
        flush();
        const [first, second] = spy.data();
        const old = [first.getNode(), second.getNode()];
        container.innerHTML = "<h2 id=named>Second</h2><h2>First</h2>";
        expect([first.getNode(), second.getNode()]).toEqual([
          container.children[0],
          container.children[0],
        ]);
        container.innerHTML = markup;
        expect([first.getNode(), second.getNode()]).toEqual([...container.children]);
        container.replaceChildren();
        expect([first.getNode(), second.getNode()]).toEqual(old);
      },
    },
    {
      id: "createScrollSpy.command.reinitialize",
      says: "reads the headings again on reinitialize, and keeps the ids it generated",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        headings(1);
        const spy = mount(() => library.createScrollSpy());
        flush();
        const [{ id }] = spy.data();
        headings(1);
        flush();
        expect(spy.data().length).toBe(1);
        spy.reinitialize();
        flush();
        expect(spy.data().length).toBe(2);
        expect(spy.data()[0].id).toBe(id);
      },
    },
    {
      id: "createScrollSpy.options.loading",
      says: "holds its initial values while the selector is still loading, and reads the headings once it has loaded",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const answer = Promise.withResolvers<string>();
        headings(2);
        const spy = mount(() => {
          const selector = createMemo(() => answer.promise);
          return library.createScrollSpy({ selector });
        });
        flush();
        spy.reinitialize();
        flush();
        expect([spy.active(), spy.data(), spy.initialized()]).toEqual([-1, [], false]);
        answer.resolve("h2");
        await answer.promise;
        flush();
        expect([spy.active(), spy.data().length, spy.initialized()]).toEqual([0, 2, true]);
      },
    },
    {
      id: "createScrollSpy.lifecycle.dispose",
      says: "follows no scroll and reads nothing again once its owner is disposed",
      status: "holds",
      env: "browser",
      check: async (env: PrimitiveBrowserEnv) => {
        const { library, mount, flush, unmount, record, witnessed } = env;
        headings(3);
        await lateWindowEventsPass();
        const spy = mount(() => library.createScrollSpy());
        flush();
        expect(spy.active()).toBe(0);
        unmount();
        const scrolls = record(window, "scroll");
        jump(apart * 2);
        await witnessed(scrolls, (seen) => seen.length > 0, "the scroll event");
        headings(1);
        spy.reinitialize();
        flush();
        expect([spy.active(), spy.data().length]).toEqual([0, 3]);
      },
    },
    {
      id: "createScrollSpy.server.loading-values",
      says: "has no heading on the server, where reinitialize does nothing and no browser resource is read",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const spy = env.library.createScrollSpy();
          spy.reinitialize();
          see(spy.active(), spy.data(), spy.initialized());
        });
        expect(read).toEqual({ touched: [], seen: [-1, [], false] });
      },
    },
  ],
};
