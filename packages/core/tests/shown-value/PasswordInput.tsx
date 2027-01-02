import type * as Library from "#/src/index.ts";
import { library } from "#/tests/popover-pages.tsx";
import { type Cases, holding, press } from "#/tests/shown-value-case.ts";

const { PasswordInput } = library;

declare module "#/tests/shown-value-case.ts" {
  interface CasesInTheirOwnFiles {
    readonly PasswordInput: (typeof passwordInputShownValue)["PasswordInput"];
  }
}

export const passwordInputShownValue = {
  PasswordInput: {
    alone: {
      view: holding(false, ({ given, changed }) => (
        <PasswordInput
          aria-label="PasswordInput"
          visible={given()}
          onVisibilityChange={changed}
          visibilityToggleButtonProps={{ "data-testid": "target" }}
        />
      )),
      act: press,
      state: (target) => ({
        pressed: target.getAttribute("aria-pressed"),
        type: target.closest(".osechi-PasswordInput-root")?.querySelector("input")?.type,
      }),
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: Cases };
