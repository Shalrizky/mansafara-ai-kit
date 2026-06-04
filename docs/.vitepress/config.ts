import { defineConfig } from "vitepress";

export default defineConfig({
  title: "Mansafara AI Kit",
  description: "Safe, repeatable AI coding-agent setup for OpenCode, Codex, RTK, Caveman, and reusable skills.",
  appearance: "dark",
  cleanUrls: true,
  lastUpdated: true,
  srcDir: ".",
  themeConfig: {
    logo: "/logo.svg",
    nav: [
      { text: "User Docs", link: "/user/getting-started" },
      { text: "Developer Docs", link: "/developer/architecture" },
      { text: "Commands", link: "/user/commands" },
      { text: "Packs", link: "/user/packs" }
    ],
    sidebar: {
      "/user/": [
        {
          text: "Start Here",
          items: [
            { text: "Getting Started", link: "/user/getting-started" },
            { text: "Install And First Choice", link: "/user/install-and-first-choice" },
            { text: "Install Routes", link: "/user/install-routes" },
            { text: "Flags Reference", link: "/user/flags" },
            { text: "New Project", link: "/user/new-project" },
            { text: "Existing Project", link: "/user/existing-project" },
            { text: "OpenCode", link: "/user/opencode" },
            { text: "Codex", link: "/user/codex" },
            { text: "Troubleshooting", link: "/user/troubleshooting" }
          ]
        },
        {
          text: "Commands",
          items: [
            { text: "Commands Overview", link: "/user/commands" },
            { text: "doctor", link: "/user/commands/doctor" },
            { text: "init", link: "/user/commands/init" },
            { text: "audit", link: "/user/commands/audit" },
            { text: "add", link: "/user/commands/add" },
            { text: "remove", link: "/user/commands/remove" },
            { text: "target", link: "/user/commands/target" },
            { text: "switch", link: "/user/commands/switch" },
            { text: "rtk", link: "/user/commands/rtk" },
            { text: "caveman", link: "/user/commands/caveman" },
            { text: "docs", link: "/user/commands/docs" },
            { text: "sync", link: "/user/commands/sync" }
          ]
        },
        {
          text: "Packs",
          items: [
            { text: "Packs Overview", link: "/user/packs" },
            { text: "RTK", link: "/user/packs/rtk" },
            { text: "Caveman", link: "/user/packs/caveman" },
            { text: "Hallmark", link: "/user/packs/hallmark" },
            { text: "Taste Skill", link: "/user/packs/taste-skill" },
            { text: "Superpowers", link: "/user/packs/superpowers" },
            { text: "ECC", link: "/user/packs/ecc" },
            { text: "CodeGraph", link: "/user/packs/codegraph" },
            { text: "Understand Anything", link: "/user/packs/understand-anything" }
          ]
        }
      ],
      "/developer/": [
        {
          text: "Developer Docs",
          items: [
            { text: "Developer Setup", link: "/developer/getting-started" },
            { text: "Architecture", link: "/developer/architecture" },
            { text: "Project Structure", link: "/developer/project-structure" },
            { text: "Adding Packs", link: "/developer/adding-packs" },
            { text: "Adding Commands", link: "/developer/adding-commands" },
            { text: "Testing", link: "/developer/testing" },
            { text: "Docs Maintenance", link: "/developer/docs-maintenance" }
          ]
        }
      ]
    },
    search: {
      provider: "local"
    },
    socialLinks: [],
    footer: {
      message: "Native-first. Safe by default. Managed by lockfiles.",
      copyright: "Mansafara AI Kit"
    }
  }
});
