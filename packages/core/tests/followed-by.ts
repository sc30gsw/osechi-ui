import { fixtures } from "#/tests/fixtures.ts";

export function followedByIn(name: string): string | undefined {
  const fixture: { followedBy?: string } | undefined = fixtures[name as keyof typeof fixtures];
  return fixture?.followedBy;
}
