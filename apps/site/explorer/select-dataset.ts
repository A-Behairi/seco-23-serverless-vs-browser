import { DATASET_ID } from "./constants";

/** Selects our only dataset; on load, eodash opens the one named in the `indicator` URL parameter. */
export const selectDataset = () => {
  const url = new URL(window.location.href);
  if (url.searchParams.has("indicator")) return;
  url.searchParams.set("indicator", DATASET_ID);
  window.history.replaceState(window.history.state, "", url);
};
