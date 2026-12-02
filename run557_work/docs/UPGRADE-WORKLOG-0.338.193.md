# Upgrade worklog — 0.338.193 RUN540

Date: 1 December 2026
Parent candidate: RUN539 / 0.338.192

## Messages header refinement

The Messages fixed header has been reduced to the title, search field and a compact horizontally scrolling icon-led inbox filter strip. The six existing filters remain visible through horizontal scrolling, with readable labels, count badges, accessible names, selected state and arrow-key navigation. The relationship action centre was moved into the scrollable inbox and condensed into a single row. This returns vertical space to conversation content without removing messaging functionality.

No messaging APIs, server authorization, delivery logic, database schema, migrations, wallet or financial behavior were changed.

## Verification

- RUN540 focused source contract: 11/11 passed.
- Full static suite: not yet run to completion.
- Dependency-backed TypeScript/Next.js build: not run; dependencies are not installed in the workspace.
- Physical Android/Pi Browser visual acceptance: not run.
- No Git push, Vercel deployment, Supabase mutation or migration application.

RUN540 is a review candidate and does not replace the user-designated source of truth unless accepted. Production remains NOT APPROVED.

## Coordinated release implementation steps

1. Inspected the existing Messages header, inbox filters, search component and filter-panel behaviour.
2. Confirmed the six existing filter states and their count sources before changing presentation.
3. Reduced the fixed header spacing and removed the heavy translucent backdrop treatment.
4. Kept conversation search persistently available at the top of the section.
5. Replaced the large filter panel entry with a compact horizontal chip strip.
6. Added distinct, recognizable icons while retaining visible text labels and accessible names.
7. Preserved unread, request and archive counts on their respective filters.
8. Preserved tab roles, selected state, left/right/Home/End keyboard navigation and active-filter clearing.
9. Moved relationship guidance into the scrollable inbox and condensed it into a single row.
10. Added a dedicated regression contract and registered it in static and prebuild verification.
11. Synchronized package, lockfile, in-app release identity, project truth and migration inventory metadata.
12. Ran the focused contract and project-truth checks; started the full static suite and recorded its remaining gate accurately.

**Source-level verification scope:** these checks validate source contracts and repository metadata only; they do not establish a successful browser render or physical-device acceptance.

**Required runtime:** Node.js 24.15.0 (`.nvmrc` and `engines.node`). The available workspace runtime is Node.js 22.16.0, so the supported-runtime prebuild and dependency-backed Next.js build must be run in the configured Node 24.15.0 environment.
