import type { OperatingSystem } from "#/src/types.ts";

const namesInUserAgent = [
  ["ios", ["iphone", "ipad", "ipod"]],
  ["macos", ["macintosh", "macintel", "macppc", "mac68k"]],
  ["windows", ["win32", "win64", "windows", "wince"]],
  ["android", ["android"]],
  ["chromeos", ["cros"]],
  ["linux", ["linux"]],
] as const;

export function osOf(userAgent: string, takesTouch: boolean): OperatingSystem {
  const agent = userAgent.toLowerCase();
  const os = namesInUserAgent.find(([, names]) => names.some((name) => agent.includes(name)))?.[0];
  if (os === "macos" && takesTouch) return "ios";
  return os ?? "undetermined";
}
