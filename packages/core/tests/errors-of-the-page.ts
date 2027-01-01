import { onTestFinished, vi } from "vite-plus/test";

export function errorsOfThePage() {
  const errors = vi.fn((event: ErrorEvent) => event.preventDefault());
  window.addEventListener("error", errors);
  onTestFinished(() => window.removeEventListener("error", errors));
  return errors;
}
