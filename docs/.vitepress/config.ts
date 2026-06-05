import { defineConfig } from "vitepress";

export default defineConfig({
  title: "Mansafara AI Kit",
  description: "Safe setup CLI for OpenCode and Codex with shared project skills, RTK, Caveman, Superpowers, and Hallmark.",
  lang: "en-US",
  cleanUrls: true,
  lastUpdated: true,

  themeConfig: {
    nav: [
      { text: "Guide", link: "/user/quickstart" },
      { text: "Commands", link: "/user/commands" },
      { text: "Config", link: "/developer/mansa-config" },
      {
        text: "v1",
        items: [
          { text: "Refactor plan", link: "/refactor/v1-simplification-plan" },
          { text: "Architecture", link: "/developer/architecture" }
        ]
      }
    ],

    sidebar: {
      "/user/": [
        {
          text: "Getting Started",
          items: [
            { text: "Quickstart", link: "/user/quickstart" },
            { text: "Commands", link: "/user/commands" },
            { text: "Flags", link: "/user/flags" },
            { text: "Project structure", link: "/user/structure" }
          ]
        },
        {
          text: "Targets",
          items: [
            { text: "OpenCode", link: "/user/opencode" },
            { text: "Codex", link: "/user/codex" }
          ]
        },
        {
          text: "Packs",
          items: [
            { text: "Overview", link: "/user/packs" },
            { text: "Superpowers", link: "/user/superpowers" },
            { text: "Hallmark", link: "/user/hallmark" }
          ]
        },
        {
          text: "Token Reducers",
          items: [
            { text: "RTK", link: "/user/rtk" },
            { text: "Caveman", link: "/user/caveman" }
          ]
        }
      ],
      "/developer/": [
        {
          text: "Internals",
          items: [
            { text: "Architecture", link: "/developer/architecture" },
            { text: "mansa.config.json", link: "/developer/mansa-config" },
            { text: "mansa.lock.json", link: "/developer/mansa-lock" },
            { text: "Source validation", link: "/developer/source-validation" }
          ]
        }
      ],
      "/refactor/": [
        {
          text: "Refactor",
          items: [
            { text: "v1 Simplification Plan", link: "/refactor/v1-simplification-plan" }
          ]
        }
      ]
    },

    socialLinks: [
      { icon: "github", link: "https://github.com/Shalrizky/mansafara-ai-kit" }
    ],

    search: {
      provider: "local"
    },

    footer: {
      message: "Safe by default. No file is changed until you confirm the plan.",
      copyright: "Mansafara AI Kit"
    }
  }
});
