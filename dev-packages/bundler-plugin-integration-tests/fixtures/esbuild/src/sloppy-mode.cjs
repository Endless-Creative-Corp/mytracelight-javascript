globalThis.sloppyModePreserved =
  (function () {
    return this;
  })() === globalThis;

console.log(
  JSON.stringify({
    sloppyModePreserved: globalThis.sloppyModePreserved,
    releaseInjected: globalThis.MYTRACELIGHT_RELEASE?.id === "strict-mode-release",
    debugIdInjected: Object.keys(globalThis._mytracelightDebugIds || {}).length === 1,
  })
);
