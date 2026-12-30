import { expect } from "vite-plus/test";
import { computed, radiusLengths, staticOf, testColours, unbuilt } from "#/spec/fixtures.ts";
import type {
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { memberSuite, onMember, outsideItsRoot, rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "component",
    "name",
    "secondaryText",
    "tertiaryText",
    "quaternaryText",
    "avatar",
    "presence",
    "labels",
    "presenceOnly",
    "size",
    "textPosition",
    "textAlignment",
    "radius",
    "children",
  ],
  parts: ["root", "avatarWrapper", "body", "avatar", "presence", "text"],
  variables: [
    "--persona-gap",
    "--persona-line-height",
    "--persona-presence-size",
    "--persona-radius",
    "--persona-primary-fz",
    "--persona-secondary-fz",
    "--persona-presence-offset",
    "--persona-presence-color",
    "--persona-presence-ring-color",
  ],
  exports: ["Persona", "Persona.Avatar", "Persona.Presence", "Persona.Text"],
} as const satisfies Reference;

type PersonaEntry = FunctionEntry<typeof reference>;

const { olive, salmon } = testColours;

const ada = "Ada Lovelace";
const photo = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const persona = (props: Props = {}): Node<"Persona"> => unbuilt("Persona", { name: ada, ...props });

const composed = (children: Fixture["children"], props: Props = {}): Fixture =>
  unbuilt("Persona", props, children);

const avatar = (props: Props = {}, children?: string) => unbuilt("PersonaAvatar", props, children);
const presence = (props: Props = { presence: "available" }) => unbuilt("PersonaPresence", props);
const text = (children: string, props: Props = {}) => unbuilt("PersonaText", props, children);

const avatars = { of: "Avatar", part: "root" } as const;
const placeholders = { of: "Avatar", part: "placeholder" } as const;
const badges = { of: "PersonaPresence", part: "root" } as const;
const lines = { of: "PersonaText", part: "root" } as const;
const wrapper = { part: "avatarWrapper" } as const;
const body = { part: "body" } as const;

const wordsOf = ({ all }: Rendered) => all(lines).map((line) => line.textContent);

const levelsOf = ({ all }: Rendered) =>
  all(lines).map((line) => [line.dataset["level"], line.textContent]);

const said = ({ all }: Rendered) =>
  all({ of: "VisuallyHidden", part: "root" }).map((each) => each.textContent);

const boxOf = (element: Element) => element.getBoundingClientRect();

const middleOf = (element: Element) => {
  const { left, top, width, height } = boxOf(element);
  return { x: left + width / 2, y: top + height / 2 };
};

const placeOf = ({ at }: Rendered) => {
  const picture = boxOf(at(wrapper));
  const words = boxOf(at(body));
  if (picture.right <= words.left) return "text after";
  if (words.right <= picture.left) return "text before";
  return picture.bottom <= words.top ? "text below" : "over one another";
};

const statuses = {
  available: ["filled", "Available", 0],
  away: ["filled", "Away", 0],
  busy: ["filled", "Busy", 0],
  "do-not-disturb": ["filled", "Do not disturb", 1],
  offline: ["outline", "Offline", 0],
  "out-of-office": ["outline", "Out of office", 1],
  blocked: ["outline", "Blocked", 1],
  unknown: ["outline", "Unknown", 0],
} as const;

