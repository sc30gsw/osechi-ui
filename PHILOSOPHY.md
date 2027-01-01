# The philosophy of Osechi UI

[日本語](PHILOSOPHY.ja.md)

**UI is 90% behavior.**

Behavior decides 90% of what a UI is. Two menus that look the same but behave differently are two different UIs.

Behavior includes what a UI does, such as opening on a press and closing on a choice. It also includes what the screen never shows. Where does an arrow key move next? Where does focus go after a menu closes? What does Enter do while someone is composing text with an input method? What does a screen reader announce? Much of the difficulty of UI is in these parts that the screen does not show.

Osechi is traditional Japanese New Year food. Every dish has a meaning. Sea bream, or tai, stands for joy, because its name is part of medetai, "joyful". Lotus root stands for a clear view ahead, because you can see through its holes. The dishes are packed in a jubako, a box with dividers and stacked tiers.

This way of thinking inspired us. Give each part a meaning, keep it in its own place, and put everything in one box. We believe a UI should be made the same way. So Osechi UI has four tiers, and we name each one after a tier of the box.

## First tier: every dish has a meaning (UI is 90% behavior)

**The promise: we define each component's behavior in a specification first, and check the code against it.**

Behavior answers four questions.

**Input: how does a component receive what a person does?**

A component handles the keyboard, the mouse, touch, input methods, and more. For example:

- Arrow keys skip a disabled item and move to the next one (Tabs, Accordion, and others).
- You can pull a panel closed with a finger. If you let go after a short pull, it returns to its place (such as Drawer).
- Pressing Enter to confirm text in an input method does not choose an option (such as Select).

**Movement: where does the user go next?**

A component decides where focus goes, how layers stack, where a panel opens, and more. For example:

- Focus moves inside when it opens, and returns to where it was when it closes (Modal, Drawer, and others).
- Escape closes only the top layer of a stack (such as Modals in `Modal.Stack`).
- A panel with no room on one side opens on the other (Select, Popover, and others).

**State: what changes, and when?**

A component changes with its current state, such as its value, loading, or an animation in progress. For example:

- When the app refuses a new value, the old one stays on screen (Tabs, Select, and others).
- A press does nothing while it is loading (Button, IconButton, and others).
- If you open it again while it is closing, it still opens correctly (Collapse, Modal, and others).
- It works before JavaScript loads (Checkbox, Radio, Switch, and others).

**Communication: who gets the information, and how?**

A component also gives information to those who do not see the screen, such as screen readers, the server that receives a form, and AI. For example:

- A screen reader gets what is selected and what is open (Tabs, Accordion, and others).
- A form submits cells that look separate as one value (such as PinInput).
- In a right-to-left language, the left and right arrow keys swap directions (such as Tabs).
- An AI inside your app gets names and current values too (Tabs, TextInput, and others).

Osechi UI uses [UI SDK](https://ui-sdk.dev) as the base for defining UI behavior. Interactive components such as Tabs, Modal, and Accordion are built on UI SDK.

Some components, such as Checkbox, already behave well in the browser. We do not build those on UI SDK.

UI SDK's Checkbox is a button, so a press does nothing until JavaScript loads. The browser's `<input type="checkbox">` works from the start. It also responds to form submit and reset without extra code.

For this reason, we build some components on the browser's own elements.

## Second tier: dividers keep the dishes apart (Deterministic and bounded styling)

**The promise: Osechi UI's styles do not change the look of the other elements you made. Your CSS can override the look of its components.**

The library's styles are written in StyleX, but your app does not need StyleX. We give the library's styles a lower priority than your CSS. Plain CSS and Tailwind CSS v4 both override them without `!important`.

You pass styles as props. `classes` takes any class, however you made it. For example, to make the label of a Button bold, write one of these:

**StyleX**

```tsx
const styles = stylex.create({ label: { fontWeight: "bold" } });

<Button classes={{ label: stylex.attrs(styles.label).class }}>Save</Button>;
```

**Tailwind CSS**

```tsx
<Button classes={{ label: "font-bold" }}>Save</Button>
```

**CSS**

```css
.save-label {
  font-weight: bold;
}
```

```tsx
<Button classes={{ label: "save-label" }}>Save</Button>
```

`styles` takes style values, not classes. StyleX and Tailwind CSS make classes, so pass those to `classes`.

```tsx
<Button
  styles={{
    root: { "border-radius": "12px" },
    label: { "font-weight": "bold" },
  }}
>
  Save
</Button>
```

## Third tier: one box holds it all (Batteries included, one API)

**The promise: learn how to use one component, and you can use the others the same way. You can change the look of any part.**

Osechi puts everything for the New Year celebration in one box. Each family also has its own flavors.

Osechi UI also keeps the common parts of its components the same. Props such as `size`, `radius`, `variant`, and `color` mean the same thing in every component that takes them. Learn one component, and you can predict how to write the others.

You can also change any part of the look that you do not like. Choose one of four ways, by how much you want to change:

1. **Theme: change the whole app.** Set the main color, corner radius, type, and spacing in one place, and every component uses them.
2. **Props: change one component.** Choose its size or color where you use it, as in `<Button size="lg" color="red">`.
3. **`classes` and `styles`: change one part inside a component.** You name the part to change, such as the label of a Button. `classes` takes CSS classes, and `styles` takes style values.
4. **`unstyled`: remove the default look.** Behavior such as keyboard use stays. Use it when you design the whole look yourself.

## Fourth tier: people and AI use the same chopsticks (Agent-native and fine-grained)

**The promise: we make components that both people and AI can read, build with, and operate.**

AI has two roles.

**AI that writes code.** It does not have to guess, and it can correct its own mistakes. For example:

- The types of every component show its props and the values they accept
- It can find the cause of a problem from type errors and Solid's development warnings, and fix it
- When a component is missing, it can define the behavior with UI SDK and build a custom component (`@osechi/core/ui-sdk`). It can check the keyboard handling and ARIA with UI SDK's testing tools (`@osechi/core/testing`)
- It can read accurate information about the library, such as component props and usage, in `llms.txt` and agent skills. We update both with every release

**AI that works inside your app.** It can read the names and states of components and call their actions, instead of looking at the screen and clicking coordinates.

For example:

- It can operate the components that a person can operate
- When it fills in a field, the same code runs as when a person does. You do not write separate code for AI
- When a form refuses a value, the AI gets the reason too, and can correct what it entered

## Fifth tier: the one left empty

Some regions leave the fifth tier of a five-tier box empty, to hold the good fortune to come. We leave one empty too. It is for your own components. Combine Osechi UI's components, or build new ones on the same UI SDK.

## What we put first when we have to choose

In development, we cannot always have both. When we have to choose, we put **behavior before look**. However beautiful it is, a component that does not behave as its specification says is not finished.

## What we do not promise

**We do not claim to have no bugs.** We can check only what the specification describes. We aim to find mistakes early, by machine.

## Before you use it

- **Your CSS cannot override everything.** The library decides some things, such as where a Popover opens.
- **Some colors miss the contrast target.** Part of the default palette falls below the WCAG AA contrast ratio, for example between text and its background ([list of the colors that miss it](tests/support/contrast-exceptions)).

## Roadmap

The [roadmap](ROADMAP.md) lists the features we plan to add and the progress of each.
