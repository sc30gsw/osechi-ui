import { expect, onTestFinished, test } from "vite-plus/test";
import { library, shown } from "#/tests/popover-pages.tsx";

const { OsechiProvider, Popover } = library;

const nonces = () =>
  [...document.head.querySelectorAll<HTMLMetaElement>('meta[property="csp-nonce"]')].map(
    (meta) => meta.nonce,
  );

test("the nonce of a provider reaches the page's head once, and without one the head stays as it is", () => {
  onTestFinished(() => document.head.querySelector('meta[property="csp-nonce"]')?.remove());
  const popover = () => (
    <Popover>
      <Popover.Dropdown>One</Popover.Dropdown>
    </Popover>
  );
  {
    using _page = shown(popover);
    expect(nonces()).toEqual([]);
  }
  using _page = shown(() => (
    <OsechiProvider getStyleNonce={() => "abc123"}>
      {popover()}
      {popover()}
    </OsechiProvider>
  ));
  expect(nonces()).toEqual(["abc123"]);
});
