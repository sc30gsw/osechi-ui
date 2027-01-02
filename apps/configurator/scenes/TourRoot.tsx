import { Tour, type TourRootProps } from "@osechi/core";

export function Demo(props: TourRootProps) {
  return (
    <Tour.Root {...props}>
      <Tour.Overlay />
      <Tour.Tooltip mounted>
        <Tour.CloseButton />
        <Tour.Title>Welcome</Tour.Title>
        <Tour.Body>This is your page.</Tour.Body>
        <Tour.Navigation />
      </Tour.Tooltip>
    </Tour.Root>
  );
}
