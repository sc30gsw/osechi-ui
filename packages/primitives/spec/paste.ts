/**
 * Sends `input` the paste of a text. The event takes its clipboard here, since Firefox gives a
 * `ClipboardEvent` made by a script an empty one, whatever `clipboardData` it is made with.
 */
export function pasteInto(input: HTMLInputElement, text: string): void {
  const clipboardData = new DataTransfer();
  clipboardData.setData("text", text);
  const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: clipboardData });
  input.dispatchEvent(event);
}
