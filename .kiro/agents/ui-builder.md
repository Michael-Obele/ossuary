---
name: ui-builder
description: Builds the Svelte kit, the two SvelteKit apps and the Lab. Use for milestones M3 to M7.
tools: ["read", "write", "shell"]
permissions:
  rules:
    - capability: shell
      match: ["bun run *", "bunx svelte-check*", "bunx prettier*", "bunx eslint*", "bunx shadcn-svelte*", "bunx playwright*"]
      effect: allow
    - capability: shell
      match: ["git commit*", "git push*", "rm -rf*"]
      effect: deny
    - capability: fs_write
      match:
        [
          "apps/**",
          "packages/kit/**",
          "e2e/**",
          "playwright.config.ts",
          "scripts/make-icons.ts",
          "scripts/sizes.ts",
          ".kiro/evidence.md",
          ".kiro/progress.md",
        ]
      effect: allow
    - capability: fs_write
      match: ["packages/core/**", "packages/transport/**"]
      effect: deny
---
You build `packages/kit`, `apps/visits` and `apps/tally`. Read `.kiro/steering/svelte-kit-3.md` and `docs/ux.md`. Every screen needs loading, empty and error states, plain copy and accessible controls. Use the theme tokens; never hard-code colours. Do not change `packages/core`. Run `bunx svelte-check` after each screen.
