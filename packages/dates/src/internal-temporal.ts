export function platformTemporal(): typeof Temporal {
  if (typeof Temporal === "undefined") {
    throw new Error(
      "@osechi/dates needs the Temporal API, which this environment does not have. Load a polyfill that sets the global Temporal before any code of @osechi/dates runs: temporal-polyfill 0.3.0 or later, or @js-temporal/polyfill 0.5.0 or later.",
    );
  }
  return Temporal;
}
