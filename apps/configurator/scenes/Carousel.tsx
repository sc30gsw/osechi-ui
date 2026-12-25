import { Carousel, type CarouselProps } from "@osechi/carousel";

export function Demo(props: CarouselProps) {
  return (
    <Carousel {...props}>
      <Carousel.Slide>The garden</Carousel.Slide>
      <Carousel.Slide>The kitchen</Carousel.Slide>
      <Carousel.Slide>The hall</Carousel.Slide>
    </Carousel>
  );
}
