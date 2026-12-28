# Quant Club DAU

Use the public name **Quant Club DAU**, including in titles, alt text and metadata. The supplied emblem is in public/quant-club.jpg. Preserve the interwoven geometry and the teal and navy color relationship when adapting it to different surfaces.

Read PLAN.md, the constitution and the affected specs under specs/001-dau-quant-platform before changing public behavior. Check status and protect local changes. Keep the existing Spec Kit workflows available. Use $portfolio-design-build explicitly for major website builds only.

## Design
Define the audience, first task and visual concept before implementing. Keep this a math-first student community with a distinctive identity. Use real mathematical diagrams and meaningful data. Avoid generic AI layouts, template grids, stock component defaults, invented activity, and decorative market numbers. Start with typography, aligned grids, whitespace, hierarchy and composition. Reuse tokens in globals.css and existing components. Review both themes.

## Engineering
Follow the App Router layout, strict TypeScript, npm lockfile, and repository naming. Prefer small server components. Isolate browser state and avoid dependencies and abstractions that add little. Preserve URLs, content, database contracts, permissions and integrations. Keep credentials server-side. Never expose unpublished rows. Validate inputs. Keep seed content and hosted records separate.

## Experience
Design for phones through large screens. Use semantic elements, keyboard-operable controls, visible focus, accessible labels, useful alt text, sufficient contrast and intentional reduced-motion behavior. Cover loading, empty, failure, success, disabled and pointer states. Keep simulations labeled and explain their units.

## Verification
Run npm run lint, npm run typecheck, npm run build and npm test. Inspect real browser output and screenshots on mobile, tablet, laptop and desktop. Exercise keyboard and touch paths, deep links, filters and navigation. Check overflow, console, failed requests, broken links, runtime performance, asset sizes and unexpected renders. Report the checks run and any missing live verification. Never push directly to main.
