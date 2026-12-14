import { onTestFinished } from "vite-plus/test";

export function holdBackStartedTransitions(element: HTMLElement): void {
  let started = true;
  const animationsOf = element.getAnimations.bind(element);
  const removeAttribute = element.removeAttribute.bind(element);
  const computed = window.getComputedStyle;
  element.getAnimations = (options) => (started ? animationsOf(options) : []);
  element.removeAttribute = (name) => {
    if (name === "data-starting-style") started = false;
    removeAttribute(name);
  };
  window.getComputedStyle = (target, pseudo) => {
    if (target === element) started = true;
    return computed(target, pseudo);
  };
  onTestFinished(() => {
    window.getComputedStyle = computed;
  });
}
