import test from "node:test";
import assert from "node:assert/strict";
import { makeRandomExpensePlan } from "../src/modules/economic-randomizer.js";
import { createNidParser } from "../src/modules/nid-parser.js";
import { detectFormStep } from "../src/modules/form-detection.js";
import { DEFAULT_CONFIG, DEFAULT_SESSION, readStorage, writeStorage } from "../src/modules/config-defaults.js";
import { getBackupKeys, exportBackup, importBackupObject } from "../src/modules/backup.js";
import { fillFamilyDetails, fillContactDetails, fillBankDetails } from "../src/modules/step-autofill.js";
import { createAutomationQueue } from "../src/modules/automation-queue.js";

test("expense allocation always totals 2,500 BDT and respects child mode", () => {
  for (let i = 0; i < 500; i++) {
    const withChild = makeRandomExpensePlan(true);
    assert.equal(withChild.e1 + withChild.e2 + withChild.edu + withChild.e3 + withChild.e4 + withChild.ig, 2500);
    assert.equal(withChild.edu, 500);
    assert.equal(withChild.ig, 0);

    const withoutChild = makeRandomExpensePlan(false);
    assert.equal(withoutChild.e1 + withoutChild.e2 + withoutChild.edu + withoutChild.e3 + withoutChild.e4 + withoutChild.ig, 2500);
    assert.equal(withoutChild.edu, 0);
    assert.ok(withoutChild.ig > 0);
  }
});

test("NID parser preserves Bengali and English name pairs and labeled identity data", () => {
  const parser = createNidParser({
    document: { querySelector: () => null },
    bn2en: value => String(value || "").replace(/[০-৯]/g, digit => "০১২৩৪৫৬৭৮৯".indexOf(digit)),
    norm: value => String(value || "").normalize("NFC").trim(),
    findInput: () => null
  });

  assert.deepEqual(parser.splitBi("রহিম (Rahim)"), { bn: "রহিম", en: "Rahim" });
  assert.equal(parser.fmtDob("০৫/০৭/১৯৯০"), "05/07/1990");

  const parsed = parser.parseNID([
    "নাম: রহিম (Rahim)",
    "পিতা: করিম (Karim)",
    "মাতা: আয়েশা (Ayesha)",
    "জন্ম তারিখ: 05/07/1990",
    "মোবাইল: 01712345678",
    "NID: 1234567890"
  ].join("\n"));

  assert.equal(parsed.bn, "রহিম");
  assert.equal(parsed.en, "Rahim");
  assert.equal(parsed.fBn, "করিম");
  assert.equal(parsed.fEn, "Karim");
  assert.equal(parsed.mBn, "আয়েশা");
  assert.equal(parsed.mEn, "Ayesha");
  assert.equal(parsed.dob, "05/07/1990");
  assert.equal(parsed.mob, "01712345678");
  assert.equal(parsed.nid, "1234567890");
});

test("form detection keeps the existing step priority and labels", () => {
  const detect = labels => detectFormStep({
    document: { querySelectorAll: () => [] },
    getMainText: () => "",
    hasVisibleLabel: keywords => (Array.isArray(keywords) ? keywords : [keywords]).some(k => labels.includes(k)),
    isVisible: () => false
  });

  assert.equal(detect(["খানাপ্রধানের সাথে সম্পর্ক"]), "s7");
  assert.equal(detect(["ক্ষুদ্র নৃগোষ্ঠী"]), "s6");
  assert.equal(detect(["জাতীয় পরিচয়পত্র যাচাই"]), "s1");
  assert.equal(detect([]), "other");
});

test("storage helpers retain defaults and merge saved values", () => {
  const values = new Map();
  globalThis.localStorage = {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };

  assert.deepEqual(readStorage("cfg", DEFAULT_CONFIG), DEFAULT_CONFIG);
  writeStorage("cfg", { thm: "oled" });
  assert.deepEqual(readStorage("cfg", DEFAULT_CONFIG), { ...DEFAULT_CONFIG, thm: "oled" });
  assert.equal(DEFAULT_SESSION.hasChild, false);
});

test("backup export/import remains limited to the legacy HYM storage keys", () => {
  const values = new Map([
    ["dss_v2_cfg", '{"thm":"sage"}'],
    ["unrelated", "leave-me-alone"]
  ]);
  globalThis.localStorage = {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value))
  };

  const backup = exportBackup();
  assert.equal(backup.app, "HYM Pro");
  assert.equal(backup.schemaVersion, 1);
  assert.deepEqual(Object.keys(backup.data), ["dss_v2_cfg"]);
  assert.deepEqual(getBackupKeys(), [
    "dss_v2_cfg", "dss_hud_nid_v1", "dss_v2_ses", "dss_v2_tmr", "dss_v2_pos"
  ]);

  values.clear();
  assert.equal(importBackupObject(backup), true);
  assert.equal(values.get("dss_v2_cfg"), '{"thm":"sage"}');
  assert.equal(values.has("unrelated"), false);
  assert.throws(() => importBackupObject({ app: "other", data: {} }), /বৈধ HYM Pro backup/);
});

