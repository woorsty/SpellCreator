# Project Status

## Current State

**Status:** In Progress

**Current Phase:** Feature Implementation - Soundboard Rework (BagBard replication) - Complete

**Last Updated:** 2026-12-09

## Project Overview

SpellCreator is a DnD application for managing and supporting tabletop roleplaying sessions. The Soundboard module allows users to play ambient sounds and one-shot sound effects organized by scenes, replicated from the BagBard reference project (Pocket Bard style).

## Completed Work

- Soundboard reworked to match BagBard exactly:
  - SoundboardApp.tsx: main app, real audio URLs via `audioUrls.get(id)`, no EventTarget
  - SoundboardApp.css: BagBard color scheme, square pads, control bar
  - SoundGrid.tsx: categorized one-shot pads, no ambience section
  - SoundPad.tsx: square aspect-ratio pads, playing indicator top-right
  - SoundImport.tsx: NEW, sound import component
  - Settings.tsx: tabs, SoundImport integration, scene creation
  - SceneEditorInline.tsx: sound renaming, drag & drop, ambience playlists
  - SceneGrid.tsx: scene cards with mode badges
  - SceneModeControl.tsx: control bar with disabled state
  - Nav.tsx: navigation tabs
- Added `import React from "react"` to all JSX files (tsconfig uses `"jsx": "react"`)
- Deleted 3 outdated test files referencing old API (`isAmbience`, `onStopAllAmbience`)
- Wrote 28 new soundboard unit tests (SoundPad, SoundGrid, SceneModeControl, Nav)
- TypeScript type check: clean (no errors)
- Web package build: successful
- Test suite: 18/19 files pass, 94/107 tests pass; 5 pre-existing ConditionBadge failures unrelated to soundboard

## Current Work

- Soundboard rework complete

## Next Steps

- Code review of soundboard changes before merging to main
- Potential follow-up: volume slider per sound pad
- Potential follow-up: sound pad long-press context menu

## Open Issues

- ConditionBadge tests failing (pre-existing, unrelated to soundboard): text format changed from "3r" to "3⌛"
- @testing-library/jest-dom type definitions missing (pre-existing, affects `packages/i18n` build but not `apps/web`)

## Important Decisions

| Decision | Reason | Reference |
| -------- | ------ | --------- |
| Audio URLs stored in React state (Map) | Simple, works with IndexedDB blobs, no server needed | SoundboardApp.tsx |
| BagBard replication | User explicitly rejected Pocket Bard redesign, wants BagBard exactly | All soundboard files |
| `import React from "react"` | tsconfig uses `"jsx": "react"` not `"react-jsx"` | All JSX files |
| No jest-dom matchers in tests | `@testing-library/jest-dom` not installed; using plain DOM assertions | Soundboard test files |

## Known Risks

- Audio playback requires user gesture (browser autoplay policy) - first interaction must be a click
- IndexedDB storage may be cleared by browser privacy settings

## Notes for the Next Session

- Soundboard branch: feature/soundboard-rework
- All soundboard files are in apps/web/src/feature/soundboard/
- 28 soundboard unit tests pass, type check clean, web build successful
- Ready for code review before merging to main
