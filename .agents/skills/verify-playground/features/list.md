# List

A `List` shows items with a marker, a number or an icon, and `List.Item` is one of them. A list can stand inside an item of another.

## Sub-features

- `list-live`: the list, with `list-first`, `list-second` and `list-third` in it. `Numbered` makes it an `ol`, and `From five`, `Count down` and `Roman` change its numbers. `Icons` gives every item an icon in place of its marker. `One line high`, `Space` and `Large` change `center`, `spacing` and `size`.
- `list-third`: takes an icon of its own with `Own icon`.
- `list-inner`: the list inside `list-second`. `Further in` changes its `withPadding`.
- `list-served`: a list whose items have icons in the page from the server. With `Seeds sown` the second item gives no icon of its own and shows the list's.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `List` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each prop off, then on.** `apps/playground/tests/list.e2e.ts` drives "a list numbers its items, shows icons in place of its markers, and changes its space, its size and how far in the list inside it stands": it hides the rest of the page, captions the state before and after each switch, and reads the element, its numbers, its markers and its spaces.
- **Icons from the server.** The same file drives "icons from the server stay in their items, and one changes when its item is done".

## Gotchas

- `Numbered` replaces the element: the `ul` becomes an `ol`. Find it by its test id after each switch.
