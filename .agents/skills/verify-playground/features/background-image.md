# BackgroundImage

A `BackgroundImage` draws the picture at `src` behind its content. The picture covers the root, and `radius` rounds the corners.

## Sub-features

- `background-image-live`: one picture behind a line of text. The switch `Evening photo` changes `src`, and `Rounded` sets `radius`.
- `background-image-link`: a `BackgroundImage` rendered as a link.
- `background-image-box`: a `Box` whose `bg` holds a `data:` picture with a semicolon in its address.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `BackgroundImage` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each switch off, then on.** `apps/playground/tests/background-image.e2e.ts` drives "a new picture takes the place of the old one behind the same text, each prop changes how it is drawn, and the keyboard shows a ring on the link": it hides the rest of the page, captions the state before and after each switch, and reads the picture's address, size, place and corners.
- **The picture in `bg`.** The same file drives "a Box draws the data: picture given to its bg, semicolon and all".

## Gotchas

- A background picture that fails to load raises no event, so the drive loads the drawn address in an `Image` of its own to prove that it is a picture.
- The evening picture is a `data:` address with spaces, quotes and brackets left as they are, so the drive also proves that `src` takes them.
