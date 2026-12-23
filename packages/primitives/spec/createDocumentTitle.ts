import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { headPage } from "#/spec/head-page.ts";
import { readOnTheServer } from "#/spec/server.ts";

export const createDocumentTitleSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createDocumentTitle.set.trimmed",
      says: "sets the document's title without the white space around it",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const page = headPage();
        try {
          mount(() => library.createDocumentTitle("  Inbox\t\n   "));
          expect(document.title).toBe("Inbox");
        } finally {
          page.restore();
        }
      },
    },
    {
      id: "createDocumentTitle.set.blank-keeps",
      says: "leaves the document's title as it is for an empty, a blank or an undefined title",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const page = headPage();
        try {
          document.title = "Before";
          for (const title of ["", "  \t\n", undefined]) {
            mount(() => library.createDocumentTitle(title));
          }
          expect(document.title).toBe("Before");
        } finally {
          page.restore();
        }
      },
    },
    {
      id: "createDocumentTitle.change.follows",
      says: "follows its title, keeps the last one while it is blank, and sets nothing for an equal one",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const page = headPage();
        const [title, setTitle] = createSignal({ text: "One" });
        const seen: string[] = [];
        const turn = (text: string) => {
          setTitle({ text });
          flush();
          seen.push(document.title);
        };
        try {
          mount(() => library.createDocumentTitle(() => title().text));
          turn("Two");
          turn("");
          document.title = "Another script";
          turn("");
          turn("Three");
          document.title = "Another script";
          turn("Three");
          expect(seen).toEqual(["Two", "Two", "Another script", "Three", "Another script"]);
        } finally {
          page.restore();
        }
      },
    },
    {
      id: "createDocumentTitle.lifecycle.dispose-keeps",
      says: "leaves the last title when its owner is disposed, and follows nothing after",
      status: "holds",
      env: "browser",
      check: ({ library, mount, unmount, flush, createSignal }) => {
        const page = headPage();
        const [title, setTitle] = createSignal("One");
        try {
          mount(() => library.createDocumentTitle(title));
          unmount();
          expect(document.title).toBe("One");
          setTitle("Two");
          flush();
          expect(document.title).toBe("One");
        } finally {
          page.restore();
        }
      },
    },
    {
      id: "createDocumentTitle.server.nothing",
      says: "does nothing on the server",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => see(env.library.createDocumentTitle("Inbox")));
        expect(read).toEqual({ touched: [], seen: [undefined] });
      },
    },
  ],
};
