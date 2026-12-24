import { Button, IconButton, Input } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

const sizes = ["xs", "sm", "md", "lg", "xl"] as const;

type Shape = "heart" | "minus" | "plus";

const paths: Readonly<Record<Shape, string>> = {
  heart: "M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6Z",
  minus: "M5 12h14",
  plus: "M5 12h14M12 5v14",
};

function Icon(props: { readonly shape: Shape }) {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
    >
      <path d={paths[props.shape]} />
    </svg>
  );
}

export function IconButtonSection() {
  const [likes, setLikes] = createSignal(0);
  const [busy, setBusy] = createSignal(false);
  const [guests, setGuests] = createSignal(2);
  const like = () => setLikes((count) => count + 1);

  return (
    <section id="icon-button" aria-label="IconButton">
      <h2>IconButton</h2>
      <div
        style={{ display: "flex", gap: "8px", "align-items": "center", "margin-block-end": "8px" }}
      >
        <IconButton ref={refOf("IconButton")} aria-label="Like" loading={busy()} onClick={like}>
          <Icon shape="heart" />
        </IconButton>
        <IconButton aria-label="Like, disabled" disabled onClick={like}>
          <Icon shape="heart" />
        </IconButton>
        <IconButton component="a" href="#icon-button" variant="light" aria-label="Likes, a link">
          <Icon shape="heart" />
        </IconButton>
        <Button variant="default" onClick={() => setBusy((current) => !current)}>
          Toggle loading
        </Button>
        <output aria-label="Likes">{likes()}</output>
      </div>
      <IconButton.Group ref={refOf("IconButtonGroup")} aria-label="Guests">
        <IconButton
          variant="default"
          aria-label="One guest fewer"
          onClick={() => setGuests((count) => count - 1)}
        >
          <Icon shape="minus" />
        </IconButton>
        <IconButton.GroupSection ref={refOf("IconButtonGroupSection")}>
          {guests()}
        </IconButton.GroupSection>
        <IconButton
          variant="default"
          aria-label="One guest more"
          onClick={() => setGuests((count) => count + 1)}
        >
          <Icon shape="plus" />
        </IconButton>
      </IconButton.Group>
      {sizes.map((size) => (
        <div
          role="group"
          aria-label={`Size ${size}`}
          style={{
            display: "grid",
            "grid-template-columns": "12rem repeat(3, max-content)",
            gap: "8px",
            "margin-block-start": "8px",
          }}
        >
          <Input aria-label={`Input ${size}`} size={size} />
          <IconButton size={`input-${size}`} aria-label={`Like in input-${size}`}>
            <Icon shape="heart" />
          </IconButton>
          <IconButton size={size} variant="light" aria-label={`Like in ${size}`}>
            <Icon shape="heart" />
          </IconButton>
          <Button size={size}>{size}</Button>
        </div>
      ))}
    </section>
  );
}

placeOnPage(IconButtonSection, 38);
