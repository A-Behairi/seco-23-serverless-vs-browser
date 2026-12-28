import { run, type QueryParams } from "@seco23/execution";
import { ANALYSIS_TEMPLATES } from "./constants";
import type { CustomEndpointHandler } from "./types";

/** Tile of the scene opened in the item catalog, e.g. "MGRS-33UXP". */
const getSelectedTile = () => {
  const { selectedItem } = window.eodashStore.stac.useSTAcStore();
  return selectedItem?.properties?.["grid:code"] as string | undefined;
};

/** Handles service links with `endpoint: "execution"`; their href is the serverless function. */
export const handleExecution: CustomEndpointHandler = async ({ link, jsonformValue }) => {
  const tile = getSelectedTile();
  if (!tile) {
    window.eodashStore.states.errorState.value = {
      message: "Open a scene first; the analysis runs on its tile.",
      details: "",
      severity: "info",
    };
    return null;
  }

  const { analysis, ...period } = jsonformValue;
  return run(ANALYSIS_TEMPLATES[analysis], { tile, ...period } as QueryParams, {
    functionUrl: link.href,
  });
};
