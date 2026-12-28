---
layout: page
---

<script setup lang="ts">
import { onMounted } from "vue";
import { createExplorerConfig } from "./config";
import { selectDataset } from "./select-dataset";

onMounted(() => {
  selectDataset();
  import("@eodash/eodash/webcomponent");
});
</script>

<eo-dash
  style="display: block; height: calc(100dvh - var(--vp-nav-height))"
  :config.prop="createExplorerConfig"
/>
