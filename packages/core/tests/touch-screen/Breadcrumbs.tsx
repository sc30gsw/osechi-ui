import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Breadcrumbs, Link } = library;

const link = { drawn: "a", pressable: "a", checksOnly: "look" } as const;

export const breadcrumbsTouch: TouchCases = {
  "Link in Breadcrumbs": {
    view: () => (
      <Breadcrumbs>
        <Link href="#home">Home</Link>
      </Breadcrumbs>
    ),
    ...link,
  },
  "plain link in Breadcrumbs": {
    view: () => (
      <Breadcrumbs>
        <a href="#home">Home</a>
      </Breadcrumbs>
    ),
    ...link,
  },
};
