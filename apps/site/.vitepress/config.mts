import { defineConfig } from "vitepress";

export default defineConfig({
  title: "Client or Serverless",
  description:
    "Adaptive query placement across browser and serverless functions",
  vue: {
    template: {
      compilerOptions: {
        isCustomElement: (tag) => tag === "eo-dash",
      },
    },
  },
  themeConfig: {
    nav: [
      { text: "Home", link: "/" },
      { text: "Explorer", link: "/explorer/" },
    ],
  },
});