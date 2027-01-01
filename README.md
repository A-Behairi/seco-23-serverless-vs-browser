<div align="center">

# Client or Serverless

**Adaptive Query Placement Across Browser and Serverless Functions**

194.151 Serverless Computing (VU) · TU Wien · Winter semester 2026/27 · Group 23

| Name               | Matriculation number |
| ------------------ | -------------------- |
| Ahmed Behairi      | e12407785            |
| Aladin Cemalovic   | e12515451            |
| Gordan Pendic      | e01607955            |
| Christian Proschek | e52201911            |

</div>

## Research question

In most web applications, the developer decides once, at design time, whether a function runs on a server or in the user's browser. Neither choice is right for every call. The browser incurs no server cost but must first download the data it processes. A serverless function reads the data close to where it is stored and returns only the result, but every invocation is billed, and after scaling to zero the first request waits for a cold start.

This project asks when a data query should run in the browser and when in a serverless function, and how much latency and cost a per-query decision saves compared with a fixed placement.

## Approach

A client-side offload decider estimates the latency and cost of both execution paths for each query, using the amount of data the query touches, the device, the network, and whether the function is likely to be warm. It then selects the cheaper path that meets the latency target.

|         | Browser path           | Serverless path                   |
| ------- | ---------------------- | --------------------------------- |
| Engine  | DuckDB-Wasm            | Native DuckDB                     |
| Runs in | Web Worker             | Scale-to-zero function on Knative |
| Data    | Parquet files in MinIO | Parquet files in MinIO            |

Both paths execute the same query templates over the same files, so any difference in the measurements comes from where the query runs, not from how it is computed.

The evaluation uses an Earth observation dashboard built on [eodash](https://github.com/eodash/eodash) over the Sentinel-2 L2A STAC-GeoParquet index. The prototype runs entirely on a local machine; cloud costs are derived from public price sheets.

## Repository structure

```
seco-23-serverless-vs-browser/
├── apps/
│   ├── query-fn/         # Python function with native DuckDB, deployed on Knative
│   └── site/             # VitePress site: home, documentation, /explorer with <eo-dash>
├── bench/                # experiment harness: browser sessions, device profiles, load generation
├── infra/                # k3d cluster, Knative with Kourier, autoscaler configuration, MinIO
├── packages/
│   ├── execution/        # run(template, params), footer index, DuckDB-Wasm worker,
│   │                     # byte-range cache
│   └── offload/          # offload decider: latency and cost model, picks browser or function per query
├── queries/              # SQL templates shared by both execution paths
└── stac/                 # eodash_catalog sources for the STAC catalog
```

## Setup

### Requirements

- Node.js 24 or later (required by eodash)
- pnpm 10 or later
- [uv](https://docs.astral.sh/uv/) (generates the STAC catalog)

### Install

```sh
pnpm install
pnpm catalog   # the explorer needs the generated catalog
```

Dependency build scripts are already approved in `pnpm-workspace.yaml` (`allowBuilds`), so no extra step is needed.

### Run the site

| Command        | Description                                                                              |
| -------------- | ---------------------------------------------------------------------------------------- |
| `pnpm dev`     | Start the development server at http://localhost:5173                                    |
| `pnpm build`   | Build the static site into `apps/site/.vitepress/dist`                                   |
| `pnpm preview` | Serve the production build locally                                                       |
| `pnpm catalog` | Generate the STAC catalog the explorer reads (requires [uv](https://docs.astral.sh/uv/)) |
| `pnpm check`   | Lint, type check and check formatting                                                    |
| `pnpm test`    | Run the unit tests                                                                       |
| `pnpm format`  | Format all files                                                                         |
