import { isServer } from "@solidjs/web";

const arrivals = new Map<string, PromiseWithResolvers<void>>();

function arrivalOf(name: string): PromiseWithResolvers<void> {
  const known = arrivals.get(name);
  if (known !== undefined) return known;
  const arrival = Promise.withResolvers<void>();
  arrivals.set(name, arrival);
  return arrival;
}

export const arrived = (name: string): Promise<void> =>
  isServer ? arrivalOf(name).promise : Promise.resolve();

export function sendArrival(name: string): void {
  if (isServer) arrivalOf(name).resolve();
}
