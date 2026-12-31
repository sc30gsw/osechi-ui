import { expect, vi } from "vite-plus/test";
import { fixture, givesBackItsEntry, unbuilt } from "#/spec/fixtures.ts";
import type {
  Children,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  PropsOf,
  Reference,
} from "#/spec/format.ts";

const reference = {
  props: ["target", "reuseTargetNode", "class", "style", "id", "ref", "children", "withinPortal"],
  parts: [],
  variables: [],
  exports: ["Portal", "OptionalPortal"],
  factory: false,
} as const satisfies Reference;

type PortalEntry = FunctionEntry<typeof reference>;

type Themes = NonNullable<NonNullable<PropsOf<"OsechiProvider">["theme"]>["components"]>;

const shared = "[data-osechi-shared-portal-node]";
const own = `[data-portal]:not(${shared})`;

const stand = fixture("Box", { id: "stand" }, "Stand");

const nodes = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];

const texts = (selector: string) => nodes(selector).map((node) => node.textContent);

const portal = (props: Omit<PropsOf<"Portal">, "children">, children: Children = "Content") =>
  fixture("Portal", props, children);

const ownPortal = (props: Omit<PropsOf<"Portal">, "children"> = {}, children?: Children) =>
  portal({ reuseTargetNode: false, ...props }, children);

const nextTask = () => new Promise<void>((done) => setTimeout(done));

async function withElements(
  names: readonly string[],
  check: (elements: readonly HTMLElement[]) => void | Promise<void>,
): Promise<void> {
  const elements = names.map((name) => {
    const element = document.createElement("section");
    element.id = name;
    return element;
  });
  document.documentElement.append(...elements);
  try {
    await check(elements);
  } finally {
    for (const element of elements) element.remove();
  }
}

async function withoutBody(
  check: (giveBack: () => Promise<void>) => void | Promise<void>,
): Promise<void> {
  const { body } = document;
  const giveBack = async () => {
    document.documentElement.append(body);
    await nextTask();
  };
  body.remove();
  try {
    await check(giveBack);
  } finally {
    if (!body.isConnected) await giveBack();
  }
}

const withoutSharedNodesAfter =
  (assert: PortalEntry["assert"]): PortalEntry["assert"] =>
  async (rendered) => {
    try {
      await assert(rendered);
    } finally {
      for (const node of nodes(shared)) node.remove();
    }
  };

function besideEntry(
  id: `Portal.${string}.${string}`,
  about: PortalEntry["about"],
  says: string,
  assert: PortalEntry["assert"],
  decision?: PortalEntry["decision"],
): PortalEntry {
  return {
    id,
    says,
    about,
    fixture: stand,
    assert: withoutSharedNodesAfter(assert),
    status: "holds",
    ...(decision === undefined ? {} : { decision }),
  };
}

const themed = (components: Themes): Pick<Fixture, "provider"> => ({
  provider: { props: { theme: { components } } },
});

