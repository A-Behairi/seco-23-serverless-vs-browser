---
layout: home

hero:
  name: Client or Serverless
  text: Adaptive query placement
  tagline: Each query runs in the browser or in a serverless function, whichever is faster and cheaper at that moment.
  actions:
    - theme: brand
      text: Open the explorer
      link: /explorer/
    - theme: alt
      text: Documentation
      link: /docs/

features:
  - title: Browser path
    details: DuckDB-Wasm in a Web Worker. No server cost, but the data has to be downloaded first.
  - title: Serverless path
    details: Native DuckDB in a scale-to-zero Knative function. Reads data next to storage, billed per call.
  - title: Offload decider
    details: Estimates latency and cost of both paths per query and picks the cheaper one within the latency target.
---
