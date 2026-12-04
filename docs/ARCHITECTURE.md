# HYM Pro Architecture Guide

This guide describes the current repository structure and a safe workflow for understanding, changing, testing, and releasing HYM Pro. It is documentation, not a claim that every part of the application has already been modularized.

## 1. Runtime flow

```text
Browser bookmark / hosted loader
            |
            v
      built hym-pro.js
            |
            v
       src/entry.js
            |
            v
 src/core/legacy-core.js
            |
            +---- focused modules in src/modules/
            |
            v
       HYM Pro HUD + page helpers
```

- `src/entry.js` is the application entry point. It exposes the `HYMPro` maintenance/backup API and starts the legacy core.
- `src/core/legacy-core.js` is currently the main integration point. It initializes the HUD, connects modules, detects the current form step, and coordinates user-triggered actions.
- `src/modules/` contains extracted responsibilities. A module is imported by the core (or another module) and receives dependencies through function arguments where applicable.
- `scripts/build.mjs` creates the distributable bundle used by the bookmark/release flow.
- `tests/` contains Node.js behavior tests. GitHub Actions runs checks, tests, and build on the configured events.

## 2. Current module map

| File | Responsibility |
|---|---|
| `src/modules/backup.js` | Export, download, validate, and import supported HYM Pro browser-storage backup data. |
| `src/modules/config-defaults.js` | Legacy configuration/session defaults and storage helpers. |
| `src/modules/dom-utils.js` | Shared DOM visibility, text normalization, and browser-page utilities. |
| `src/modules/economic-randomizer.js` | Expense allocation calculation. |
| `src/modules/form-controls.js` | Find and interact with form inputs, selects, checkboxes, and radio groups. |
| `src/modules/form-detection.js` | Identify the currently visible application form step. |
| `src/modules/form-inspection.js` | Inspect family-member cards and required fields. |
| `src/modules/hud-position.js` | HUD dragging, saved position, and viewport bounds. |
| `src/modules/hud-styles.js` | HUD CSS styles. |
| `src/modules/hud-ui-utils.js` | Shared HUD labels and UI helper functions. |
| `src/modules/nid-autofill.js` | Applicant/member identity-field filling helpers. |
| `src/modules/nid-parser.js` | Parse identity text and normalize identity/date values. |
| `src/modules/automation-observer.js` | Observe page changes and coordinate step/timer refresh callbacks. |
| `src/modules/automation-queue.js` | Serialize asynchronous HUD automation tasks and handle errors/progress cleanup. |
| `src/modules/step-autofill.js` | Family, contact, and bank step autofill helpers. |
| `src/modules/timer.js` | Timer state, formatting, persistence, and controls. |
| `src/modules/ui-assets.js` | HUD icon assets and motivational quote content. |
| `src/modules/version.js` | Application name and version constants. |

The authoritative details are the current source files. If code changes, update this table.

## 3. What is not fully separated yet

The legacy core is still substantial. It contains HUD rendering and step-specific UI construction, event wiring, and parts of the automation orchestration. The extracted modules are used by the core, but this is not yet a fully independent plugin architecture.

Do not move a large block out of `legacy-core.js` just to make the file shorter. First identify its inputs, outputs, storage keys, event listeners, timing, and callers. Extract one responsibility at a time and preserve behavior.

## 4. How to locate a feature

1. Start with the visible behavior (for example, timer, theme, NID paste, family step).
2. Search the repository for its visible label, function name, storage key, or DOM ID.
3. Check where the relevant module is imported and called in `legacy-core.js`.
4. Read the module and its tests before changing it.
5. Trace any persistent key (the legacy `dss_*` keys are compatibility-sensitive).
6. If the behavior is still implemented inside the core, document that before proposing extraction.

Useful GitHub search terms include `dhClk`, `fillFamilyDetails`, `dss_v2_cfg`, `detectFormStep`, and the exact Bengali HUD label.

## 5. Safe feature development workflow

For every proposed feature:

1. **Write a feature brief:** user problem, expected behavior, where it appears, and what it must never do.
2. **Check for existing behavior:** avoid duplicate buttons, duplicate event listeners, and conflicting storage.
3. **Design the smallest change:** prefer one focused module and a small integration point.
4. **Preserve compatibility:** do not rename/remove existing storage keys or change existing field order/timing without a tested migration plan.
5. **Add tests:** cover normal behavior, missing fields, failure paths, and compatibility-sensitive cases.
6. **Run checks:** `npm run check`, `npm test`, and `npm run build`.
7. **Review the diff:** ensure unrelated files and existing features were not changed.
8. **Use a pull request:** let CI pass and review the change before merging.
9. **Release only after validation:** use a new version tag; keep the previous known-good release for rollback.

A feature is not complete just because the bundle builds. It also needs behavior tests and, where website DOM behavior is involved, a safe live regression check.

## 6. Feature request template

Copy and fill in this template (plain language is fine):

```text
Feature name:
What problem should it solve?
Where should it appear in HYM Pro?
What should happen when I press/use it?
What should it never do?
Does it need to save settings/data?
How can I tell it worked?
```

The project maintainer can turn a plain-language request into this technical plan. No code from the user is required.

## 7. Testing and commands

In a Node.js environment:

```bash
npm install
npm run check
npm test
npm run build
```

The GitHub Actions workflow is the remote validation source. Check the latest run attached to the branch or pull request and confirm every required job is successful. Do not describe a change as tested if only the source edit was committed.

## 8. Browser/live regression checklist

Use a test/staging environment or safe non-submitting test data wherever possible.

- Bookmark loader loads the released bundle.
- HUD appears once; re-running the loader does not create duplicate HUDs/timers/observers.
- Minimize, restore, drag, and saved HUD position work.
- Theme, size, and default settings save and persist after refresh.
- Timer start, pause/resume, reset, and completion behavior work.
- Form-step detection matches the visible step.
- Each autofill action fills only its intended fields and reports missing/unmatched fields.
- Backup export and restore work with a test backup.
- Browser console has no new uncaught errors.
- **Never click the final application submit button during regression testing.** Review every filled value manually.

A site Content Security Policy may block loading a remote script from a bookmark loader. A successful GitHub build does not prove the government portal will allow the loader.

## 9. Privacy, safety, and data compatibility

- Never commit real NID numbers, birth-registration numbers, phone numbers, bank details, passwords, cookies, access tokens, or private application data.
- Use synthetic test fixtures.
- Browser localStorage belongs to the user's browser profile; committing source code does not back it up.
- Export a HYM Pro backup before a release or migration.
- Keep the last known-good release available. Roll back by installing its published bookmarklet asset; do not rewrite Git history as a routine rollback.
- Autofill must remain user-reviewed. Do not add automatic submission of government applications.

## 10. Definition of done

A feature can be called complete only when:
- its expected behavior and non-goals are documented;
- implementation is integrated without duplicate handlers;
- automated tests cover the important behavior;
- CI check, test, and build jobs pass;
- the diff has been reviewed for unintended changes;
- safe live testing is complete when applicable;
- release notes and rollback version are clear.