export const portalSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    besideEntry(
      "Portal.statics.exported",
      "export Portal",
      "the library exports Portal",
      ({ exports }) => {
        expect(typeof exports.Portal, "Portal").toBe("function");
      },
    ),
    besideEntry(
      "Portal.optional.exported",
      "export OptionalPortal",
      "the library exports OptionalPortal",
      ({ exports }) => {
        expect(typeof exports.OptionalPortal, "OptionalPortal").toBe("function");
      },
    ),
    besideEntry(
      "Portal.statics.extend-with-props",
      "export Portal",
      "Portal.extend gives back the entry it is given, and Portal.withProps gives a Portal whose unset props are the ones it fixes, the caller's winning",
      ({ beside, exports }) => {
        givesBackItsEntry(exports, "Portal");
        const withProps = { reuseTargetNode: false, id: "fixed" };
        beside({ ...portal({}, "Fixed"), withProps });
        beside({ ...portal({ id: "caller" }, "Caller's"), withProps });
        expect(texts(own), "own nodes").toEqual(["Fixed", "Caller's"]);
        expect(texts("#fixed"), "the fixed id").toEqual(["Fixed"]);
        expect(texts("#caller"), "the caller's id").toEqual(["Caller's"]);
      },
      "Q505",
    ),
    besideEntry(
      "Portal.optional.extend-with-props",
      "export OptionalPortal",
      "OptionalPortal.extend gives back the entry it is given, and OptionalPortal.withProps gives an OptionalPortal whose unset props are the ones it fixes, the caller's winning",
      ({ beside, container, exports }) => {
        givesBackItsEntry(exports, "OptionalPortal");
        const withProps = { withinPortal: false };
        beside({ ...fixture("OptionalPortal", {}, "Fixed"), withProps });
        beside({ ...fixture("OptionalPortal", { withinPortal: true }, "Caller's"), withProps });
        expect(container.textContent, "in place").toBe("StandFixed");
        expect(texts(shared), "portaled").toEqual(["Caller's"]);
      },
      "Q505",
    ),
    besideEntry(
      "Portal.theme.defaults",
      "prop reuseTargetNode",
      "a theme's defaultProps of Portal fill the props a Portal is given none of, and the Portal's own win",
      ({ beside }) => {
        const theme = themed({
          Portal: { defaultProps: { reuseTargetNode: false, id: "themed" } },
        });
        beside({ ...portal({}, "Theme's"), ...theme });
        beside({ ...portal({ reuseTargetNode: true }, "Own"), ...theme });
        expect(texts("#themed:not([data-osechi-shared-portal-node])"), "own nodes").toEqual([
          "Theme's",
        ]);
        expect(texts(shared), "the shared node").toEqual(["Own"]);
      },
    ),
    besideEntry(
      "Portal.optional.theme-defaults",
      "prop withinPortal",
      "a theme's defaultProps of OptionalPortal fill the props an OptionalPortal is given none of, and its own win",
      ({ beside, container }) => {
        const theme = themed({ OptionalPortal: { defaultProps: { withinPortal: false } } });
        beside({ ...fixture("OptionalPortal", {}, "Theme's"), ...theme });
        beside({ ...fixture("OptionalPortal", { withinPortal: true }, "Own"), ...theme });
        expect(container.textContent, "in place").toBe("StandTheme's");
        expect(texts(shared), "portaled").toEqual(["Own"]);
      },
      "Q505",
    ),
    {
      id: "Portal.children.in-the-body",
      says: "a Portal renders its children in a node of the body marked data-portal, not where it stands",
      about: "prop children",
      fixture: fixture("Box", {}, [fixture("Portal", {}, "Content")]),
      assert: withoutSharedNodesAfter(({ root }) => {
        expect(root.textContent, "where the Portal stands").toBe("");
        const [node] = nodes("[data-portal]");
        expect(node?.textContent, "the node").toBe("Content");
        expect(node?.parentElement, "its parent").toBe(document.body);
        expect(node?.getAttribute("data-portal"), "data-portal").toBe("true");
      }),
      status: "holds",
    },
    besideEntry(
      "Portal.tree.events",
      "prop children",
      "a click on what a Portal renders reaches the handler of an element around the Portal",
      ({ beside }) => {
        const clicked = vi.fn();
        beside(
          fixture("Box", { onClick: clicked }, [
            ownPortal({}, [fixture("Box", { id: "pressed" }, "Press")]),
          ]),
        );
        nodes("#pressed")[0]?.click();
        expect(clicked, "the handler").toHaveBeenCalledOnce();
      },
    ),
    besideEntry(
      "Portal.tree.context",
      "prop children",
      "what a Portal renders reads the contexts around the Portal",
      ({ beside }) => {
        beside({
          ...ownPortal({}, [fixture("OptionalPortal", {}, "In the test environment")]),
          provider: { props: { env: "test" } },
        });
        expect(texts(own), "the Portal's node").toEqual(["In the test environment"]);
        expect(nodes(shared), "shared nodes").toEqual([]);
      },
    ),
    besideEntry(
      "Portal.ref.node",
      "prop ref",
      "a Portal gives the node its children are rendered in to ref, once",
      ({ beside }) => {
        const ref = vi.fn();
        beside(ownPortal({ ref }));
        expect(texts(own), "the node").toEqual(["Content"]);
        expect(ref.mock.calls, "what ref was given").toEqual([[nodes(own)[0]]]);
      },
    ),
    besideEntry(
      "Portal.reuse.shared",
      "prop reuseTargetNode",
      "Portals given no target share one node of the body marked data-osechi-shared-portal-node, unset or true",
      ({ beside }) => {
        beside(portal({}, "First"));
        beside(portal({ reuseTargetNode: true }, "Second"));
        expect(texts(shared), "the shared nodes").toEqual(["FirstSecond"]);
        expect(nodes(shared)[0]?.parentElement, "its parent").toBe(document.body);
        expect(nodes(own), "nodes of their own").toEqual([]);
      },
    ),
    besideEntry(
      "Portal.reuse.own",
      "prop reuseTargetNode",
      "each Portal given reuseTargetNode false has a node of its own in the body",
      ({ beside }) => {
        for (const text of ["one", "two", "three"]) beside(ownPortal({}, text));
        expect(texts(own), "the nodes").toEqual(["one", "two", "three"]);
        expect(nodes(shared), "shared nodes").toEqual([]);
      },
    ),
    besideEntry(
      "Portal.reuse.adopts",
      "prop reuseTargetNode",
      "a Portal uses a shared node that already stands in the document",
      ({ beside }) => {
        const standing = document.createElement("div");
        standing.setAttribute("data-osechi-shared-portal-node", "true");
        document.body.append(standing);
        beside(portal({}, "Adopted"));
        expect(standing.textContent, "the standing node").toBe("Adopted");
        expect(nodes(shared), "shared nodes").toEqual([standing]);
      },
    ),
    besideEntry(
      "Portal.reuse.takes-no-look",
      "prop reuseTargetNode",
      "the shared node takes no class, style or id of the Portal that makes it, nor of a later one",
      ({ beside }) => {
        const look = { class: "given", style: { color: "red" }, id: "given" };
        beside(portal(look, "First"));
        beside(portal(look, "Second"));
        expect(
          nodes(shared).map((node) => node.outerHTML),
          "the shared nodes",
        ).toEqual([
          '<div data-portal="true" data-osechi-shared-portal-node="true">FirstSecond</div>',
        ]);
      },
    ),
    besideEntry(
      "Portal.reuse.made-again",
      "prop reuseTargetNode",
      "a Portal makes a new shared node when the one before it was taken out of the document",
      ({ beside }) => {
        beside(portal({}, "Before"));
        const [before] = nodes(shared);
        before?.remove();
        beside(portal({}, "After"));
        expect(texts(shared), "the shared node").toEqual(["After"]);
        expect(nodes(shared)[0], "the new node").not.toBe(before);
      },
    ),
    besideEntry(
      "Portal.reuse.changes",
      "prop reuseTargetNode",
      "a Portal moves its children between the shared node and one of its own when reuseTargetNode changes, and leaves them where they are while a target is given",
      ({ beside }) => {
        const { update } = beside(portal({}));
        update({ reuseTargetNode: false });
        expect([texts(shared), texts(own)], "after false").toEqual([[""], ["Content"]]);
        update({ reuseTargetNode: true });
        expect([texts(shared), texts(own)], "after true").toEqual([["Content"], []]);
        update({ target: "[[" });
        const [node] = nodes(own);
        update({ reuseTargetNode: false });
        expect(nodes(own), "with a target").toEqual([node]);
      },
      "Q504",
    ),
    besideEntry(
      "Portal.target.element",
      "prop target",
      "a Portal given an element as target renders its children in it and makes no node",
      ({ beside }) =>
        withElements(["given"], ([given]) => {
          beside(portal({ target: given }));
          expect(given?.textContent, "the element").toBe("Content");
          expect(nodes("[data-portal]"), "nodes made").toEqual([]);
        }),
    ),
    besideEntry(
      "Portal.target.selector",
      "prop target",
      "a Portal given a selector as target renders its children in the first element that matches",
      ({ beside }) =>
        withElements(["first", "second"], ([first, second]) => {
          beside(portal({ target: "#second, #first" }));
          expect(first?.textContent, "the first match").toBe("Content");
          expect(second?.textContent, "the second match").toBe("");
        }),
    ),
    besideEntry(
      "Portal.target.no-match",
      "prop target",
      "a Portal whose selector matches nothing renders nothing, makes no node and calls no ref, and one moved to such a selector takes its children out of the document",
      ({ beside }) =>
        withElements(["given"], ([given]) => {
          const ref = vi.fn();
          beside(portal({ target: "#no-such-element", ref }, [fixture("Box", { id: "child" })]));
          expect(nodes("[data-portal]"), "nodes made").toEqual([]);
          expect(nodes("#child"), "its child").toEqual([]);
          expect(ref, "ref").not.toHaveBeenCalled();
          const moved = beside(portal({ target: given }));
          moved.update({ target: "#no-such-element" });
          expect(given?.textContent, "the target before").toBe("");
          expect(nodes("[data-portal]"), "nodes made after the move").toEqual([]);
        }),
      "Q504",
    ),
    besideEntry(
      "Portal.target.matches-later",
      "prop target",
      "a Portal whose selector matched nothing renders nothing when an element that matches comes later, until its target changes",
      async ({ beside }) => {
        const ref = vi.fn();
        const { update } = beside(portal({ target: "#later", ref }));
        await withElements(["later"], async ([later]) => {
          await nextTask();
          expect(later?.textContent, "the element that came later").toBe("");
          update({ target: "section#later" });
          expect(later?.textContent, "the element once target changes").toBe("Content");
          expect(ref.mock.calls, "what ref was given").toEqual([[later]]);
        });
      },
      "Q504",
    ),
    besideEntry(
      "Portal.body.no-match",
      "prop target",
      "a Portal whose selector matches nothing does not wait for the body, so it stays out of an element that matches in a body that comes later",
      ({ beside, container }) =>
        withoutBody(async (giveBack) => {
          const target = document.createElement("section");
          target.id = "in-the-body";
          container.append(target);
          beside(portal({ target: "#in-the-body" }));
          await giveBack();
          expect(target.isConnected, "the element is in the document").toBe(true);
          expect(target.textContent, "the element").toBe("");
          expect(nodes("[data-portal]"), "nodes made").toEqual([]);
        }),
      "Q504",
    ),
    besideEntry(
      "Portal.target.invalid",
      "prop target",
      "a Portal given a string that is no selector renders its children in a node of its own in the body",
      ({ beside }) => {
        beside(portal({ target: "[[" }));
        expect(texts(own), "its node").toEqual(["Content"]);
      },
      "Q504",
    ),
    besideEntry(
      "Portal.target.empty",
      "prop target",
      "a Portal given an empty string as target uses the shared node, as one given no target does",
      ({ beside }) => {
        beside(portal({ target: "" }));
        expect(texts(shared), "the shared node").toEqual(["Content"]);
        expect(nodes(own), "nodes of its own").toEqual([]);
      },
    ),
    besideEntry(
      "Portal.target.other-document",
      "prop target",
      "a Portal given an element of a frame's document renders its children there",
      ({ beside, container }) => {
        const frame = document.createElement("iframe");
        container.append(frame);
        const target = frame.contentDocument?.body;
        beside(portal({ target }));
        expect(target?.textContent, "the frame's body").toBe("Content");
        expect(nodes("[data-portal]"), "nodes made").toEqual([]);
      },
    ),
    besideEntry(
      "Portal.target.changes",
      "prop target",
      "a Portal whose target changes to another node renders its children again there and gives ref that node",
      ({ beside }) =>
        withElements(["first", "second"], ([first, second]) => {
          const ref = vi.fn();
          const { update } = beside(portal({ target: first, ref }, [fixture("Box", {}, "Moved")]));
          const before = first?.firstElementChild;
          update({ target: second });
          expect(first?.textContent, "the first target").toBe("");
          expect(second?.textContent, "the second target").toBe("Moved");
          expect(second?.firstElementChild, "the child").not.toBe(before);
          expect(ref.mock.calls, "what ref was given").toEqual([[first], [second]]);
        }),
    ),
    besideEntry(
      "Portal.target.same-node",
      "prop target",
      "a Portal whose target changes to a selector of the node it is in keeps its children and calls ref no second time",
      ({ beside }) =>
        withElements(["given"], ([given]) => {
          const ref = vi.fn();
          const { update } = beside(portal({ target: given, ref }, [fixture("Box", {}, "Kept")]));
          const before = given?.firstElementChild;
          update({ target: "#given" });
          expect(given?.firstElementChild, "the child").toBe(before);
          expect(ref, "ref").toHaveBeenCalledOnce();
        }),
      "Q504",
    ),
    besideEntry(
      "Portal.node.class",
      "prop class",
      "a Portal writes its class on the node it creates, split at spaces, tabs and line breaks, and an empty one writes none",
      ({ beside }) => {
        beside(ownPortal({ class: " one  two\tthree\nfour " }));
        beside(ownPortal({ class: "" }));
        expect(
          nodes(own).map((node) => [...node.classList]),
          "classes",
        ).toEqual([["one", "two", "three", "four"], []]);
      },
      "Q504",
    ),
    besideEntry(
      "Portal.node.id",
      "prop id",
      "a Portal writes its id on the node it creates",
      ({ beside }) => {
        beside(ownPortal({ id: "made" }));
        expect(texts("#made[data-portal=true]"), "the node").toEqual(["Content"]);
      },
    ),
    besideEntry(
      "Portal.node.style-object",
      "prop style",
      "a Portal writes a style given as an object on the node it creates, its custom properties too, and leaves out an undefined value",
      ({ beside }) => {
        beside(ownPortal({ style: { color: "red", "--given": "5", "--left-out": undefined } }));
        const style = nodes(own)[0]?.style;
        expect(style?.color, "color").toBe("red");
        expect(style?.getPropertyValue("--given"), "--given").toBe("5");
        expect(style?.getPropertyValue("--left-out"), "--left-out").toBe("");
      },
      "Q504",
    ),
    besideEntry(
      "Portal.node.style-string",
      "prop style",
      "a Portal writes a style given as a string on the node it creates",
      ({ beside }) => {
        beside(ownPortal({ style: "color: blue" }));
        expect(nodes(own)[0]?.style.color, "color").toBe("blue");
      },
    ),
    besideEntry(
      "Portal.node.other-attributes",
      "prop id",
      "a Portal writes no other attribute it is given on the node it creates",
      ({ beside }) => {
        beside(
          unbuilt("Portal", { reuseTargetNode: false, "data-given": "x", title: "x" }, "Content"),
        );
        expect(nodes(own)[0]?.getAttributeNames(), "attributes").toEqual(["data-portal"]);
      },
    ),
    besideEntry(
      "Portal.node.read-once",
      "prop class",
      "a Portal reads class, id and style when it makes a node, so a later change writes nothing on it",
      ({ beside }) => {
        const { update } = beside(ownPortal({ class: "before", id: "before" }));
        update({ class: "after", id: "after", style: { color: "red" } });
        expect(nodes(own)[0]?.outerHTML, "the node").toBe(
          '<div data-portal="true" class="before" id="before">Content</div>',
        );
      },
    ),
    besideEntry(
      "Portal.unmount.own-node",
      "prop reuseTargetNode",
      "a Portal takes the node of its own away with it, also when the body was removed, replaced or no longer holds the node",
      async ({ beside }) => {
        const { body } = document;
        const unmounted = (change: (node: HTMLElement) => void) => {
          const { unmount } = beside(ownPortal());
          const node = nodes(own)[0];
          if (node === undefined) throw new Error("The Portal made no node.");
          try {
            change(node);
            unmount();
            expect(node.parentNode, "the node's parent").toBeNull();
          } finally {
            if (document.body !== body) document.body?.remove();
            if (!body.isConnected) document.documentElement.append(body);
          }
        };
        unmounted(() => undefined);
        unmounted(() => body.remove());
        unmounted(() => body.replaceWith(document.createElement("body")));
        unmounted((node) => document.createElement("body").append(node));
      },
    ),
    besideEntry(
      "Portal.unmount.target-stays",
      "prop target",
      "a Portal leaves its target and the shared node in the document when it goes",
      ({ beside }) =>
        withElements(["given"], ([given]) => {
          const inTarget = beside(portal({ target: given }));
          const inShared = beside(portal({}));
          inTarget.unmount();
          inShared.unmount();
          expect([given?.isConnected, given?.textContent], "the target").toEqual([true, ""]);
          expect(texts(shared), "the shared node").toEqual([""]);
        }),
    ),
    besideEntry(
      "Portal.body.waits",
      "prop reuseTargetNode",
      "a Portal given no target while there is no body renders nothing and calls no ref until there is one",
      async ({ beside }) => {
        for (const reuseTargetNode of [true, false]) {
          const ref = vi.fn();
          await withoutBody(async (giveBack) => {
            const { unmount } = beside(portal({ reuseTargetNode, ref }));
            await nextTask();
            expect(ref, "ref without a body").not.toHaveBeenCalled();
            await giveBack();
            const node = nodes(reuseTargetNode ? shared : own)[0];
            expect(node?.textContent, "the node").toBe("Content");
            expect(node?.parentElement, "its parent").toBe(document.body);
            expect(ref.mock.calls, "what ref was given").toEqual([[node]]);
            unmount();
          });
        }
      },
    ),
    besideEntry(
      "Portal.body.reads-when-made",
      "prop class",
      "a Portal that waited for the body makes its node with the class, id and style it has when the body comes",
      ({ beside }) =>
        withoutBody(async (giveBack) => {
          const { update } = beside(ownPortal({ class: "before", id: "before" }));
          update({ class: "after", id: "after", style: { color: "red" } });
          await giveBack();
          const node = nodes(own)[0];
          expect([node?.className, node?.id, node?.style.color], "the node").toEqual([
            "after",
            "after",
            "red",
          ]);
        }),
      "Q504",
    ),
    besideEntry(
      "Portal.body.shares-one",
      "prop reuseTargetNode",
      "Portals that waited for the body share one node",
      ({ beside }) =>
        withoutBody(async (giveBack) => {
          beside(portal({}, "First"));
          beside(portal({}, "Second"));
          await giveBack();
          expect(texts(shared), "the shared nodes").toEqual(["FirstSecond"]);
        }),
    ),
    besideEntry(
      "Portal.body.unmounted",
      "prop ref",
      "a Portal that goes while it waits for the body makes no node and calls no ref",
      ({ beside }) =>
        withoutBody(async (giveBack) => {
          const ref = vi.fn();
          beside(portal({ ref })).unmount();
          await giveBack();
          expect(ref, "ref").not.toHaveBeenCalled();
          expect(nodes("[data-portal]"), "nodes made").toEqual([]);
        }),
    ),
    besideEntry(
      "Portal.body.explicit-target",
      "prop target",
      "a Portal whose target is an element, or a selector that matches one, renders in it without a body",
      ({ beside }) =>
        withElements(["outside"], ([outside]) =>
          withoutBody(() => {
            for (const target of [outside, "#outside"]) {
              const { unmount } = beside(portal({ target }));
              expect(outside?.textContent, "the target").toBe("Content");
              unmount();
              expect(outside?.isConnected, "the target after it").toBe(true);
            }
          }),
        ),
    ),
    besideEntry(
      "Portal.body.given-a-target",
      "prop target",
      "a Portal that waits for the body and is then given an element renders in it, and a body that comes later changes nothing",
      ({ beside }) =>
        withElements(["outside"], ([outside]) =>
          withoutBody(async (giveBack) => {
            const ref = vi.fn();
            beside(portal({ ref })).update({ target: outside });
            expect(outside?.textContent, "the target").toBe("Content");
            await giveBack();
            expect(ref.mock.calls, "what ref was given").toEqual([[outside]]);
            expect(nodes("[data-portal]"), "nodes made").toEqual([]);
          }),
        ),
    ),
    {
      id: "Portal.optional.within",
      says: "an OptionalPortal renders its children in a Portal unless withinPortal is false, which renders them in place",
      about: "prop withinPortal",
      fixture: fixture("Box", {}, [
        fixture("OptionalPortal", {}, "Unset"),
        fixture("OptionalPortal", { withinPortal: true }, "True"),
        fixture("OptionalPortal", { withinPortal: false }, "In place"),
      ]),
      assert: withoutSharedNodesAfter(({ root }) => {
        expect(root.textContent, "in place").toBe("In place");
        expect(texts(shared), "portaled").toEqual(["UnsetTrue"]);
      }),
      status: "holds",
    },
    besideEntry(
      "Portal.optional.changes",
      "prop withinPortal",
      "an OptionalPortal moves its children to its target and back when withinPortal changes",
      ({ beside, container }) =>
        withElements(["given"], ([given]) => {
          const { update } = beside(
            fixture("OptionalPortal", { withinPortal: false, target: given }, "Moving"),
          );
          const places = () => [container.textContent, given?.textContent];
          expect(places(), "false").toEqual(["StandMoving", ""]);
          update({ withinPortal: true });
          expect(places(), "true").toEqual(["Stand", "Moving"]);
          update({ withinPortal: false });
          expect(places(), "false again").toEqual(["StandMoving", ""]);
        }),
    ),
    besideEntry(
      "Portal.optional.env-test",
      "prop withinPortal",
      "an OptionalPortal renders its children in place under a provider whose env is test, whatever withinPortal says",
      ({ beside, container }) => {
        beside({
          ...fixture("OptionalPortal", { withinPortal: true }, "In place"),
          provider: { props: { env: "test" } },
        });
        expect(container.textContent, "where it stands").toContain("In place");
        expect(nodes("[data-portal]"), "nodes made").toEqual([]);
      },
    ),
    besideEntry(
      "Portal.optional.hands-on",
      "prop withinPortal",
      "an OptionalPortal hands every other prop to its Portal",
      ({ beside }) => {
        const ref = vi.fn();
        const props = { reuseTargetNode: false, class: "one", id: "made", ref };
        beside(fixture("OptionalPortal", props, "Content"));
        beside(fixture("OptionalPortal", { target: "#made" }, "Beside it"));
        expect(texts(`#made.one:not(${shared})`), "its node").toEqual(["ContentBeside it"]);
        expect(ref.mock.calls, "what ref was given").toEqual([[nodes("#made")[0]]]);
      },
    ),
  ],
};
