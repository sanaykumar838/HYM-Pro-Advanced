/**
 * Export/import HYM Pro browser-side data.
 * This backs up localStorage data separately from the source code in GitHub.
 */
const STORAGE_KEYS = [
  "dss_v2_cfg",
  "dss_hud_nid_v1",
  "dss_v2_ses",
  "dss_v2_tmr",
  "dss_v2_pos"
];

export function exportBackup() {
  const data = {};
  for (const key of STORAGE_KEYS) {
    const value = localStorage.getItem(key);
    if (value !== null) data[key] = value;
  }
  return {
    app: "HYM Pro",
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data
  };
}

export function downloadBackup() {
  const payload = JSON.stringify(exportBackup(), null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `hym-pro-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importBackupObject(backup) {
  if (!backup || backup.app !== "HYM Pro" || !backup.data || typeof backup.data !== "object") {
    throw new Error("এটি বৈধ HYM Pro backup নয়।");
  }
  for (const key of STORAGE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(backup.data, key)) {
      localStorage.setItem(key, String(backup.data[key]));
    }
  }
  return true;
}

export function getBackupKeys() {
  return [...STORAGE_KEYS];
}
