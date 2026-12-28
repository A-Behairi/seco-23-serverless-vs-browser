import type { QueryTemplate } from "@seco23/execution";

/** Also the collection id in EOPF Explorer, so eodash limits scene browsing to Sentinel-2. */
export const DATASET_ID = "sentinel-2-l2a";

/** STAC API behind scene browsing only; analysis queries run on our own index. */
export const SCENES_STAC_API = "https://api.explorer.eopf.copernicus.eu/stac";

/** Query template run for each `analysis` value of the form. */
export const ANALYSIS_TEMPLATES: Record<string, QueryTemplate> = {
  scenes: "scenes_by_tile_month",
  monthly: "regional_monthly_stats",
  multiyear: "multiyear_stats",
};
