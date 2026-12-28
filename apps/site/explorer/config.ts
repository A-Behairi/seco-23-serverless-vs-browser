import type { Eodash } from "@eodash/eodash";
import { withBase } from "vitepress";
import { SCENES_STAC_API } from "./constants";
import { handleExecution } from "./execution-endpoint";

export const createExplorerConfig = (): Eodash => ({
  id: "explorer",
  stacEndpoint: new URL(withBase("/stac/seco23/catalog.json"), window.location.origin).href,
  brand: {
    noLayout: true,
    name: "Client or Serverless",
    font: { family: "Inter" },
    theme: {
      colors: {
        primary: "#006699",
        secondary: "#2a85b3",
        surface: "#ffffff",
      },
      variables: {
        "surface-opacity": 0.6,
        "primary-opacity": 0.6,
      },
    },
  },
  templates: {
    expert: {
      gap: 16,
      background: {
        id: "background-map",
        type: "internal",
        widget: {
          name: "EodashMap",
          properties: {
            // The dataset is global; stay on the default view of Central Europe.
            zoomToExtent: false,
            btns: {
              enableSearch: false,
              enableMosaic: false,
              enableFeedback: false,
              enableGeolocation: false,
            },
          },
        },
      },
      widgets: [
        {
          defineWidget: (selectedSTAC) =>
            window.eodashStore.actions.includesProcess(selectedSTAC) && {
              id: "Process",
              type: "internal",
              title: "Analysis",
              layout: { x: "9/9/10", y: 6, w: "3/3/2", h: 6 },
              widget: {
                name: "EodashProcess",
                properties: {
                  customEndpoints: { execution: handleExecution },
                },
              },
            },
        },
        {
          defineWidget: (selectedSTAC) =>
            selectedSTAC && {
              id: "Layers",
              type: "internal",
              title: "Layers",
              layout: { x: "9/9/10", y: 0, w: "3/3/2", h: 6 },
              widget: { name: "EodashLayerControl" },
            },
        },
        {
          defineWidget: (selectedSTAC) =>
            selectedSTAC && {
              id: "Scenes",
              type: "internal",
              title: "Scenes",
              layout: { x: 0, y: 0, w: "3/3/2", h: 12 },
              widget: {
                name: "EodashItemCatalog",
                properties: {
                  stacEndpoint: SCENES_STAC_API,
                  datetimeFilter: true,
                  // Hides the layout switcher; there is only one template.
                  layoutTarget: "",
                },
              },
            },
        },
        {
          defineWidget: () =>
            window.eodashStore.actions.shouldShowChartWidget() && {
              id: "Chart",
              type: "internal",
              title: "Chart",
              layout: { x: "3/3/2", y: 8, w: "6/6/8", h: 4 },
              widget: { name: "EodashChart" },
            },
        },
      ],
    },
  },
});
