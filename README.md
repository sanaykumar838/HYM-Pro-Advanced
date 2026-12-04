# HYM Pro — Advanced Modular Project

HYM Pro-এর মূল browser bookmarklet-কে ছোট ছোট JavaScript module-এ ভাগ করে build করার repository।

## Project structure

```text
HYM-Pro-Advanced/
├── src/
│   ├── entry.js
│   ├── core/
│   │   └── legacy-core.js
│   └── modules/
│       ├── backup.js
│       ├── config-defaults.js
│       ├── dom-utils.js
│       ├── economic-randomizer.js
│       ├── form-controls.js
│       ├── form-detection.js
│       ├── form-inspection.js
│       ├── hud-position.js
│       ├── hud-styles.js
│       ├── hud-ui-utils.js
│       ├── nid-autofill.js
│       ├── nid-parser.js
│       ├── automation-observer.js
│       ├── timer.js
│       ├── ui-assets.js
│       └── version.js
├── scripts/
│   └── build.mjs
├── .github/workflows/
│   └── build.yml
├── package.json
└── README.md
```

## আলাদা করা modules

| Module | কাজ |
|---|---|
| `config-defaults.js` | পুরোনো settings/session default ও localStorage helper |
| `hud-styles.js` | HUD-এর CSS |
| `ui-assets.js` | SVG icon ও বাংলা motivational quote |
| `timer.js` | Timer, pause/resume, reset ও completion popup |
| `form-detection.js` | কোন form step খোলা আছে তা শনাক্ত করা |
| `nid-parser.js` | NID/জন্মনিবন্ধন text parsing ও date/age helper |
| `form-controls.js` | Input, dropdown, checkbox ও radio control |
| `form-inspection.js` | Family member card ও required field শনাক্ত করা |
| `dom-utils.js` | DOM visibility, text normalization ও shared browser helper |
| `hud-position.js` | HUD drag, saved position ও screen boundary |
| `hud-ui-utils.js` | HUD step title ও ছোট button helper |
| `automation-observer.js` | DOM change, new-survey click ও timer refresh observer |
| `nid-autofill.js` | Applicant ও family member-এর NID field fill helper |
| `economic-randomizer.js` | ২,৫০০ টাকার random expense allocation |
| `backup.js` | Settings/session/timer/position backup ও restore |

## Build ও পরীক্ষা

Node.js environment-এ চালাও:

```bash
npm install
npm run check
npm run build
```

GitHub Actions-ও Pull Request ও main branch push-এ syntax check এবং build চালায়। সফল build-এর artifact Actions run থেকে পাওয়া যাবে।

## Backup

Build চালু হওয়ার পর browser console থেকে:

```js
HYMPro.backup.download()
```

Backup restore করতে JSON object দিয়ে:

```js
HYMPro.backup.import(backupObject)
```

Restore-এর পর page reload করো। Backup JSON-এর উৎস যাচাই করে নেবে।

## Compatibility ও সতর্কতা

- পুরোনো `dss_*` localStorage key এবং settings/session data compatibility বজায় রাখার চেষ্টা করা হয়েছে।
- Source code GitHub-এ থাকা মানে browser-এর localStorage data GitHub-এ সংরক্ষিত হওয়া নয়। আলাদা backup রাখতে হবে।
- Automation নির্দিষ্ট website-এর form/DOM structure-এর ওপর নির্ভর করে। Live application-এ ব্যবহার করার আগে test/staging-এ পরীক্ষা করো এবং submit করার আগে সব তথ্য যাচাই করো।
- Password, access token বা ব্যক্তিগত আবেদনকারীর তথ্য repository-তে commit করবে না।

## Migration status

Phase 2-তে UI/HUD assets, timer, form detection, NID parsing ও autofill, form controls, form inspection, DOM utilities, HUD positioning, automation observer এবং expense randomizer আলাদা modules-এ নেওয়া হয়েছে। প্রতিটি merged extraction-এর পর GitHub Actions syntax check ও bundle build সফল হয়েছে।

**এখনো `src/core/legacy-core.js`-এ HUD rendering, form-এর ধাপভিত্তিক autofill UI এবং automation/event orchestration-এর কিছু বড় অংশ আছে।** এগুলো পরবর্তী ধাপে dependency বুঝে একে একে আলাদা করা হবে; সবকিছু একসঙ্গে সরানো হবে না।

## পরবর্তী ধাপ

1. Step-wise autofill actions আলাদা module-এ নেওয়া।
2. HUD rendering/UI আলাদা করা।
3. Automation observer, click handler ও orchestration আলাদা করা।
4. Automated behavior tests এবং release/rollback ব্যবস্থা যোগ করা।


## Regression tests

Run the built-in Node.js behavior tests with:

```bash
npm test
```

The tests cover expense allocation totals and child-mode rules, NID parsing, form-step detection, legacy storage defaults, and backup compatibility. GitHub Actions runs these tests before every build.

## Versioned releases and rollback

Create a version tag (for example, `v1.0.1`) and push it to GitHub:

```bash
git tag v1.0.1
git push origin v1.0.1
```

The release workflow runs syntax checks, behavior tests, and the production build, then publishes both `hym-pro.js` and `hym-pro.bookmarklet.txt` as versioned GitHub Release assets.

To roll back, open the repository's **Releases** page, choose the last known-good version, download its `hym-pro.bookmarklet.txt`, and replace the currently installed bookmarklet with that version. This restores the previously built code without rewriting Git history or deleting browser storage. Keep a separate HYM Pro data backup before changing versions.


## Android tablet bookmark loader

After a versioned GitHub Release is published, copy the single line from `bookmark-loader.txt` into the URL field of a browser bookmark. The bookmark loads the latest `hym-pro.js` release asset, so the bookmark URL stays the same for future releases. Internet access is required. Some websites may block external scripts through their Content Security Policy; on those pages the loader may not run. Review all autofilled information yourself and do not use the loader to submit an application automatically.


## Architecture and feature development guide

For a practical map of the current codebase, module responsibilities, feature-development workflow, testing checklist, privacy rules, and definition of done, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). To propose a feature without writing code, use [docs/FEATURE_REQUEST_TEMPLATE.md](docs/FEATURE_REQUEST_TEMPLATE.md).


## Manual subscriptions

The manual payment subscription backend foundation, database migration, Edge Functions, security model, and setup requirements are documented in [docs/MANUAL_SUBSCRIPTIONS.md](docs/MANUAL_SUBSCRIPTIONS.md). The backend must be configured in a Supabase project before customer use; do not put the service-role key in the bookmarklet.
