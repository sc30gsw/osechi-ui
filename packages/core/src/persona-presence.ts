import { isRecord } from "#/src/box-mod.ts";

const presences = {
  available: { variant: "filled", glyph: undefined, label: "Available" },
  away: { variant: "filled", glyph: undefined, label: "Away" },
  busy: { variant: "filled", glyph: undefined, label: "Busy" },
  "do-not-disturb": { variant: "filled", glyph: "do-not-disturb", label: "Do not disturb" },
  offline: { variant: "outline", glyph: undefined, label: "Offline" },
  "out-of-office": { variant: "outline", glyph: "out-of-office", label: "Out of office" },
  blocked: { variant: "outline", glyph: "blocked", label: "Blocked" },
  unknown: { variant: "outline", glyph: undefined, label: "Unknown" },
} as const;

type ShownStatus = keyof typeof presences;

export type PresenceGlyphName = NonNullable<(typeof presences)[ShownStatus]["glyph"]>;

/** @public */
export type PersonaPresenceStatus = ShownStatus | "none";

/** @public */
export type PersonaPresenceConfig = {
  /** What the badge says of the person. `none` draws no badge. */
  readonly status: PersonaPresenceStatus;
  /** Outlines the badge and adds "out of office" to its words, for a person who is away from the office and still has a status. */
  readonly outOfOffice?: boolean;
  /** Sends rings out from the badge, but not for a user who asks for reduced motion. */
  readonly processing?: boolean;
};

/** @public */
export type PersonaPresenceValue = PersonaPresenceStatus | PersonaPresenceConfig;

/** @public */
export type PersonaPresenceLabels = {
  readonly [Name in ShownStatus | "outOfOffice"]?: string;
};

export type ShownPresence = {
  readonly status: ShownStatus;
  readonly variant: "filled" | "outline";
  readonly glyph: PresenceGlyphName | undefined;
  readonly processing: boolean;
  readonly isAlsoOutOfOffice: boolean;
};

function isShownStatus(status: string): status is ShownStatus {
  return Object.hasOwn(presences, status);
}

export function shownPresence(
  presence: PersonaPresenceValue | null | undefined,
): ShownPresence | undefined {
  if (presence === null || presence === undefined) return undefined;
  const given = typeof presence === "string" ? { status: presence } : presence;
  if (given.status === "none") return undefined;
  const status = isShownStatus(given.status) ? given.status : "unknown";
  const { variant, glyph } = presences[status];
  const isAlsoOutOfOffice = Boolean(given.outOfOffice) && status !== "out-of-office";
  const processing = Boolean(given.processing);
  return isAlsoOutOfOffice
    ? { status, variant: "outline", glyph: glyphOutOfOffice(status), processing, isAlsoOutOfOffice }
    : { status, variant, glyph, processing, isAlsoOutOfOffice };
}

function glyphOutOfOffice(status: ShownStatus): PresenceGlyphName {
  return status === "blocked" ? "blocked" : "out-of-office";
}

export function labelsIn(given: unknown): PersonaPresenceLabels {
  return isRecord(given)
    ? Object.fromEntries(
        Object.entries(given).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      )
    : {};
}

export function presenceLabel(
  { status, isAlsoOutOfOffice }: ShownPresence,
  labels: PersonaPresenceLabels,
): string {
  const ofStatus = labels[status] ?? presences[status].label;
  if (!isAlsoOutOfOffice) return ofStatus;
  return [ofStatus, labels.outOfOffice ?? "out of office"].filter((text) => text !== "").join(", ");
}
