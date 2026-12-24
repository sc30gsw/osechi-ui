import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { followsUntilDisposed } from "#/spec/language-checks.ts";
import { readOnTheServer } from "#/spec/server.ts";

export const createBrowserLanguageSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createBrowserLanguage.read.at-once",
      says: "gives navigator.language at once on a page the browser renders",
      status: "holds",
      env: "browser",
      check: ({ library, mount, replaced }) => {
        const restore = replaced(navigator, "language", "en-GB");
        try {
          expect(mount(() => library.createBrowserLanguage())()).toBe("en-GB");
        } finally {
          restore();
        }
      },
    },
    {
      id: "createBrowserLanguage.change.until-disposed",
      says: "follows each languagechange of the window until its owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) =>
        followsUntilDisposed(env, "language", () => env.library.createBrowserLanguage(), [
          "en-US",
          "fr-FR",
          "ja-JP",
        ]),
    },
    {
      id: "createBrowserLanguage.missing-api.undefined",
      says: "gives undefined where the browser has no navigator.language",
      status: "holds",
      env: "browser",
      check: ({ library, mount, replaced }) => {
        const restore = replaced(navigator, "language", undefined);
        try {
          expect(mount(() => library.createBrowserLanguage())()).toBe(undefined);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createBrowserLanguage.server.undefined",
      says: "gives undefined on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: (env) => {
        expect(readOnTheServer(env, (see) => see(env.library.createBrowserLanguage()()))).toEqual({
          touched: [],
          seen: [undefined],
        });
      },
    },
  ],
};
