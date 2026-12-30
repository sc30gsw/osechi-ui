import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Breadcrumbs, Link } = library;

const linkInItsPath = { drawn: "a", pressable: "nav a", checksOnly: "look" } as const;

export const breadcrumbsTouch: TouchCases = {
  "Link in Breadcrumbs": {
    view: () => (
      <Breadcrumbs>
        <Link href="#home">Home</Link>
      </Breadcrumbs>
    ),
    ...linkInItsPath,
  },
  "plain link in Breadcrumbs": {
    view: () => (
      <Breadcrumbs>
        <a href="#home">Home</a>
      </Breadcrumbs>
    ),
    ...linkInItsPath,
  },
};
