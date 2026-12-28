import type { store, TEodashProcess } from "@eodash/eodash";

type ProcessProps = NonNullable<TEodashProcess["properties"]>;

// eodash does not export its handler type, so it is taken from the widget's props.
export type CustomEndpointHandler = NonNullable<ProcessProps["customEndpoints"]>[string];

declare global {
  interface Window {
    eodashStore: typeof store;
  }
}
