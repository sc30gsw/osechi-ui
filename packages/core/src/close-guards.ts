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
  let waits = false;
  return {
    add: (allows) => {
      const guard = { allows };
      guards = [...guards, guard];
      return () => {
        guards = guards.filter((each) => each !== guard);
        if (asked?.guard === guard) waits = false;
      };
    },
    ask: (close) => {
      if (!open || waits) return;
      const allowed = new Set<Guard>();
      const unasked = () => guards.filter((each) => !allowed.has(each));
      const askNext = (): void => {
        const [guard] = unasked();
        const question = { guard };
        asked = question;
        waits = true;
        const answered = (allows: boolean): void => {
          if (guard !== undefined) allowed.add(guard);
          const after = afterAnswer(asked === question, allows, unasked().length);
          if (after === "nothing") return;
          if (after === "asks-the-next") return askNext();
          asked = undefined;
          waits = false;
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
        waits = false;
      };
    },
  };
}