test("step autofill helpers preserve field order, fallbacks, and wait timing", async () => {
  const calls = [];
  const setValue = (field, value) => { calls.push(["value", field, value]); return "✅"; };
  const setSelect = async (...args) => { calls.push(["select", ...args]); return "❌"; };
  const setRadio = async (...args) => { calls.push(["radio", ...args]); return "✅"; };
  const wait = async ms => { calls.push(["wait", ms]); };
  const progress = value => calls.push(["progress", value]);
  const document = {};

  const family = await fillFamilyDetails({
    saved: { fBn: "পিতা", fEn: "Father", mBn: "মাতা", mEn: "Mother", mob: "01700000000" },
    findInput: (...args) => { calls.push(["find", ...args]); return args[0]; },
    setValue, setSelect, religion: "ইসলাম", onProgress: progress
  });
  assert.equal(family, "F:✅/✅ M:✅/✅ Mob:✅ বিবাহ:❌ ধর্ম:❌");
  assert.deepEqual(calls.filter(x => x[0] === "progress").map(x => x[1]), [20, 65, 100]);
  assert.deepEqual(calls.filter(x => x[0] === "find").map(x => x[1]), [
    "পিতার নাম (বাংলা)", "পিতার নাম (ইংরেজি)", "মাতার নাম (বাংলা)", "মাতার নাম (ইংরেজি)", "মোবাইল নম্বর"
  ]);

  calls.length = 0;
  const contact = await fillContactDetails({
    document, postCode: "6752", village: "রুপসী",
    findInput: (...args) => { calls.push(["find", ...args]); return args[0]; },
    setValue, wait, setCheckbox: async (...args) => { calls.push(["checkbox", ...args]); return "✅"; },
    onProgress: progress
  });
  assert.equal(contact, "কোড:✅ গ্রাম:✅ একই:✅");
  assert.ok(calls.some(x => x[0] === "wait" && x[1] === 90));
  assert.deepEqual(calls.filter(x => x[0] === "progress").map(x => x[1]), [30, 75, 100]);

  calls.length = 0;
  const bank = await fillBankDetails({ document, branch: "শাহজাদপুর শাখা", setSelect, setRadio, wait, onProgress: progress });
  assert.equal(bank, "মালিকানা:✅ শাখা:❌");
  assert.equal(calls.filter(x => x[0] === "radio").length, 1);
  assert.ok(calls.some(x => x[0] === "wait" && x[1] === 110));
  assert.deepEqual(calls.filter(x => x[0] === "progress").map(x => x[1]), [40, 80, 100]);
});

test("automation queue serializes tasks and preserves error/progress callbacks", async () => {
  const events = [];
  const scheduled = [];
  const queue = createAutomationQueue({
    setStatus: value => events.push(["status", value]),
    setProgress: value => events.push(["progress", value]),
    schedule: (callback, delay) => scheduled.push({ callback, delay })
  });

  await Promise.all([
    queue.run(async () => { events.push(["task", 1]); }),
    queue.run(async () => { events.push(["task", 2]); })
  ]);
  await queue.run(async () => { throw new Error("test failure"); });

  assert.deepEqual(events.filter(x => x[0] === "task"), [["task", 1], ["task", 2]]);
  assert.ok(events.some(x => x[0] === "status" && x[1] === "Error: test failure"));
  assert.equal(scheduled.length, 3);
  assert.ok(scheduled.every(x => x.delay === 500));
  scheduled.forEach(x => x.callback());
  assert.equal(events.filter(x => x[0] === "progress" && x[1] === 0).length, 3);
});


test("NID autofill preserves applicant/member field mapping and identity-type wait", async () => {
  const { createNidAutofill } = await import("../src/modules/nid-autofill.js");
  const calls = [];
  const api = createNidAutofill({
    document: {},
    findInput: (label, scope) => ({ label, scope }),
    setValue: (field, value) => { calls.push(["value", field.label, value]); return "✅"; },
    fixNid13: value => value + "-fixed",
    setRadio: async (...args) => { calls.push(["radio", ...args]); return "✅"; },
    wait: async ms => calls.push(["wait", ms]),
    isVisible: () => true
  });
  const applicant = api.fillPrimaryNid({ bn: "রহিম", en: "Rahim", nid: "1234567890123", dob: "01/01/1990" });
  assert.equal(applicant.r1, "✅");
  assert.ok(calls.some(x => x[0] === "value" && Array.isArray(x[1]) && x[1].includes("জাতীয় পরিচিতি নম্বর") && x[2] === "1234567890123-fixed"));

  calls.length = 0;
  const member = await api.fillMemberNid({ bn: "করিম", en: "Karim", fBn: "পিতা", mBn: "মাতা", dob: "02/02/2000", nid: "12345678901234567", idType: "brc" }, {});
  assert.equal(member.r6, "✅");
  assert.ok(calls.some(x => x[0] === "radio" && x[1] === "পরিচয় পত্রের ধরন"));
  assert.ok(calls.some(x => x[0] === "wait" && x[1] === 240));
  assert.ok(calls.some(x => x[0] === "value" && Array.isArray(x[1]) && x[1].includes("জন্মনিবন্ধন নম্বর")));
});

test("automation observer updates step and preserves completion handling", async () => {
  const { createAutomationObserver } = await import("../src/modules/automation-observer.js");
  const events = [];
  const timer = { run: true, did: "", done: false, el: 0 };
  let step = "s1";
  const observer = createAutomationObserver({
    document: { activeElement: null },
    window: {},
    getDraftId: () => "draft-123",
    timer,
    getElapsed: () => 1500,
    saveTimer: () => events.push("save"),
    updateClock: () => events.push("clock"),
    showCompletion: () => events.push("complete"),
    resetTimer: () => events.push("reset"),
    getFamilyId: () => "family-1",
    detectForm: () => "s2",
    getCards: () => [],
    syncChild: () => events.push("sync"),
    getCurrentStep: () => step,
    setCurrentStep: value => { step = value; },
    getLastCount: () => -1,
    setLastCount: value => events.push(["count", value]),
    isConfigOpen: () => false,
    render: () => events.push("render"),
    hud: { contains: () => false },
    clampPosition: () => {},
    normalize: value => String(value || "")
  });
  observer.checkStep();
  assert.equal(step, "s2");
  assert.equal(timer.did, "draft-123");
  assert.ok(events.includes("save"));
  assert.ok(events.includes("render"));
});
