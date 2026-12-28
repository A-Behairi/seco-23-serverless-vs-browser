import type { QueryTemplate } from "@seco23/execution";

export const DATASET_ID = "sentinel-2-l2a";

/** Query template run for each `analysis` value of the form. */
export const ANALYSIS_TEMPLATES: Record<string, QueryTemplate> = {
  scenes: "scenes_by_tile_month",
  monthly: "regional_monthly_stats",
  multiyear: "multiyear_stats",
};
