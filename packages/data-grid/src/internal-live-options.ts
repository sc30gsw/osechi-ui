export function liveOptions<Options extends object>(
  defaults: Options,
  given: object,
  passed: () => object | undefined,
): Options {
  return new Proxy(defaults, {
    get: (target, key) => {
      for (const options of [given, passed() ?? {}]) {
        const value: unknown = Reflect.get(options, key);
        if (value !== undefined) return value;
      }
      return Reflect.get(target, key);
    },
  });
}
