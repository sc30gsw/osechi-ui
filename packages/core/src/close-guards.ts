import { afterAnswer } from "#/src/close-guard-states.ts";

/** @public */
export type CloseGuard = () => boolean | Promise<boolean>;

export type CloseGuards = {
  readonly add: (guard: CloseGuard) => () => void;
  readonly ask: (close: () => void) => void;
  readonly layerOpened: () => () => void;
};

type Guard = { readonly allows: CloseGuard };

type Question = { readonly guard: Guard | undefined };

export function createCloseGuards(): CloseGuards {
  let guards: readonly Guard[] = [];
  let open = false;
  let asked: Question | undefined;
  return {
    add: (allows) => {
      const guard = { allows };
      guards = [...guards, guard];
      return () => {
        guards = guards.filter((each) => each !== guard);
        if (asked?.guard === guard) asked = undefined;
      };
    },
    ask: (close) => {
      if (!open || asked !== undefined) return;
      const allowed = new Set<Guard>();
      const askNext = (): void => {
        const guard = guards.find((each) => !allowed.has(each));
        const question = { guard };
        asked = question;
        const answered = (allows: boolean): void => {
          if (guard !== undefined) allowed.add(guard);
          const waiting = guards.filter((each) => !allowed.has(each)).length;
          const after = afterAnswer(asked === question, allows, waiting);
          if (after === "nothing") return;
          if (after === "asks-the-next") return askNext();
          asked = undefined;
          if (after === "closes") close();
        };
        const refused = () => answered(false);
        try {
          const allows = guard === undefined || guard.allows();
          if (typeof allows === "boolean") answered(allows);
          else allows.then(answered, refused);
        } catch (error) {
          refused();
          throw error;
        }
      };
      askNext();
    },
    layerOpened: () => {
      open = true;
      return () => {
        open = false;
        asked = undefined;
      };
    },
  };
}
