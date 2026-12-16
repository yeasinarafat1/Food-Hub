# Task 2: Record the real project structure in `AGENTS.md`

Status: Done
Date: 2026-12-16

## Request

Fill in `AGENTS.md` section 4 with the project's actual structure and align section 1's layout line with it.

## Analysis

- Section 4 was still the `(to be provided)` placeholder, so every later server task had no agreed folder map.
- Section 1 still described a `server/` folder that does not exist; the Express package is at the repository root.
- The real tree comes from the cloned repo plus the client scaffold from Task 1, so it can be written down exactly instead of invented.
- Docs only: no application code, no dependency and no file moves.

## Plan

1. Read the real tree of `src/`, `test/` and `client/`.
2. Update the `Layout` line in section 1.
3. Replace the section 4 placeholder with the tree and placement rules already implied by section 6.
4. Update `progress.md`.

## Files

- modify: `AGENTS.md` (section 1 layout line, section 4 folder structure and placement rules)
- create: `task/prompt2.md` (this record)
- modify: `progress.md` (task table and known issues)

## API and data changes

None.

## New dependencies

None.

## How to verify

- `AGENTS.md` section 4 lists every existing folder and file group of `src/`, `test/` and `client/`, with no folder that does not exist.
- `AGENTS.md` section 1 no longer mentions `server/`.
- `progress.md` shows Task 2 as done.

## Result

- Section 1 layout now reads: server at the root, React in `client/`, plans in `task/`, state in `progress.md`, mockups in `design/`.
- Section 4 now shows the real tree (server `src/*`, `test/`, `client/src/*`, `design/`, `task/`) plus placement rules for routes, controllers, services, schemas, middlewares, models, config, common, tests and the client layers.
- Known issues entry about the empty section 4 removed from `progress.md`.
