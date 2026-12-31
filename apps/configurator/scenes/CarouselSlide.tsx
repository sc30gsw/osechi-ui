import { Carousel, type CarouselSlideProps } from "@osechi/carousel";

export function Demo(props: CarouselSlideProps) {
  return (
    <Carousel aria-label="Photos">
      <Carousel.Slide {...props}>The garden</Carousel.Slide>
      <Carousel.Slide>The kitchen</Carousel.Slide>
      <Carousel.Slide>The hall</Carousel.Slide>
    </Carousel>
  );
}
