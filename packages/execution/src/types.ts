export type QueryTemplate = "scenes_by_tile_month" | "regional_monthly_stats" | "multiyear_stats";

export interface QueryParams {
  /** Sentinel-2 tile as in the STAC `grid:code`, e.g. "MGRS-33UXP" */
  tile: string;
  /** ISO date */
  date_start: string;
  /** ISO date */
  date_end: string;
}

export interface RunOptions {
  /** URL of the serverless function, used when the query runs remotely */
  functionUrl?: string;
  signal?: AbortSignal;
}

export type Row = Record<string, string | number>;
