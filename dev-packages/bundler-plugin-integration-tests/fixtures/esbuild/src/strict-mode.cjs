"use strict";

globalThis.strictModePreserved =
  (function () {
    return this;
  })() === undefined;

console.log(
  JSON.stringify({
    strictModePreserved: globalThis.strictModePreserved,
    releaseInjected: globalThis.MYTRACELIGHT_RELEASE?.id === "strict-mode-release",
    debugIdInjected: Object.keys(globalThis._mytracelightDebugIds || {}).length === 1,
  })
);
