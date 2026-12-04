import test from "node:test";
import assert from "node:assert/strict";
import { makeRandomExpensePlan } from "../src/modules/economic-randomizer.js";
import { createNidParser } from "../src/modules/nid-parser.js";
import { detectFormStep } from "../src/modules/form-detection.js";
import { DEFAULT_CONFIG, DEFAULT_SESSION, readStorage, writeStorage } from "../src/modules/config-defaults.js";
import { getBackupKeys, exportBackup, importBackupObject } from "../src/modules/backup.js";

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
    "NID: 123456789012"
  ].join("\n"));

  assert.equal(parsed.bn, "রহিম");
  assert.equal(parsed.en, "Rahim");
  assert.equal(parsed.fBn, "করিম");
  assert.equal(parsed.fEn, "Karim");
  assert.equal(parsed.mBn, "আয়েশা");
  assert.equal(parsed.mEn, "Ayesha");
  assert.equal(parsed.dob, "05/07/1990");
  assert.equal(parsed.mob, "01712345678");
  assert.equal(parsed.nid, "123456789012");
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
