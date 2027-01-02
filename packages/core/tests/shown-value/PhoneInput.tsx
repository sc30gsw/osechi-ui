import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { library } from "#/tests/popover-pages.tsx";
import { type Cases, holding, valueOf } from "#/tests/shown-value-case.ts";

const { PhoneInput } = library;

declare module "#/tests/shown-value-case.ts" {
  interface CasesInTheirOwnFiles {
    readonly PhoneInput: (typeof phoneInputShownValue)["PhoneInput"];
  }
}

export const phoneInputShownValue = {
  PhoneInput: {
    alone: {
      view: holding("", ({ given, changed }) => (
        <PhoneInput
          aria-label="PhoneInput"
          data-testid="target"
          value={given()}
          onChange={(next) => changed(next)}
        />
      )),
      act: (target, round) => userEvent.fill(target, `+${round}`),
      state: valueOf,
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: Cases };
