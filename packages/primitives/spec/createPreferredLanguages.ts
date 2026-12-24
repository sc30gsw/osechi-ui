import { createEffect } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { followsUntilDisposed, languageChanges } from "#/spec/language-checks.ts";
import { readOnTheServer } from "#/spec/server.ts";

export const createPreferredLanguagesSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createPreferredLanguages.read.at-once",
      says: "gives navigator.languages, in the user's order, at once on a page the browser renders",
      status: "holds",
      env: "browser",
      check: ({ library, mount, replaced }) => {
        const restore = replaced(navigator, "languages", ["en-US", "en"]);
        try {
          expect(mount(() => library.createPreferredLanguages())()).toEqual(["en-US", "en"]);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createPreferredLanguages.change.until-disposed",
      says: "follows each languagechange of the window until its owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) =>
        followsUntilDisposed(env, "languages", () => env.library.createPreferredLanguages(), [
          ["en-US", "en"],
          ["fr-FR", "fr", "en"],
          ["ja-JP"],
        ]),
    },
    {
      id: "createPreferredLanguages.change.equal-list",
      says: "reports nothing when a languagechange leaves an equal list",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const restores = [env.replaced(navigator, "languages", ["en-US", "en"])];
        const seen: (readonly string[])[] = [];
        try {
          env.mount(() =>
            createEffect(env.library.createPreferredLanguages(), (languages) => {
              seen.push(languages);
            }),
          );
          restores.push(await languageChanges(env, "languages", ["en-US", "en"]));
          restores.push(await languageChanges(env, "languages", ["en", "en-US"]));
          expect(seen).toEqual([
            ["en-US", "en"],
            ["en", "en-US"],
          ]);
        } finally {
          for (const restore of restores.reverse()) restore();
        }
      },
    },
    {
      id: "createPreferredLanguages.missing-api.empty-list",
      says: "gives an empty list where the browser has no navigator.languages",
      status: "holds",
      env: "browser",
      check: ({ library, mount, replaced }) => {
        const restore = replaced(navigator, "languages", undefined);
        try {
          expect(mount(() => library.createPreferredLanguages())()).toEqual([]);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createPreferredLanguages.server.empty-list",
      says: "gives an empty list on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: (env) => {
        expect(
          readOnTheServer(env, (see) => see(env.library.createPreferredLanguages()())),
        ).toEqual({ touched: [], seen: [[]] });
      },
    },
  ],
};
