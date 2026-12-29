import { Button, DownloadTrigger, type DownloadTriggerProps } from "@osechi/core";

export function Demo(props: DownloadTriggerProps) {
  return (
    <DownloadTrigger {...props}>
      {({ download, loading }) => (
        <Button onClick={download} loading={loading()}>
          Download the order
        </Button>
      )}
    </DownloadTrigger>
  );
}
