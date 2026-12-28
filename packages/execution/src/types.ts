export type QueryTemplate = "scenes_by_tile_month" | "regional_monthly_stats" | "multiyear_stats";

export interface QueryParams {
  /** [minLon, minLat, maxLon, maxLat] in EPSG:4326 */
  bbox: [number, number, number, number];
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
