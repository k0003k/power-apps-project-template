# Architecture Decision Records

## Overview

This directory contains Architecture Decision Records (ADRs) for this project. ADRs are used to document important architectural decisions, their context, and consequences.

ADRs are managed in **per-screen folders**.

| Location | Contents |
|---|---|
| `docs/adr/<screen-id-lowercase>/` (e.g. `xx-01/`) | ADR files for the screen (`NNNN-<screen-id-lowercase>-title-with-hyphens.md`) and the screen index (`index-<screen-id-lowercase-without-hyphen>.md`, e.g. `index-xx01.md`) |
| `docs/adr/index.md` (this file) | Rules, the list of screen indexes, and the log of decisions not tied to a screen |

The consistency between a screen index and its ADR files (number, link, status, date) is checked by [`tools/check-consistency.mjs`](../../tools/README.md) (A1, A2).

## How to Use ADRs

1. Copy `template.md` (Japanese: `template.ja.md`) to create a new ADR
2. Place it in the screen folder and name the file `NNNN-<screen-id-lowercase>-title-with-hyphens.md` where NNNN is the next number in that screen index
3. Fill in all sections of the template
4. Add the ADR to the table in the screen index (`index-*.md`). If the screen has no index yet, create one and add it to "Screen Indexes" below
5. Submit for review as part of a pull request

## Screen Indexes

| Screen ID | Index | Description |
|---|---|---|
| (e.g. XX-01) | (e.g. link to `xx-01/index-xx01.md`) | (screen name) |

## Decision Log (not tied to a screen)

| Number | Title | Status | Date | Description |
|--------|-------|--------|------|-------------|
| 0000 | [Using ADRs](template.md) | Accepted | 2025-06-10 | Template for architecture decisions |

## ADR Statuses

- **Proposed**: A decision has been proposed but not yet reviewed
- **Accepted**: The decision has been accepted and is being implemented
- **Rejected**: The decision was rejected
- **Deprecated**: The decision was once accepted but is no longer relevant
- **Superseded**: The decision has been replaced by a newer decision
