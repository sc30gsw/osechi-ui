import { Button, createImageCropper, Group, Image, ImageCropper, Stack } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { pageHasParameter } from "#/src/page-parameter.ts";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  brokenPhoto,
  cropperNames,
  cropperPhotos,
  cropperSectionId,
  cropperToggles,
  failedEarly,
} from "#/src/sections/image-cropper-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

function Avatar() {
  const cropper = createImageCropper({ aspectRatio: 1, cropShape: "circle", defaultZoom: 1.5 });
  const [picture, setPicture] = createSignal<string>();
  const save = async () => {
    setPicture(await cropper.getCroppedImage({ output: "dataURL" }));
  };
  return (
    <Stack>
      <ImageCropper controller={cropper} w={280}>
        <ImageCropper.Viewport ref={refOf("ImageCropperViewport")} aria-label={cropperNames.avatar}>
          <ImageCropper.Image
            ref={refOf("ImageCropperImage")}
            src={cropperPhotos.day}
            alt={cropperNames.photo}
          />
        </ImageCropper.Viewport>
        <ImageCropper.Controls ref={refOf("ImageCropperControls")}>
          <Button onClick={() => cropper.rotateBy(90)}>Turn right</Button>
          <Button onClick={cropper.flipHorizontal}>Mirror it</Button>
        </ImageCropper.Controls>
      </ImageCropper>
      <Group>
        <Button onClick={save} disabled={!cropper.cropSize()}>
          Save the avatar
        </Button>
        <Show when={picture()}>
          {(src) => <Image src={src()} alt={cropperNames.crop} w={80} />}
        </Show>
      </Group>
    </Stack>
  );
}

function Scan() {
  const [asked, setAsked] = createSignal("nothing yet");
  return (
    <Stack>
      <ImageCropper
        src={cropperPhotos.day}
        crossOrigin="anonymous"
        w={280}
        aspectRatio={1}
        defaultZoom={1.5}
        defaultRotation={90}
        defaultFlip={{ horizontal: true }}
        minZoom={1.2}
        maxZoom={2}
        zoomStep={0.3}
        onZoomChange={(zoom) => setAsked(`zoom ${zoom}`)}
        onRotationChange={(rotation) => setAsked(`rotation ${rotation}`)}
        onFlipChange={({ horizontal, vertical }) =>
          setAsked(`flip ${horizontal ? "horizontal" : "-"} ${vertical ? "vertical" : "-"}`)
        }
      >
        <ImageCropper.Viewport aria-label={cropperNames.scan}>
          <ImageCropper.Image />
        </ImageCropper.Viewport>
        <ImageCropper.Controls />
      </ImageCropper>
      <p>
        Asked last: <output aria-label="Asked last">{asked()}</output>
      </p>
    </Stack>
  );
}

function FailedEarly() {
  const [failures, setFailures] = createSignal(0);
  return (
    <>
      <ImageCropper src={brokenPhoto} w={280}>
        <ImageCropper.Viewport aria-label="A photo that failed">
          <ImageCropper.Image onError={() => setFailures((count) => count + 1)} />
        </ImageCropper.Viewport>
      </ImageCropper>
      <p>
        Photos that failed before the page was hydrated:{" "}
        <output aria-label="Failed photos">{failures()}</output>
      </p>
    </>
  );
}

export function ImageCropperSection() {
  const { has, flip } = createToggles<(typeof cropperToggles)[number]>([]);
  const [area, setArea] = createSignal("nothing yet");
  const held = <T,>(value: T) => (has("Refuse every change") ? value : undefined);
  return (
    <section id={cropperSectionId} aria-label="ImageCropper">
      <h2>ImageCropper</h2>
      <Stack>
        <ImageCropper
          ref={refOf("ImageCropper")}
          src={has("Show the night photo") ? cropperPhotos.night : cropperPhotos.day}
          w={360}
          aspectRatio={has("Square it") ? 1 : 4 / 3}
          resizable={has("Resize the window")}
          cropShape={has("Cut a circle") ? "circle" : "rectangle"}
          withGrid={has("Show the grid")}
          withControls={!has("Take the controls away")}
          disabled={has("Turn it off")}
          zoom={held(1)}
          rotation={held(0)}
          flip={held({})}
          onCropChange={({ pixels }) =>
            setArea(`${pixels.width} × ${pixels.height} at ${pixels.x}, ${pixels.y}`)
          }
        />
        <p>
          Cropped: <output aria-label="Cropped">{area()}</output>
        </p>
        <Avatar />
        <Scan />
        <Show when={pageHasParameter(failedEarly)}>
          <FailedEarly />
        </Show>
      </Stack>
      <ToggleButtons names={cropperToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(ImageCropperSection, 139.5);
