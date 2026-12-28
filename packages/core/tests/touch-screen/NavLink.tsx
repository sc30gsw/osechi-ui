import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { NavLink } = library;

export const navLinkTouch: TouchCases = {
  "NavLink with nested links": {
    view: () => <NavLink label="Reports">Nested links</NavLink>,
  },
  "NavLink that is active": {
    view: () => (
      <NavLink active label="Reports">
        Nested links
      </NavLink>
    ),
  },
  "NavLink of the rail variant that is active": {
    view: () => (
      <NavLink active variant="rail" label="Reports">
        Nested links
      </NavLink>
    ),
  },
};
