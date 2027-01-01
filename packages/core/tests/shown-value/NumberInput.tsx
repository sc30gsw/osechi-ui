import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { library } from "#/tests/popover-pages.tsx";
import { type Cases, holding, valueOf } from "#/tests/shown-value-case.ts";

const { NumberInput } = library;

declare module "#/tests/shown-value-case.ts" {
  interface CasesInTheirOwnFiles {
    readonly NumberInput: (typeof numberInputShownValue)["NumberInput"];
  }
}

export const numberInputShownValue = {
  NumberInput: {
    alone: {
      view: holding<number | string>("", ({ given, changed }) => (
        <NumberInput
          aria-label="NumberInput"
          data-testid="target"
          value={given()}
          onChange={changed}
        />
      )),
      act: (target, round) => userEvent.fill(target, `${round}`),
      state: valueOf,
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: Cases };
