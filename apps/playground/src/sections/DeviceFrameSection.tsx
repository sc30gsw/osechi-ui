import { Box } from "@osechi/core";
import { DeviceFrame } from "@osechi/animated";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { aspectRatioImage } from "#/src/sections/aspect-ratio-setups.ts";
import {
  deviceFrameImageName,
  deviceFrameSectionId,
  deviceFrameSetups,
} from "#/src/sections/device-frame-setups.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

const names = namesOf(deviceFrameSetups);

export function DeviceFrameSection() {
  const { has, flip } = createToggles<(typeof names)[number]>([]);
  return (
    <Box component="section" id={deviceFrameSectionId} aria-label="Device frame">
      <ToggleButtons names={names} has={has} flip={flip} />
      <DeviceFrame ref={refOf("DeviceFrame")} w={200} mt="md" {...propsOf(deviceFrameSetups, has)}>
        <img src={aspectRatioImage} alt={deviceFrameImageName} />
      </DeviceFrame>
    </Box>
  );
}

placeOnPage(DeviceFrameSection, 517);
