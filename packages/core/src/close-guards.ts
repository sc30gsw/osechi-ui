import { afterAnswer } from "#/src/close-guard-states.ts";

/** @public */
export type CloseGuard = () => boolean | Promise<boolean>;

export type CloseGuards = {
  readonly add: (guard: CloseGuard) => () => void;
  readonly ask: (close: () => void) => void;
  readonly forget: () => void;
};

export function createCloseGuards(): CloseGuards {
  let guards: readonly { readonly allows: CloseGuard }[] = [];
  let asked: object | undefined;
  return {
    add: (allows) => {
      const guard = { allows };
      guards = [...guards, guard];
      return () => {
        guards = guards.filter((each) => each !== guard);
      };
    },
    ask: (close) => {
      if (asked !== undefined) return;
      const request = {};
      asked = request;
      const answered = (allows: boolean, left: typeof guards): void => {
        const after = afterAnswer(asked === request, allows, left.length);
        if (after === "nothing") return;
        if (after === "asks-the-next") return askFirst(left);
        asked = undefined;
        if (after === "closes") close();
      };
      const refused = () => answered(false, []);
      const askFirst = ([guard, ...left]: typeof guards): void => {
        try {
          const allows = guard === undefined || guard.allows();
          if (typeof allows === "boolean") answered(allows, left);
          else allows.then((late) => answered(late, left), refused);
        } catch (error) {
          refused();
          throw error;
        }
      };
      askFirst(guards);
    },
    forget: () => {
      asked = undefined;
    },
  };
}
