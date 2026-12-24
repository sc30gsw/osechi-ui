import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { headPage } from "#/spec/head-page.ts";
import { readOnTheServer } from "#/spec/server.ts";

const shortcut = "shortcut icon";

export const createFaviconSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createFavicon.set.replaces-icons",
      says: "replaces every link whose rel holds icon, in the head or the body, by one of its own, and no other link",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const page = headPage();
        try {
          page.add("icon", "data:,1");
          page.add("apple-touch-icon", "data:,2");
          page.add("shortcut icon", "data:,3", document.body);
          const other = page.add("help", "data:,4");
          mount(() => library.createFavicon("data:image/svg+xml,.svg"));
          expect(page.icons()).toEqual([
            { rel: shortcut, type: "image/svg+xml", href: "data:image/svg+xml,.svg" },
          ]);
          expect(other.isConnected).toBe(true);
        } finally {
          page.restore();
        }
      },
    },
    {
      id: "createFavicon.set.type-from-extension",
      says: "takes the link's type from the extension in any case, and gives none for one it does not know",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const page = headPage();
        const types: [url: string, type: string | null][] = [
          ["data:,a.ico", "image/x-icon"],
          ["data:,a.PNG", "image/png"],
          ["data:,a.webp", null],
          ["data:,a.svg", "image/svg+xml"],
          ["data:,a.gif", "image/gif"],
          ["data:,a.svg?v=2", null],
          ["data:,toString", null],
        ];
        const [url, setUrl] = createSignal("");
        try {
          mount(() => library.createFavicon(url));
          const seen = types.map(([next]) => {
            setUrl(next);
            flush();
            return [page.icons()[0]?.href, page.icons()[0]?.type];
          });
          expect(seen).toEqual(types);
        } finally {
          page.restore();
        }
      },
    },
    {
      id: "createFavicon.set.empty-keeps",
      says: "leaves the page's icons as they are for an empty or undefined url, at first and after a change",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const page = headPage();
        const [url, setUrl] = createSignal<string | undefined>(undefined);
        const seen: unknown[] = [];
        const turn = (next: string | undefined) => {
          setUrl(next);
          flush();
          seen.push(page.icons().map(({ href }) => href));
        };
        try {
          page.add("icon", "data:,page");
          mount(() => library.createFavicon(url));
          turn("");
          turn("data:,own");
          turn(undefined);
          expect(seen).toEqual([["data:,page"], ["data:,own"], ["data:,own"]]);
        } finally {
          page.restore();
        }
      },
    },
    {
      id: "createFavicon.change.same-link",
      says: "changes its own link in place, and leaves an icon that something else added since",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const page = headPage();
        const [url, setUrl] = createSignal("data:,one");
        try {
          mount(() => library.createFavicon(url));
          const link = document.querySelector('link[rel="shortcut icon"]');
          page.add("icon", "data:,added");
          setUrl("data:,two");
          flush();
          expect(document.querySelector('link[rel="shortcut icon"]')).toBe(link);
          expect(page.icons().map(({ href }) => href)).toEqual(["data:,two", "data:,added"]);
        } finally {
          page.restore();
        }
      },
    },
    {
      id: "createFavicon.two-calls.last-change-shows",
      says: "shows the url that changed last of two calls on one page, with one link",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const page = headPage();
        const [first, setFirst] = createSignal("data:,first");
        try {
          mount(() => library.createFavicon(first));
          mount(() => library.createFavicon("data:,second"));
          const seen = [page.icons().map(({ href }) => href)];
          setFirst("data:,first again");
          flush();
          seen.push(page.icons().map(({ href }) => href));
          expect(seen).toEqual([["data:,second"], ["data:,first again"]]);
        } finally {
          page.restore();
        }
      },
    },
    {
      id: "createFavicon.lifecycle.dispose-keeps",
      says: "leaves the last icon when its owner is disposed, and follows nothing after",
      status: "holds",
      env: "browser",
      check: ({ library, mount, unmount, flush, createSignal }) => {
        const page = headPage();
        const [url, setUrl] = createSignal("data:,one");
        try {
          mount(() => library.createFavicon(url));
          unmount();
          setUrl("data:,two");
          flush();
          expect(page.icons().map(({ href }) => href)).toEqual(["data:,one"]);
        } finally {
          page.restore();
        }
      },
    },
    {
      id: "createFavicon.server.nothing",
      says: "does nothing on the server",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => see(env.library.createFavicon("/icon.svg")));
        expect(read).toEqual({ touched: [], seen: [undefined] });
      },
    },
  ],
};
