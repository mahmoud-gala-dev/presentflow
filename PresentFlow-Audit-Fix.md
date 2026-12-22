# PresentFlow 1.1 — Windows functional audit, repair and release prompt

Copy everything below into your coding agent with the extracted **source** directory open. Use a Windows 10 build 19041+ or Windows 11 x64 machine and a disposable browser profile for live checks.

---

Act as the senior Electron, Windows integration, Chrome MV3 and QA engineer responsible for this actual PresentFlow checkout. Your task is to inspect, execute, repair and independently retest all supported functions. Deliver working source, launch scripts, a fresh portable Windows x64 build, repeatable regression tests and an evidence-based Arabic Markdown report. Do not stop after a plan or a review.

## Operating boundaries

- Read applicable AGENTS.md, README.md, PresentFlow-Report-AR.md, package.json, the lockfile, native scripts, app, shared, extension and tests. Identify actual runtime entry points. Record the base revision when present. Preserve current edits, user projects and untracked files. Use an isolated user-data directory and disposable profiles. Do not delete or replace the user's live IndexedDB, existing builds or real project exports. Preserve the 1.0 JSON contract and Arabic RTL.
- Work locally. Do not publish, push, email, contact a client, access other people's meetings or store actual client URLs, credentials, screenshots or notes in the repository. Use a controlled local site with synthetic data. Do not disable browser or OS security controls, weaken the sandbox, override device policy or bypass signing warnings. Respect existing authorization for the per-user Windows bridge. If you need the owner for a new permission or receiver observation, continue every independent task and record the precise remaining step.
- Keep meeting content local. Never inject private dots, text, highlights, popups or hidden DOM into the shared website. Never add a capture hook, keylogger, recording, audio analysis, remote upload, analytics or API dependency. Do not claim absolute invisibility.

## Baseline and repair loop

1. Record OS build, architecture, scale, monitor arrangement, browser and Electron versions, Node/npm versions, PowerShell version, writable folders and disk space. Inspect scripts before running. Capture exit codes and logs with timestamps. Check clean extraction to a path containing spaces and Arabic characters.
2. Run the documented source setup, npm run check, npm test, npm run test:desktop, npm audit and TEST-ALL.cmd. Inspect the actual test output. Run RUN-PRESENTFLOW.cmd twice, validate clean startup, second instance focus, error handling and repeat launch with network disconnected after first setup. Keep baseline evidence separate from after-fix evidence.
3. For each problem capture the smallest reproducible case, expected behavior, observed behavior, source path and underlying cause. Add a failing regression test where practical, implement the smallest complete fix, rerun that case, then all related suites. Preserve assertions and privacy behavior. Do not replace a failed live test with a mock. Continue until reproducible failures are fixed or a real external dependency blocks them.
4. Add missing tests. Use Electron integration or Playwright where appropriate. Distinguish actual clicks from calls into JavaScript internals. Explicitly label simulated extension events. All real-site tests must use authorized accounts and reversible test data. Keep destructive tests inside disposable fixtures.

## Functional acceptance matrix

| Area | Required checks |
|---|---|
| Workspace | Empty launch, two projects on separate base paths, edit settings, language and RTL/LTR, light/dark, isolation, cancel deletion, confirmed deletion, restart, immediate close while typing, invalid form retention, storage error and recovery. |
| Editor | Page/slide CRUD, multiple slides per route, reorder only if supported, titles, duration, Arabic Markdown headings, lists, tables, code, quotes and emphasis, mixed text, inert HTML, offline image import/removal, invalid formats and size limits. Test checklist edits and persistence. |
| JSON | Valid export and reimport, previous schema, malformed JSON, duplicated IDs and routes, broken nextRoute, oversized inputs, unsupported URLs, large images, unknown values, no partial replacement on cancel/failure. Check export excludes the meeting scratchpad. |
| Prompt | Verified English prompt generation and copy for Arabic and English projects, subpath base and duration limits. Validate the generated JSON structure against the runtime validator. Never fabricate route evidence. |
| Route matching | Static, dynamic, wildcard, exact-vs-broad precedence, Arabic URLs, hashes, query filters, trailing slash, origin changes including ports, nested base and prefix collision, SPA back/forward and refresh, unknown URL, two tabs and two windows, focus change, disabled sync, manual match and resumption, race and stale timeout. |
| Windows host | Inspect HKCU keys and native manifest, validate chosen extension ID and UTF-8 Windows paths. With authorization run REGISTER.cmd then CHECK-BRIDGE.cmd. Verify native framing, real Chrome or Edge connection, path change, bad ID handling, app restart, browser restart, missing host recovery and authorized uninstall. Do not overwrite an existing user registration in a live profile. |
| Presenter | Move, resize, opacity, clicking through, restore via key, topmost behavior, scroll speed, focus/teleprompter, timer, progress, previous/next, first/last slide boundaries, meeting notes, switching projects and route clearing. Test collision of global shortcuts and recovery by reopening app. |
| Private points | Save, edit and remove points, open/close popup, 0 and 100 percent positions, up to 12 points, 13 rejected, text limits, change slide and monitor, scaling 100/125/150 percent, multiple screens including negative origins. Confirm no abandoned windows and no renderer errors. Document fixed screen positioning. |
| Emergency controls | Ctrl+Shift+F8 must hide workspace, presenter, points and popups together. Ensure Esc on focused presenter, hide button, Ctrl+Shift+M, click-through recovery, shortcut failure notice, closing and second instance work. Rehearsal must never display real content or respond to route updates with actual notes. |
| Packaging | Build via BUILD-WINDOWS.cmd in a fresh output path. Compare packaged modules and native scripts with the tested checkout. Check Electron licenses, file paths, lockfile, no user data or credentials. Test portable RUN-PRESENTFLOW.cmd on a clean Windows x64 profile without Node and without internet. Verify extension-folder buttons in both source and portable editions. Report signature status. |

## Receiver-side privacy gate

Use an explicitly authorized private Google Meet with a second device or independent observer, no external audience and only the synthetic rehearsal string PRIVATE • 4826. Ask for a human observation when this cannot be automated. Do not record without consent. Inspect actual receiver output, never infer privacy from the local preview, Electron flags or test doubles.

- Test Chrome tab sharing first. Move, resize, open the numbered point, expand the popup, type a harmless note, change site routes, change tabs, explicitly switch the shared tab, hide and restore. Check audience output for any private pixels, text, black rectangles, flicker or leak during transitions.
- Repeat separately for browser window and entire display only if authorized and safe. Stop sharing on leakage. Report every mode independently with OS/browser versions and observations. Never generalize a pass to another mode or machine.
- Missing receiver evidence is BLOCKED. Treat confirmed leakage, data loss or a launcher that fails on a supported clean system as a release blocker. Give a safe fallback and explain how to retest it. Do not mark an unobserved live case PASS.

## Deliverables

Write qa/REPORT-AR.md and qa/MATRIX.md with one row per case, unique ID, environment, input, expected/actual, evidence path, before/after status, fix reference and residual limitation. Allowed statuses are PASS, FAIL, BLOCKED and NOT RUN. Reconcile totals. Save sanitized logs under qa/evidence/. Separate product defects from missing prerequisites. Include exact restart and rollback steps, modified files, dependency changes, final commands and exit codes. Deliver updated complete source and a new portable folder under dist/ with checksums. State whether the app is ready for local use and whether each specific sharing mode was verified. Close with concise Arabic owner instructions. Do not claim full readiness on the basis of unit tests.
