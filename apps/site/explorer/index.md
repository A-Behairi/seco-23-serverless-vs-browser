---
layout: page
---

<script setup>
import { onMounted } from "vue";
import { withBase } from "vitepress";

// Loaded here instead of in the theme so home and docs pages stay light; eodash also needs `window`, which SSR lacks.
onMounted(() => import("@eodash/eodash/webcomponent"));
</script>

<!-- <eo-dash
  style="display: block; height: calc(100dvh - var(--vp-nav-height))"
  :config="withBase('/configs/explorer.js')"
/> -->