const textEntries: PersonaEntry[] = [
  {
    id: "Persona.text.lines",
    says: "name and secondaryText are lines of level 1 and 2, and an empty one is left out",
    about: "prop secondaryText",
    fixture: persona({ secondaryText: "Mathematician" }),
    assert: (rendered) => {
      expect(levelsOf(rendered), "two lines").toEqual([
        ["1", ada],
        ["2", "Mathematician"],
      ]);
      rendered.update({ secondaryText: "" });
      expect(levelsOf(rendered), "an empty one").toEqual([["1", ada]]);
    },
    status: "holds",
  },
  ...(
    [
      ["tertiaryText", "3"],
      ["quaternaryText", "4"],
    ] as const
  ).map(([prop, level]): PersonaEntry => ({
    id: `Persona.text.${prop}`,
    says: `${prop} is a line of level ${level} under the others, and is left out when it is empty`,
    about: `prop ${prop}`,
    fixture: persona({ secondaryText: "Mathematician", [prop]: "London" }),
    assert: (rendered) => {
      expect(levelsOf(rendered).slice(2), "given").toEqual([[level, "London"]]);
      for (const empty of ["", false, null]) {
        rendered.update({ [prop]: empty });
        expect(levelsOf(rendered).length, String(empty)).toBe(2);
      }
    },
    status: "holds",
  })),
  {
    id: "Persona.name.blank",
    says: "a name of spaces alone is no line, and leaves the avatar its icon and no colour of a name",
    about: "prop name",
    fixture: persona({ name: "  ", secondaryText: "Guest" }),
    assert: (rendered) => {
      expect(wordsOf(rendered), "lines").toEqual(["Guest"]);
      expect(rendered.at(placeholders).querySelector("svg"), "the icon").not.toBeNull();
      const plain = computed(rendered.at(placeholders), "background-color");
      rendered.update({ name: ada });
      expect(rendered.at(placeholders).textContent, "initials").toBe("AL");
      expect(computed(rendered.at(placeholders), "background-color")).not.toBe(plain);
    },
    status: "holds",
  },
  {
    id: "Persona.text.no-body",
    says: "with no line there is no body",
    about: "part body",
    fixture: persona({ name: undefined }),
    assert: ({ all }) => {
      expect(all(body).length, "bodies").toBe(0);
      expect(all(wrapper).length, "avatars").toBe(1);
    },
    status: "holds",
  },
  {
    id: "Persona.text.title",
    says: "a line of plain text has the text as its title, a given title wins, and a line of elements has none",
    about: "export Persona.Text",
    fixture: composed([
      text(ada),
      text(ada, { title: "Countess" }),
      unbuilt("PersonaText", {}, [unbuilt("Box", { component: "b" }, "Remote")]),
    ]),
    assert: ({ all }) => {
      expect(all(lines).map((line) => line.getAttribute("title"))).toEqual([ada, "Countess", null]);
    },
    status: "holds",
  },
  {
    id: "Persona.text.cut",
    says: "a line longer than the room is cut with an ellipsis and does not widen the Persona",
    about: "part text",
    fixture: unbuilt("Box", { w: 160 }, [persona({ name: "A name far longer than the room" })]),
    assert: ({ at, root }) => {
      const line = at(lines);
      expect(line.scrollWidth, "the text").toBeGreaterThan(line.clientWidth);
      expect(computed(line, "text-overflow")).toBe("ellipsis");
      expect(boxOf(line).right, "its end").toBeLessThanOrEqual(boxOf(root).right);
    },
    status: "holds",
  },
  {
    id: "Persona.text.position",
    says: "textPosition puts the text after, before or below the avatar, and the text comes first in the document each time",
    about: "prop textPosition",
    fixture: persona(),
    assert: (rendered) => {
      for (const [textPosition, place] of [
        ["after", "text after"],
        ["before", "text before"],
        ["below", "text below"],
      ] as const) {
        rendered.update({ textPosition });
        expect(placeOf(rendered), textPosition).toBe(place);
        expect(rendered.root.getAttribute("data-text-position")).toBe(textPosition);
        expect(rendered.root.firstElementChild, "first").toBe(rendered.at(body));
      }
    },
    status: "holds",
  },
  {
    id: "Persona.text.alignment",
    says: "textAlignment center puts the middles of the lines on one line, and below the avatar the avatar's too",
    about: "prop textAlignment",
    fixture: persona({ secondaryText: "Mathematician and writer", textPosition: "below" }),
    assert: (rendered) => {
      const starts = () =>
        [rendered.at(wrapper), ...rendered.all(lines)].map((each) => Math.round(boxOf(each).left));
      const middles = () =>
        [rendered.at(wrapper), ...rendered.all(lines)].map((each) => Math.round(middleOf(each).x));
      expect(new Set(starts()).size, "starts").toBe(1);
      rendered.update({ textAlignment: "center" });
      const [first = 0, ...others] = middles();
      for (const middle of others) expect(Math.abs(middle - first), "middles").toBeLessThan(2);
    },
    status: "holds",
  },
];

