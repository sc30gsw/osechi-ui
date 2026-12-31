function firstGiven(key: PropertyKey, sources: readonly (() => object | undefined)[]): unknown {
  for (const source of sources) {
    const value: unknown = Reflect.get(source() ?? {}, key);
    if (value !== undefined) return value;
  }
  return undefined;
}

export function liveOptions<Options extends object>(
  defaults: Options,
  given: object,
  own: object,
  passed: () => object | undefined,
): Options {
  return new Proxy(defaults, {
    get: (_target, key) => firstGiven(key, [() => given, () => own, passed, () => defaults]),
  });
}
