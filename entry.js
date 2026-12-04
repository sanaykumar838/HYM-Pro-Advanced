import { startLegacyCore } from "./core/legacy-core.js";
import { HYM_PRO_NAME, HYM_PRO_VERSION } from "./modules/version.js";
import { downloadBackup, exportBackup, importBackupObject, getBackupKeys } from "./modules/backup.js";

// Expose maintenance helpers without changing the original HYM Pro interface.
window.HYMPro = Object.freeze({
  name: HYM_PRO_NAME,
  version: HYM_PRO_VERSION,
  backup: Object.freeze({
    export: exportBackup,
    download: downloadBackup,
    import: importBackupObject,
    keys: getBackupKeys
  })
});

startLegacyCore();
