import { Button, DownloadTrigger, Text } from "@osechi/core";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["Made at each click", "Kitchen closed"] as const;

const order = "box,price\nThree-tier,18000";

const makingTime = 1500;

export function DownloadTriggerSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [told, setTold] = createSignal("Nothing saved yet");
  const madeOrder = async () => {
    const closed = has("Kitchen closed");
    await new Promise((resolve) => setTimeout(resolve, makingTime));
    if (closed) throw new Error("The kitchen is closed");
    return order;
  };
  const data = () => (has("Made at each click") ? madeOrder : order);
  return (
    <section id="download-trigger" aria-label="DownloadTrigger">
      <h2>DownloadTrigger</h2>
      <DownloadTrigger
        data={data()}
        fileName="osechi-order.csv"
        mimeType="text/csv"
        onDownloadComplete={() => setTold("Saved osechi-order.csv")}
        onError={(error) => setTold(String(error))}
      >
        {({ download, loading }) => (
          <Button onClick={download} loading={loading()}>
            Download your order
          </Button>
        )}
      </DownloadTrigger>
      <Text role="status">{told()}</Text>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(DownloadTriggerSection, 72);
