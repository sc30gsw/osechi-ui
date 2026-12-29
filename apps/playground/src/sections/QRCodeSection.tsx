import { QRCode, Stack } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const settings = ["Longer link", "Logo", "Blue", "Larger", "Wide margin", "Named"] as const;

export function QRCodeSection() {
  const { has, flip } = createToggles<(typeof settings)[number]>([]);
  return (
    <section id="qr-code" aria-label="QRCode">
      <h2>QRCode</h2>
      <Stack>
        <QRCode
          aria-label={has("Named") ? "The page of the tea" : undefined}
          ref={refOf("QRCode")}
          color={has("Blue") ? "blue.9" : undefined}
          errorCorrectionLevel={has("Logo") ? "H" : "M"}
          logo={has("Logo") ? "🍵" : undefined}
          margin={has("Wide margin") ? 8 : undefined}
          size={has("Larger") ? 240 : undefined}
          value={
            has("Longer link")
              ? "https://example.com/tea/sencha?picked=may&grams=100"
              : "https://example.com/tea"
          }
        />
        <ToggleButtons names={settings} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(QRCodeSection, 519);
