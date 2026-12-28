import { createRoot, getOwner, isDisposed } from "solid-js";

/**
 * Whether the component is being taken away or is gone. A production build gives a component no
 * owner of its own, so this asks a root made here too.
 */
export function createLeaving(): () => boolean {
  const owner = getOwner();
  const child = createRoot(() => getOwner());
  return () => [owner, child].some((each) => each !== null && isDisposed(each));
}
