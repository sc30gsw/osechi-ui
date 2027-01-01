import { Box, Button, Rating, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { faces, ratingNames, ratingSectionId, ratingTexts } from "#/src/sections/rating-setups.ts";

export function RatingSection() {
  const [tea, setTea] = createSignal(2);
  const [hovered, setHovered] = createSignal(-1);
  const [asked, setAsked] = createSignal(0);
  const [sent, setSent] = createSignal("nothing");
  return (
    <Box component="section" id={ratingSectionId} aria-label="Rating">
      <Stack>
        <Rating
          ref={refOf("Rating")}
          aria-label={ratingNames.tea}
          allowClear
          size="xl"
          value={tea()}
          onChange={(value) => {
            setAsked(value);
            setTea(value);
          }}
          onHover={(rating) => setHovered(rating)}
        />
        <p>
          {ratingTexts.asked}: <output aria-label={ratingTexts.asked}>{asked()}</output>.{" "}
          {ratingTexts.hovered}: <output aria-label={ratingTexts.hovered}>{hovered()}</output>.
        </p>
        <Rating
          aria-label={ratingNames.service}
          color="red"
          count={6}
          defaultValue={2.5}
          fractions={2}
          size={36}
        />
        <Rating
          aria-label={ratingNames.mood}
          emptySymbol="⚪"
          fullSymbol={(value) => faces[Math.ceil(value) - 1]}
          getSymbolLabel={(value) => `Mood ${value}`}
          highlightSelectedOnly
          defaultValue={4}
        />
        <Rating
          fractions={10}
          getSymbolLabel={(value) => `${ratingNames.average}: ${value}`}
          readOnly
          value={3.7}
        />
        <Rating aria-label={ratingNames.locked} defaultValue={4} disabled />
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const room = new FormData(event.currentTarget).get("room");
            setSent(typeof room === "string" ? room : "nothing");
          }}
        >
          <Rating aria-label={ratingNames.review} name="room" defaultValue={1} size="lg" />
          <Button type="submit">{ratingTexts.send}</Button>
          <Button type="reset" variant="default">
            {ratingTexts.back}
          </Button>
          <output aria-label={ratingTexts.sent}>{sent()}</output>
        </form>
      </Stack>
    </Box>
  );
}

placeOnPage(RatingSection, 134.5);
