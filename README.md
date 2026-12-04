# HYM Pro — Advanced Modular Project

এই repository-তে HYM Pro-এর মূল bookmarklet logic প্রথম ধাপে অক্ষত রেখে modular build system তৈরি করা হয়েছে।

## Project structure

```text
HYM-Pro-Advanced/
├── src/
│   ├── entry.js
│   ├── core/
│   │   └── legacy-core.js
│   └── modules/
│       ├── backup.js
│       └── version.js
├── scripts/
│   └── build.mjs
├── tests/
├── .github/workflows/build.yml
├── package.json
└── README.md
```

## গুরুত্বপূর্ণ নিরাপত্তা নোট

- `src/core/legacy-core.js` হলো তোমার দেওয়া আসল Automation-এর সংরক্ষিত core। প্রথম ধাপে এর ভিতরের আচরণ rewrite করা হয়নি।
- `src/modules/backup.js` browser localStorage-এর HYM Pro settings/session/timer/position export ও import করার helper দেয়।
- GitHub-এ source code থাকলেও browser-এর localStorage data সেখানে নিজে থেকে সংরক্ষিত হয় না। আলাদা JSON backup রাখতে হবে।
- এই automation-টি নির্দিষ্ট ওয়েবসাইটের DOM/form structure-এর ওপর নির্ভর করতে পারে। Live website-এ ব্যবহারের আগে test/staging-এ পরীক্ষা করবে এবং তথ্য submit করার আগে যাচাই করবে।
- কোনো password, token, ব্যক্তিগত আবেদনকারীর তথ্য বা secret GitHub-এ commit করবে না।

## GitHub-এ শুরু

1. GitHub-এ `HYM-Pro-Advanced` নামে **Private** repository তৈরি করো।
2. এই ZIP-এর ভেতরের সব ফাইল repository-তে upload করো (folder structure অক্ষত রাখবে)।
3. প্রথম commit message দাও: `chore: preserve original HYM Pro core and add modular build`.
4. GitHub-এর **Actions** tab-এ `Build HYM Pro` workflow সফল হয়েছে কি না দেখো।
5. সফল হলে Actions run-এর Artifacts থেকে `hym-pro-build` নামের build artifact নামিয়ে নাও।

## Local build (যদি Node.js থাকে)

```bash
npm install
npm run check
npm run build
```

ফলাফল:
- `dist/hym-pro.js`
- `dist/hym-pro.bookmarklet.txt`

## Backup helper

Build চালু হওয়ার পর browser console থেকে:

```js
HYMPro.backup.download()
```

Backup restore করতে JSON ফাইলের object নিয়ে:

```js
HYMPro.backup.import(backupObject)
```

Restore-এর পর page reload করো। Import করার আগে backup JSON-এর উৎস যাচাই করবে।

## পরবর্তী migration plan

1. **Phase 1 (এই build):** original core preserve + project structure + build + backup helpers.
2. **Phase 2:** original code-এর UI/HUD, timer, DOM detection, form operations আলাদা modules-এ extract করা; প্রতিটি extraction-এর পর behavior test.
3. **Phase 3:** automated tests, release tags, changelog, rollback.
4. **Phase 4:** GitHub Pages বা অন্য trusted hosting থেকে versioned loader/deployment, যদি target website ও browser policy-তে উপযুক্ত হয়.

এখনই Phase 2-তে না গিয়ে প্রথমে এই preserved build-এর syntax/build validation এবং target website-এ manual smoke test সম্পন্ন করো।


## Phase 2 progress

- Extracted default configuration/session values and guarded localStorage read/write helpers into `src/modules/config-defaults.js`, preserving the existing storage keys and defaults.

- Extracted the HUD stylesheet verbatim into `src/modules/hud-styles.js`.
- `src/core/legacy-core.js` now imports the stylesheet module; the UI markup, timer, form detection, autofill, event handling, and automation behavior remain in the preserved core for later dependency-aware extraction.
- The syntax-check script now checks the new stylesheet module as well.
- Work is isolated on branch `phase-2/modular-ui-css`; `main` is unchanged.
