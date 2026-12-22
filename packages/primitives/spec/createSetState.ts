import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

export const createSetStateSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createSetState.initial.value",
      says: "starts at the given object",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const [state] = mount(() => library.createSetState({ query: "", page: 1 }));
        expect(state()).toEqual({ query: "", page: 1 });
      },
    },
    {
      id: "createSetState.merge.partial",
      says: "merges one or several keys into a new object and leaves the old one as it was",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [state, setState] = mount(() =>
          library.createSetState({ query: "", page: 1, tags: ["a"] }),
        );
        const before = state();
        setState({ page: 2 });
        flush();
        expect(state()).toEqual({ query: "", page: 2, tags: ["a"] });
        setState({ page: 3, query: "x" });
        flush();
        expect(state()).toEqual({ query: "x", page: 3, tags: ["a"] });
        expect(before).toEqual({ query: "", page: 1, tags: ["a"] });
      },
    },
    {
      id: "createSetState.merge.updater",
      says: "merges what an updater returns for the current object, the changes of the same tick included",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [state, setState] = mount(() => library.createSetState({ query: "", page: 1 }));
        setState((current) => ({ page: current.page + 1 }));
        setState((current) => ({ query: `page ${current.page}` }));
        flush();
        expect(state()).toEqual({ query: "page 2", page: 2 });
      },
    },
    {
      id: "createSetState.request.unchanged-writes-nothing",
      says: "setting every key to the value it holds, or no key, keeps the same object",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [state, setState] = mount(() => library.createSetState({ query: "", page: 1 }));
        const before = state();
        setState({ page: 1 });
        setState({});
        setState((current) => ({ ...current }));
        flush();
        expect(state()).toBe(before);
      },
    },
    {
      id: "createSetState.server.initial-value",
      says: "shows the initial object on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const shown: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const [state] = library.createSetState({ page: 1 });
            shown.push(state());
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(shown).toEqual([{ page: 1 }]);
      },
    },
  ],
};
