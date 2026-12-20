export default {
  id: "explorer",
  brand: {
    noLayout: true,
    name: "Client or Serverless",
    font: { family: "Roboto" },
    theme: {
      colors: {
        primary: "#006699",
        secondary: "#ED561B",
        surface: "#f2f4f3",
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
          properties: { zoomToExtent: true },
        },
      },
      widgets: [
        {
          id: Symbol(),
          type: "internal",
          title: "Tools",
          layout: { x: 0, y: 0, w: "3/3/2", h: 1 },
          widget: {
            name: "EodashTools",
            properties: { showLayoutSwitcher: false },
          },
        },
        {
          defineWidget: (selectedSTAC) =>
            selectedSTAC
              ? {
                  id: "Layers",
                  type: "internal",
                  title: "Layers",
                  layout: { x: 0, y: 1, w: "3/3/2", h: 11 },
                  widget: { name: "EodashLayerControl" },
                }
              : null,
        },
        {
          defineWidget: (selectedSTAC) =>
            selectedSTAC
              ? {
                  id: "Datepicker",
                  type: "internal",
                  title: "Date",
                  layout: { x: "9/9/10", y: 0, w: "3/3/2", h: 6 },
                  widget: { name: "EodashDatePicker" },
                }
              : null,
        },
        {
          defineWidget: (selectedSTAC) =>
            window.eodashStore.actions.includesProcess(selectedSTAC)
              ? {
                  id: "Processes",
                  type: "internal",
                  title: "Processes",
                  layout: { x: "9/9/10", y: 6, w: "3/3/2", h: 6 },
                  widget: { name: "EodashProcess" },
                }
              : null,
        },
      ],
    },
  },
};