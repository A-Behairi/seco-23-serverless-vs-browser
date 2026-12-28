import { run, type QueryParams } from "@seco23/execution";
import { ANALYSIS_TEMPLATES } from "./constants";
import type { CustomEndpointHandler } from "./types";

/** Handles service links with `endpoint: "execution"`; their href is the serverless function. */
export const handleExecution: CustomEndpointHandler = ({ link, jsonformValue }) => {
  const { analysis, ...params } = jsonformValue;
  return run(ANALYSIS_TEMPLATES[analysis], params as QueryParams, {
    functionUrl: link.href,
  });
};
