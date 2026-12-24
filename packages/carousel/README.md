# @osechi/carousel

A carousel for Osechi UI. It shows slides one at a time or several at once, and moves by a control, an indicator, the keyboard, a swipe or your code.

```tsx
import "@osechi/core/styles.css";
import "@osechi/carousel/styles.css";
import { Carousel } from "@osechi/carousel";

function Photos() {
  return (
    <Carousel aria-label="Photos" withIndicators slideSize="50%" slideGap="md">
      <Carousel.Slide>One</Carousel.Slide>
      <Carousel.Slide>Two</Carousel.Slide>
      <Carousel.Slide>Three</Carousel.Slide>
    </Carousel>
  );
}
```

The page links both stylesheets, in either order.

## Components

The package exports each component below with its props type, such as `CarouselProps`. Each member a component carries, such as `Carousel.Slide`, is exported under its own name too, such as `CarouselSlide`.

- `Carousel`, with `CarouselProps`, carries `Carousel.Slide`
