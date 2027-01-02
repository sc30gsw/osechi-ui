import { Box, Button, SkipLink } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

const pages = ["Home", "Guests", "Menus", "Staff"];

export function SkipLinkSection() {
  const [target, setTarget] = createSignal("skip-link-orders");
  return (
    <section id="skip-link" aria-label="SkipLink">
      <h2>SkipLink</h2>
      <Button onClick={() => setTarget("skip-link-help")}>Make the link skip to the help</Button>
      <p data-testid="skip-link-start" tabindex={-1}>
        Start here, then press Tab: a link comes in at the top of the window.
      </p>
      <SkipLink ref={refOf("SkipLink")} target={target()}>
        {target() === "skip-link-help" ? "Skip to the help" : "Skip to the orders"}
      </SkipLink>
      <nav aria-label="Pages of the shop">
        {pages.map((page) => (
          <Button variant="subtle">{page}</Button>
        ))}
      </nav>
      <Box id="skip-link-orders" role="region" aria-label="Orders" h={260} p="md" bg="surface">
        <p>Orders of today</p>
        <Button>Add an order</Button>
      </Box>
      <Box id="skip-link-help" role="region" aria-label="Help" h={700} p="md">
        <p>Call us at any time.</p>
        <Button>Ask us</Button>
      </Box>
    </section>
  );
}

placeOnPage(SkipLinkSection, 532);
