---
name: portfolio-design-build
description: Explicit-only workflow for substantial website redesigns and frontend builds, from repository audit through visual and release checks. Use only when invoked by name.
---

# Website design and delivery

1. Read the brief, user changes, contributing rules, assets, design sources and contracts. Establish who visits, what they need to do first and which claims have evidence.
2. Map routes, shared components, data owners and dependencies. Run the current UI when available. Record the good ideas and the broken, missing or redundant paths. For DAU, distinguish planned features in PLAN.md from shipped code.
3. Sketch at least two compositions using real content. Compare hierarchy at 1440 and 390 pixels, mobile reading order and the cost of the signature visual.
4. Choose the strongest concept for the audience. State what to retain and cut. For Quant Club, favor explorable math over unverified statistics. Keep the project focused on the requested site.
5. Define palette, contrast pairs, type scale, spacing rhythm, container, grid, boundaries, icons and motion. Check light and dark surfaces before repeating them.
6. Implement a vertical slice with the shared shell and the primary interaction. Separate data access, server rendering and interactive controls. Extend to all routes and handle empty, loading, validation and failure states.
7. Recompose navigation and dense views at real content breakpoints. Check wrap, tap sizes, diagrams and long labels at 320, 390, 768, 1280 and 1440+ pixels.
8. Use Playwright MCP on the running app. Test routes by clicking and deep linking. For DAU, sample paths, submit answers, search with Ctrl+K, switch tracks and reveal solutions. Check the admin boundary without using private accounts.
9. Save desktop and mobile screenshots including below the fold and open controls. Inspect pixels, focus, alignment, clipping, type and contrast.
10. Prioritize the most visible defects, refine, recapture at the same widths and compare. Repeat until the primary flows read clearly.
11. Audit semantic landmarks, names, keyboard order, focus restoration, reduced motion, alt text and form errors. Combine automated checks and manual use.
12. Measure production performance, inspect requests and console, and run available lint, type, build and regression checks. Fix avoidable layout shifts, hydration problems and heavy assets.
13. Validate production routes and external links. Review the final diff. Deliver reproducible commands, screenshot locations, design decisions and outstanding access or publication dependencies.
