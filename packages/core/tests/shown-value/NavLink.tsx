import type * as Library from "#/src/index.ts";
import { library } from "#/tests/popover-pages.tsx";
import { attribute, type Cases, holding, press } from "#/tests/shown-value-case.ts";

const { NavLink } = library;

declare module "#/tests/shown-value-case.ts" {
  interface CasesInTheirOwnFiles {
    readonly NavLink: (typeof navLinkShownValue)["NavLink"];
  }
}

export const navLinkShownValue = {
  NavLink: {
    "with nested links": {
      view: holding(false, ({ given, changed }) => (
        <NavLink data-testid="target" label="Reports" opened={given()} onChange={changed}>
          <NavLink href="#monthly" label="Monthly" />
        </NavLink>
      )),
      act: press,
      state: attribute("aria-expanded"),
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: Cases };