const avatarEntries: PersonaEntry[] = [
  {
    id: "Persona.avatar.initials",
    says: "the avatar shows the initials of name in the colour the name gives, and is hidden from assistive technology",
    about: "prop name",
    fixture: unbuilt("Box", {}, [persona(), unbuilt("Avatar", { name: ada, color: "initials" })]),
    assert: ({ at, all }) => {
      expect(at(placeholders).textContent).toBe("AL");
      const [inside, alone] = all(placeholders).map((each) => computed(each, "background-color"));
      expect(inside, "its colour").toBe(alone);
      expect(at(avatars).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      expect(at(placeholders).title, "title").toBe("");
    },
    status: "holds",
  },
  {
    id: "Persona.avatar.props",
    says: "avatar takes the props of an Avatar, and one with an alt is not hidden",
    about: "prop avatar",
    fixture: persona({ avatar: { src: photo } }),
    assert: ({ root, at, update }) => {
      const picture = () => root.querySelector("img");
      expect(picture()?.getAttribute("src"), "src").toBe(photo);
      expect(picture()?.getAttribute("alt"), "alt").toBe("");
      update({ avatar: { src: photo, alt: "A portrait", size: 60 } });
      expect(picture()?.getAttribute("alt"), "a given alt").toBe("A portrait");
      expect(at(avatars).hasAttribute("aria-hidden"), "aria-hidden").toBe(false);
      expect(computed(at(avatars), "width"), "size").toBe("60px");
    },
    status: "holds",
  },
  {
    id: "Persona.avatar.element",
    says: "avatar takes an element or text to show in place of the Avatar, and an empty one leaves the Avatar",
    about: "prop avatar",
    fixture: persona({ avatar: "JD", presence: "busy" }),
    assert: ({ at, all, update }) => {
      expect(at(wrapper).firstChild?.textContent, "text").toBe("JD");
      expect(all(avatars).length, "avatars").toBe(0);
      for (const avatarGiven of ["", false, null]) {
        update({ avatar: avatarGiven });
        expect(at(placeholders).textContent, String(avatarGiven)).toBe("AL");
        expect(at(wrapper).contains(at(badges)), "the badge").toBe(true);
      }
    },
    status: "holds",
  },
  {
    id: "Persona.size.lengths",
    says: "size sets the avatar, the badge, the gap and the text together, and md is the one unless given",
    about: "prop size",
    fixture: persona({ secondaryText: "Mathematician", presence: "available" }),
    assert: (rendered) => {
      const { root, at, all, update } = rendered;
      const lengths = () => [
        computed(at(avatars), "width"),
        computed(at(badges), "width"),
        computed(root, "column-gap"),
        ...all(lines).map((line) => computed(line, "font-size")),
      ];
      const medium = ["40px", "12px", "12px", "16px", "14px"];
      expect(lengths(), "unset").toEqual(medium);
      for (const [size, expected] of [
        ["xs", ["24px", "8px", "8px", "12px", "12px"]],
        ["sm", ["32px", "10px", "10px", "14px", "12px"]],
        ["md", medium],
        ["lg", ["48px", "14px", "14px", "18px", "16px"]],
        ["xl", ["56px", "16px", "16px", "20px", "18px"]],
      ] as const) {
        update({ size });
        expect(lengths(), size).toEqual(expected);
      }
    },
    status: "holds",
  },
  {
    id: "Persona.size.theme-scale",
    says: "a theme's scale scales the badge, the gap and the text with the avatar",
    about: "prop size",
    fixture: {
      ...persona({ presence: "available", size: "md" }),
      provider: { props: { theme: { scale: 2 } } },
    },
    assert: ({ root, at }) => {
      expect(
        [
          computed(at(avatars), "width"),
          computed(at(badges), "width"),
          computed(root, "column-gap"),
          computed(at(lines), "font-size"),
        ],
        "at a scale of 2",
      ).toEqual(["80px", "24px", "24px", "32px"]);
    },
    status: "holds",
  },
  {
    id: "Persona.radius.avatar",
    says: "radius sets the corners of the avatar by each key of the scale, a number and a length, and it is round unless given",
    about: "prop radius",
    fixture: persona(),
    assert: ({ at, update }) => {
      expect(computed(at(avatars), "border-top-left-radius"), "unset").toBe("9999px");
      for (const [radius, length] of [
        ...Object.entries(radiusLengths),
        [3, "3px"],
        ["0.5rem", "8px"],
      ] as const) {
        update({ radius });
        expect(computed(at(avatars), "border-top-left-radius"), String(radius)).toBe(length);
      }
    },
    status: "holds",
  },
  {
    id: "Persona.presence.on-the-edge",
    says: "the middle of the badge lies on the edge of the avatar at its lower end corner, whatever the radius, and at the other side in a right-to-left page",
    about: "variable --persona-presence-offset",
    fixture: persona({ presence: "available", size: "xl" }),
    assert: ({ root, at, update }) => {
      const inwards = () => {
        const edge = boxOf(at(avatars));
        const middle = middleOf(at(badges));
        return [edge.right - middle.x, edge.bottom - middle.y];
      };
      for (const [radius, distance] of [
        [undefined, 56 * 0.146],
        [28, 56 * 0.146],
        [12, 12 * 0.293],
        [0, 0],
      ] as const) {
        update({ radius });
        for (const each of inwards()) expect(each, `radius ${radius}`).toBeCloseTo(distance, 0);
      }
      root.dir = "rtl";
      expect(middleOf(at(badges)).x - boxOf(at(avatars)).left, "from the left").toBeCloseTo(0, 0);
      root.removeAttribute("dir");
    },
    status: "holds",
  },
  {
    id: "Persona.presence.edge-of-its-avatar",
    says: "the badge lies on the edge of the avatar where the radius is given to Persona.Avatar",
    about: "variable --persona-presence-offset",
    fixture: composed([avatar({ name: ada, radius: 0 }), presence()], { size: "xl" }),
    assert: ({ at, update }) => {
      const inwards = () => boxOf(at(avatars)).right - middleOf(at(badges)).x;
      expect(inwards(), "its own").toBeCloseTo(0, 0);
      update({ radius: undefined }, 1);
      expect(inwards(), "round").toBeCloseTo(56 * 0.146, 0);
    },
    status: "holds",
  },
  ...(["PersonaAvatar", "Avatar"] as const).map((name): PersonaEntry => ({
    id: `Persona.presence.edge-by-the-theme-of-${name}`,
    says: `the badge lies on the edge of the avatar where a theme gives ${name} its radius`,
    about: "variable --persona-presence-offset",
    fixture: {
      ...persona({ presence: "available", size: "xl" }),
      provider: { props: { theme: { components: { [name]: { defaultProps: { radius: 0 } } } } } },
    },
    assert: ({ at }) => {
      expect(boxOf(at(avatars)).right - middleOf(at(badges)).x).toBeCloseTo(0, 0);
    },
    status: "holds",
  })),
  {
    id: "Persona.presence.in-a-tooltip",
    says: "a Persona.Presence inside a Tooltip is on the avatar and keeps its words",
    about: "export Persona.Presence",
    fixture: composed([
      avatar({ name: ada }),
      unbuilt("Tooltip", { label: "In a meeting" }, [presence({ presence: "busy" })]),
      text(ada),
    ]),
    assert: (rendered) => {
      expect(rendered.at(wrapper).contains(rendered.at(badges)), "on the avatar").toBe(true);
      expect(said(rendered), "words").toEqual(["Busy"]);
      expect([...rendered.at(body).children].map((each) => each.textContent)).toEqual([ada]);
    },
    status: "holds",
  },
  {
    id: "Persona.children.badge-alone",
    says: "a Persona.Presence with no Persona.Avatar stands before the text, and after it with textPosition before",
    about: "export Persona.Presence",
    fixture: composed([presence(), text(ada)]),
    assert: ({ at, update }) => {
      expect(boxOf(at(badges)).right, "before").toBeLessThan(boxOf(at(lines)).left);
      update({ textPosition: "before" });
      expect(boxOf(at(badges)).left, "after").toBeGreaterThan(boxOf(at(lines)).right);
    },
    status: "holds",
  },
  {
    id: "Persona.children.no-empty-body",
    says: "a Persona whose only child is an avatar in a Tooltip has no body",
    about: "part body",
    fixture: composed([
      unbuilt("Tooltip", { label: ada, defaultOpened: true }, [avatar({ name: ada })]),
    ]),
    assert: ({ at, all }) => {
      expect(at(wrapper).contains(at(avatars)), "the avatar").toBe(true);
      expect(all(body).length, "bodies").toBe(0);
    },
    status: "holds",
  },
  {
    id: "Persona.children.tooltip-in-place",
    says: "an open Tooltip drawn beside its avatar, not in a portal, is no text of the Persona",
    about: "part body",
    fixture: composed([
      unbuilt("Tooltip", { label: ada, defaultOpened: true, withinPortal: false }, [
        avatar({ name: ada }),
      ]),
    ]),
    assert: ({ at, all }) => {
      expect(at(wrapper).contains(at(avatars)), "the avatar").toBe(true);
      expect(all(body).length, "bodies").toBe(0);
    },
    status: "holds",
  },
  {
    id: "Persona.labels.undefined",
    says: "a word that is undefined leaves the one of the Persona or the theme",
    about: "prop labels",
    fixture: composed([presence({ presence: "available", labels: { available: undefined } })], {
      labels: { available: "Free" },
    }),
    assert: (rendered) => {
      expect(said(rendered)).toEqual(["Free"]);
    },
    status: "holds",
  },
  {
    id: "Persona.avatar.told",
    says: "attributes gives the avatar an aria-hidden of its own",
    about: "part avatar",
    fixture: persona({ attributes: { avatar: { "aria-hidden": "false" } } }),
    assert: ({ at }) => {
      expect(at(avatars).getAttribute("aria-hidden")).toBe("false");
    },
    status: "holds",
  },
  ...(
    [
      ["--persona-gap", "20px", ({ root }) => computed(root, "column-gap")],
      ["--persona-presence-size", "20px", ({ at }) => computed(at(badges), "width")],
      ["--persona-primary-fz", "20px", ({ at }) => computed(at(lines), "font-size")],
      ["--persona-secondary-fz", "20px", ({ all }) => computed(all(lines)[1], "font-size")],
      ["--persona-line-height", "20px", ({ at }) => computed(at(lines), "line-height")],
    ] as const satisfies readonly (readonly [string, string, (rendered: Rendered) => string])[]
  ).map(([variable, length, drawn]): PersonaEntry => ({
    id: `Persona.vars.${variable.slice(2)}`,
    says: `${variable} given through vars reaches what it draws, with a size given too`,
    about: `variable ${variable}`,
    fixture: persona({
      secondaryText: "Mathematician",
      presence: "available",
      size: "xs",
      vars: () => ({ root: { [variable]: length } }),
    }),
    assert: (rendered) => {
      expect(drawn(rendered)).toBe(length);
    },
    status: "holds",
  })),
  {
    id: "Persona.vars.persona-radius",
    says: "the badge follows the corner that --persona-radius given through vars names",
    about: "variable --persona-radius",
    fixture: persona({
      presence: "available",
      size: "xl",
      vars: () => ({ root: { "--persona-radius": "0px" } }),
    }),
    assert: ({ at }) => {
      expect(boxOf(at(avatars)).right - middleOf(at(badges)).x).toBeCloseTo(0, 0);
    },
    status: "holds",
  },
  {
    id: "Persona.presence.offset-given",
    says: "vars moves the badge by --persona-presence-offset",
    about: "variable --persona-presence-offset",
    fixture: persona({
      presence: "available",
      vars: () => ({ root: { "--persona-presence-offset": "10px" } }),
    }),
    assert: ({ at }) => {
      expect(boxOf(at(avatars)).right - middleOf(at(badges)).x).toBeCloseTo(10, 0);
    },
    status: "holds",
  },
];

const presenceEntries: PersonaEntry[] = [
  {
    id: "Persona.presence.statuses",
    says: "each status has a filled or an outlined badge, a mark on some, and words for a screen reader, and a status it does not know is unknown",
    about: "prop presence",
    fixture: persona(),
    assert: (rendered) => {
      const { at, all, update } = rendered;
      expect(all(badges).length, "unset").toBe(0);
      for (const [status, [variant, label, marks]] of Object.entries(statuses)) {
        update({ presence: status });
        const badge = at(badges);
        expect([badge.dataset["status"], badge.dataset["variant"]], status).toEqual([
          status,
          variant,
        ]);
        expect(said(rendered), `words of ${status}`).toEqual([label]);
        expect(badge.querySelectorAll("svg").length, `marks of ${status}`).toBe(marks);
        expect(badge.getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      }
      update({ presence: "gone-fishing" });
      expect(at(badges).dataset["status"], "a status it does not know").toBe("unknown");
      update({ presence: "none" });
      expect(all(badges).length + said(rendered).length, "none").toBe(0);
    },
    status: "holds",
  },
  {
    id: "Persona.presence.out-of-office",
    says: "outOfOffice outlines the badge, keeps the colour of the status, and adds its words after the status's",
    about: "prop presence",
    fixture: persona({ presence: "available" }),
    assert: (rendered) => {
      const { at, update } = rendered;
      const filled = computed(at(badges), "background-color");
      update({ presence: { status: "available", outOfOffice: true } });
      expect(at(badges).dataset["variant"], "variant").toBe("outline");
      expect(computed(at(badges), "color"), "colour").toBe(filled);
      expect(said(rendered), "words").toEqual(["Available, out of office"]);
      update({ presence: { status: "out-of-office", outOfOffice: true } });
      expect(said(rendered), "said once").toEqual(["Out of office"]);
    },
    status: "holds",
  },
  {
    id: "Persona.presence.processing",
    says: "processing sends rings out from the badge",
    about: "prop presence",
    fixture: persona({ presence: { status: "available" } }),
    assert: ({ at, update }) => {
      const ring = () => getComputedStyle(at(badges), "::after");
      expect(ring().content, "without").toBe("none");
      update({ presence: { status: "available", processing: true } });
      expect(ring().content, "with").toBe('""');
      expect(ring().animationName, "the animation").not.toBe("none");
      expect(ring().animationIterationCount).toBe("infinite");
    },
    status: "holds",
  },
  {
    id: "Persona.presence.processing-still",
    says: "the rings stand still for a user who asks for reduced motion",
    about: "prop presence",
    media: { reducedMotion: true },
    fixture: persona({ presence: { status: "available", processing: true } }),
    assert: ({ at }) => {
      expect(getComputedStyle(at(badges), "::after").animationName).toBe("none");
    },
    status: "holds",
  },
  {
    id: "Persona.labels.words",
    says: "labels gives the words of a status and of outOfOffice, the rest stay English, and an empty one says nothing",
    about: "prop labels",
    fixture: persona({
      presence: { status: "available", outOfOffice: true },
      labels: { available: "Free", outOfOffice: "travelling" },
    }),
    assert: (rendered) => {
      expect(said(rendered), "both").toEqual(["Free, travelling"]);
      rendered.update({ labels: { available: "" } });
      expect(said(rendered), "an empty status").toEqual(["out of office"]);
      rendered.update({ labels: { outOfOffice: "" } });
      expect(said(rendered), "an empty outOfOffice").toEqual(["Available"]);
      rendered.update({ labels: { available: "", outOfOffice: "" } });
      expect(said(rendered), "both empty").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Persona.labels.order",
    says: "the labels of Persona.Presence win over the Persona's, which win over a theme's for PersonaPresence, word by word",
    about: "prop labels",
    fixture: {
      ...composed([presence({ presence: "available", labels: { available: "Own" } })], {
        labels: { available: "Outer", away: "Outer" },
      }),
      provider: {
        props: {
          theme: {
            components: {
              PersonaPresence: {
                defaultProps: { labels: { available: "Theme", away: "Theme", busy: "Theme" } },
              },
            },
          },
        },
      },
    },
    assert: (rendered) => {
      expect(said(rendered), "own").toEqual(["Own"]);
      rendered.update({ presence: "away" }, 1);
      expect(said(rendered), "the Persona's").toEqual(["Outer"]);
      rendered.update({ presence: "busy" }, 1);
      expect(said(rendered), "the theme's").toEqual(["Theme"]);
    },
    status: "holds",
  },
  {
    id: "Persona.presence.colour-given",
    says: "vars gives the badge its colour",
    about: "variable --persona-presence-color",
    fixture: persona({
      presence: "available",
      vars: () => ({ presence: { "--persona-presence-color": olive } }),
    }),
    assert: ({ at }) => {
      expect(computed(at(badges), "background-color")).toBe(olive);
    },
    status: "holds",
  },
  {
    id: "Persona.presence.ring-colour-given",
    says: "vars gives the line around the badge its colour",
    about: "variable --persona-presence-ring-color",
    fixture: persona({
      presence: "available",
      vars: () => ({ presence: { "--persona-presence-ring-color": salmon } }),
    }),
    assert: ({ at }) => {
      expect(computed(at(badges), "box-shadow")).toBe(`${salmon} 0px 0px 0px 2px`);
    },
    status: "holds",
  },
  {
    id: "Persona.presence.only",
    says: "presenceOnly leaves the avatar out and puts the badge beside the middle of the first line, on the side textPosition says",
    about: "prop presenceOnly",
    fixture: persona({
      presence: "available",
      presenceOnly: true,
      secondaryText: "Mathematician",
    }),
    assert: ({ root, at, all, update }) => {
      expect(all(avatars).length + all(wrapper).length, "avatars").toBe(0);
      expect(at(badges).parentElement, "the badge's parent").toBe(root);
      const [first] = all(lines);
      if (first === undefined) throw new Error("The Persona has no line.");
      expect(middleOf(at(badges)).y, "height").toBeCloseTo(middleOf(first).y, 0);
      expect(boxOf(at(badges)).right, "before the text").toBeLessThan(boxOf(first).left);
      update({ textPosition: "before" });
      expect(boxOf(at(badges)).left, "after the text").toBeGreaterThan(boxOf(first).right);
      update({ presenceOnly: false });
      expect(all(avatars).length, "avatars again").toBe(1);
      expect(at(wrapper).contains(at(badges)), "the badge on it").toBe(true);
    },
    status: "holds",
  },
];

const composedEntries: PersonaEntry[] = [
  {
    id: "Persona.children.places",
    says: "Persona.Avatar and Persona.Presence go to their places from anywhere among the children, and the others are the body",
    about: "prop children",
    fixture: composed([
      presence(),
      text(ada),
      avatar({ name: ada }),
      unbuilt("Box", { "data-extra": "" }, "Extra"),
    ]),
    assert: ({ root, at, all }) => {
      expect(at(wrapper).contains(at(avatars)), "the avatar").toBe(true);
      expect(at(wrapper).contains(at(badges)), "the badge").toBe(true);
      expect(
        [...at(body).children].map((each) => each.textContent),
        "the body",
      ).toEqual([ada, "Extra"]);
      expect([...root.children], "the root").toEqual([at(body), at(wrapper)]);
      expect(all(lines).length, "lines").toBe(1);
    },
    status: "holds",
  },
  {
    id: "Persona.children.last-wins",
    says: "of two Persona.Avatar or Persona.Presence the last shows",
    about: "prop children",
    fixture: composed([
      avatar({}, "one"),
      presence({ presence: "busy" }),
      avatar({}, "two"),
      presence({ presence: "away" }),
    ]),
    assert: (rendered) => {
      expect(rendered.all(placeholders).map((each) => each.textContent)).toEqual(["two"]);
      expect(rendered.all(badges).map((each) => each.dataset["status"])).toEqual(["away"]);
      expect(said(rendered), "words").toEqual(["Away"]);
    },
    status: "holds",
  },
  {
    id: "Persona.children.replaces-props",
    says: "children take the place of the content the props give, and with no Persona.Avatar there is no avatar",
    about: "prop children",
    fixture: composed([text("Only this")], { name: ada, secondaryText: "No", presence: "busy" }),
    assert: (rendered) => {
      expect(wordsOf(rendered), "lines").toEqual(["Only this"]);
      expect(rendered.all(avatars).length + rendered.all(badges).length, "others").toBe(0);
    },
    status: "holds",
  },
  {
    id: "Persona.avatar.inherits",
    says: "Persona.Avatar takes the name, size and radius of the Persona, and its own win",
    about: "export Persona.Avatar",
    fixture: composed([avatar()], { name: ada, size: "xl", radius: 4 }),
    assert: ({ at, update }) => {
      const look = () => [
        at(placeholders).textContent,
        computed(at(avatars), "width"),
        computed(at(avatars), "border-top-left-radius"),
      ];
      expect(look(), "the Persona's").toEqual(["AL", "56px", "4px"]);
      update({ name: "Grace Hopper", size: "xs", radius: 0 }, 1);
      expect(look(), "its own").toEqual(["GH", "24px", "0px"]);
    },
    status: "holds",
  },
  {
    id: "Persona.classes.members",
    says: "the classes and styles the Persona gives avatar, presence and text reach those parts",
    about: "part avatar",
    fixture: persona({
      presence: "available",
      classes: { avatar: "own-avatar", presence: "own-presence", text: "own-text" },
      styles: { avatar: { opacity: "0.5" } },
    }),
    assert: ({ at }) => {
      expect(at(avatars).classList.contains("own-avatar"), "avatar").toBe(true);
      expect(at(badges).classList.contains("own-presence"), "presence").toBe(true);
      expect(at(lines).classList.contains("own-text"), "text").toBe(true);
      expect(computed(at(avatars), "opacity"), "styles").toBe("0.5");
    },
    status: "holds",
  },
  {
    id: "Persona.statics.members",
    says: "Persona carries PersonaAvatar, PersonaPresence and PersonaText as Persona.Avatar, Persona.Presence and Persona.Text",
    about: "export Persona",
    fixture: persona(),
    assert: ({ exports }) => {
      const carried = ["Avatar", "Presence", "Text"].map((name) =>
        Reflect.get(Object(exports.Persona), name),
      );
      expect(carried).toEqual([
        exports.PersonaAvatar,
        exports.PersonaPresence,
        exports.PersonaText,
      ]);
    },
    status: "holds",
  },
];

const staticClasses: PersonaEntry = {
  id: "Persona.statics.classes",
  says: "Persona.classes maps each part to its stable class",
  about: "export Persona",
  fixture: persona(),
  assert: ({ exports }) => {
    expect(staticOf(exports, "Persona", "classes")).toEqual(
      Object.fromEntries(reference.parts.map((part) => [part, `osechi-Persona-${part}`])),
    );
  },
  status: "holds",
};

const rootEntries: PersonaEntry[] = [
  {
    id: "Persona.component.link",
    says: "a Persona that is a link is named by its lines and then the words of its status",
    about: "prop component",
    fixture: persona({
      component: "a",
      href: "#test-link",
      secondaryText: "Mathematician",
      presence: "available",
    }),
    assert: ({ root, all }) => {
      expect(root.localName).toBe("a");
      expect(computed(root, "text-decoration-line"), "underline").toBe("none");
      const exposed = [...root.querySelectorAll<HTMLElement>("*")].filter(
        (each) => each.children.length === 0 && each.closest('[aria-hidden="true"]') === null,
      );
      expect(exposed.map((each) => each.textContent)).toEqual([ada, "Mathematician", "Available"]);
      expect(all(lines).length).toBe(2);
    },
    status: "holds",
  },
  {
    id: "Persona.component.button",
    says: "a Persona that is a button does not submit a form unless it is given a type, and has none of the browser's look",
    about: "prop component",
    fixture: persona({ component: "button" }),
    assert: ({ root, update }) => {
      expect(root.getAttribute("type"), "unset").toBe("button");
      expect(
        ["background-color", "border-top-width", "padding-top"].map((name) => computed(root, name)),
      ).toEqual(["rgba(0, 0, 0, 0)", "0px", "0px"]);
      update({ type: "submit" });
      expect(root.getAttribute("type"), "given").toBe("submit");
    },
    status: "holds",
  },
  {
    id: "Persona.axe.clean",
    says: "axe finds no violation in a Persona, in a link, with each status and with the badge alone",
    about: "export Persona",
    fixture: unbuilt("Box", {}, [
      persona({ secondaryText: "Mathematician", presence: "available" }),
      persona({ component: "a", href: "#test-link", presence: "do-not-disturb" }),
      persona({ presenceOnly: true, presence: { status: "away", outOfOffice: true } }),
    ]),
    assert: async ({ axe }) => {
      expect(await axe()).toEqual([]);
    },
    status: "holds",
  },
  staticClasses,
];

const outOf = (name: "PersonaAvatar" | "PersonaPresence" | "PersonaText") => name.slice(7);

const memberOf = {
  PersonaAvatar: (props: Props) => avatar({ children: "AL", ...props }),
  PersonaPresence: (props: Props) => presence({ presence: "available", ...props }),
  PersonaText: (props: Props) => text(ada, props),
} as const;

const partsOf = {
  PersonaAvatar: ["root", "placeholder"],
  PersonaPresence: ["root"],
  PersonaText: ["root"],
} as const;

const saidApart: ReadonlySet<string> = new Set([
  "Persona.avatar-statics-classes",
  "Persona.presence-variant-data",
]);

const avatarStaticClasses: PersonaEntry = {
  id: "Persona.avatar-statics.classes",
  says: "PersonaAvatar.classes maps the root, the image and the placeholder to their stable classes",
  about: "export Persona.Avatar",
  fixture: persona(),
  assert: ({ exports }) => {
    expect(staticOf(exports, "PersonaAvatar", "classes")).toEqual(
      Object.fromEntries(
        ["root", "image", "placeholder"].map((part) => [part, `osechi-PersonaAvatar-${part}`]),
      ),
    );
  },
  status: "holds",
};

const members = ["PersonaAvatar", "PersonaPresence", "PersonaText"] as const;

const memberEntries = members.flatMap((name): PersonaEntry[] => {
  const area = outOf(name).toLowerCase();
  return [
    ...memberSuite({
      component: name,
      id: (of) => `Persona.${area}-${of.replace(".", "-")}` as ContractId,
      reference: {
        props: [],
        parts: partsOf[name],
        variables: [],
        exports: [],
        polymorphic: false,
      },
      fixture: (props) => composed([memberOf[name](props)]),
      statuses: {
        ...layoutStatuses,
        ...(name === "PersonaAvatar" ? { variant: "Button 3" } : {}),
        "static classes": "holds",
      },
    })
      .filter(({ id }) => !saidApart.has(id))
      .map((entry) => onMember(name, [name], entry)),
    {
      ...outsideItsRoot(
        name,
        `Persona.${outOf(name)}`,
        "Persona",
        `Persona.${area}-context.outside` as ContractId,
      ),
      about: `export Persona.${outOf(name)}` as PersonaEntry["about"],
    },
  ];
});

export const personaSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Persona",
      reference: { ...reference, parts: ["root", "avatarWrapper", "body", "avatar", "text"] },
      fixture: persona,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }).filter(({ id }) => id !== staticClasses.id),
    ...rootPromises<typeof reference>("Persona", persona),
    ...textEntries,
    ...avatarEntries,
    ...presenceEntries,
    ...composedEntries,
    ...rootEntries,
    ...memberEntries,
    avatarStaticClasses,
  ],
};
