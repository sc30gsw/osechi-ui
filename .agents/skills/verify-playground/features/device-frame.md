# DeviceFrame

A `DeviceFrame` draws a phone, a tablet or a browser window around an image, a video or live content.

## Sub-features

- `device-frame-phone`: the image is in an upright phone, with a metal edge and buttons, until a switch is on.
- `device-frame-android`: `Android` moves every button to one edge and makes the corners tighter.
- `device-frame-landscape`: `Landscape` turns the phone on its side.
- `device-frame-camera`: `Wide camera` makes the opening in the screen wide.
- `device-frame-browser`: `Browser` draws a window with an address and the tools of a browser. This window is narrow, so it draws the three dots of the window and leaves the other tools out.
- `device-frame-dark`: `Dark frame` gives the frame the dark scheme on any page.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Device frame` section near the end of the page.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **One switch at a time.** Read the size of the frame, and that the image covers the screen. `apps/playground/tests/device-frame.e2e.ts` drives "covers the screen of an upright phone, an Android phone, a phone on its side and a browser window, each as wide as it is given".

## Gotchas

- `verify-component-spec` holds the place of the camera, right to left, scrolling content and a tablet. This drive proves the shapes on the hydrated page.
