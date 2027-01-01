import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import type { AvatarOwnProps } from "#/src/avatar-own-props.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { Panel } from "#/src/sole-element.ts";
import { VisuallyHidden } from "#/src/VisuallyHidden.tsx";

type Place = "avatar" | "presence";

type Piece = {
  readonly place: Place;
  readonly radius: () => AvatarOwnProps["radius"];
};

const pieces = new WeakMap<object, Piece>();

export function PlacedInPersona(props: {
  readonly place: Place;
  readonly radius?: AvatarOwnProps["radius"];
  readonly words?: string;
  readonly children: JSX.Element;
}) {
  const drawn = children(() => (
    <>
      {props.children}
      <Show when={props.words}>
        {(words) => (
          <Panel>
            <VisuallyHidden>{words()}</VisuallyHidden>
          </Panel>
        )}
      </Show>
    </>
  ));
  const piece: Piece = { place: props.place, radius: () => props.radius };
  const placed = () => {
    for (const node of drawn.toArray()) {
      if (typeof node === "object" && node !== null) pieces.set(node, piece);
    }
    return drawn();
  };
  return <>{placed()}</>;
}

const pieceOf = (node: unknown) =>
  typeof node === "object" && node !== null ? pieces.get(node) : undefined;

export const radiusOfThePlaced = (nodes: readonly unknown[]) =>
  nodes
    .map((node) => pieceOf(node)?.radius())
    .find((radius) => radius !== undefined && radius !== null);

export function sortedForPersona<Node>(nodes: readonly Node[]) {
  const lastIn = (place: Place) => {
    const last = nodes.map(pieceOf).findLast((piece) => piece?.place === place);
    return nodes.filter((node) => last !== undefined && pieceOf(node) === last);
  };
  const avatar = lastIn("avatar");
  const presence = lastIn("presence");
  return {
    avatar,
    presence,
    body: nodes.filter((node) => pieceOf(node) === undefined && rendersSomething(node)),
    replaced: nodes.filter(
      (node) => pieceOf(node) !== undefined && !avatar.includes(node) && !presence.includes(node),
    ),
  };
}
