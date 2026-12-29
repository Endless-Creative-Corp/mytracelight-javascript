import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles, runFileInNode }) => {
  runBundler();
  expect(readOutputFiles()).toMatchInlineSnapshot(`
    {
      "basic-sourcemaps.js": "(() => {
      // _mytracelight-injection-stub
      !(function() {
        try {
          var e = "undefined" != typeof globalThis ? globalThis : "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {};
          e.MYTRACELIGHT_RELEASE = { id: "CURRENT_SHA" };
        } catch (e2) {
        }
      })();

      // mytracelight-debug-id-stub:_mytracelight-debug-id-injection-stub?mytracelight-module-id=00000000-0000-0000-0000-000000000000
      !(function() {
        try {
          var e = "undefined" != typeof globalThis ? globalThis : "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {};
          var n = new e.Error().stack;
          n && (e._mytracelightDebugIds = e._mytracelightDebugIds || {}, e._mytracelightDebugIds[n] = "00000000-0000-0000-0000-000000000000", e._mytracelightDebugIdIdentifier = "mytracelight-dbid-00000000-0000-0000-0000-000000000000");
        } catch (e2) {
        }
      })();

      // src/basic.js
      console.log("hello world");

      // src/basic.js?mytracelightDebugIdProxy=true
      var basic_default = void 0;
    })();
    //# sourceMappingURL=basic-sourcemaps.js.map
    ",
      "basic-sourcemaps.js.map": "{"version":3,"sources":["../../_mytracelight-injection-stub","mytracelight-debug-id-stub:_mytracelight-debug-id-injection-stub?mytracelight-module-id=00000000-0000-0000-0000-000000000000","../../src/basic.js","../../src/basic.js"],"sourcesContent":["!function(){try{var e=\\"undefined\\"!=typeof globalThis?globalThis:\\"undefined\\"!=typeof window?window:\\"undefined\\"!=typeof global?global:\\"undefined\\"!=typeof self?self:{};e.MYTRACELIGHT_RELEASE={id:\\"CURRENT_SHA\\"};}catch(e){}}();","!function(){try{var e=\\"undefined\\"!=typeof globalThis?globalThis:\\"undefined\\"!=typeof window?window:\\"undefined\\"!=typeof global?global:\\"undefined\\"!=typeof self?self:{};var n=(new e.Error).stack;n&&(e._mytracelightDebugIds=e._mytracelightDebugIds||{},e._mytracelightDebugIds[n]=\\"00000000-0000-0000-0000-000000000000\\",e._mytracelightDebugIdIdentifier=\\"mytracelight-dbid-00000000-0000-0000-0000-000000000000\\");}catch(e){}}();","// eslint-disable-next-line no-console\\nconsole.log(\\"hello world\\");\\n","\\n              import \\"_mytracelight-debug-id-injection-stub\\";\\n              import * as OriginalModule from \\"./src/basic.js\\";\\n              export default OriginalModule.default;\\n              export * from \\"./src/basic.js\\";"],"mappings":";;AAAA,IAAC,WAAU;AAAC,QAAG;AAAC,UAAI,IAAE,eAAa,OAAO,aAAW,aAAW,eAAa,OAAO,SAAO,SAAO,eAAa,OAAO,SAAO,SAAO,eAAa,OAAO,OAAK,OAAK,CAAC;AAAE,QAAE,uBAAqB,EAAC,IAAG,2CAA0C;AAAA,IAAE,SAAOA,IAAE;AAAA,IAAC;AAAA,EAAC,GAAE;;;ACAzP,IAAC,WAAU;AAAC,QAAG;AAAC,UAAI,IAAE,eAAa,OAAO,aAAW,aAAW,eAAa,OAAO,SAAO,SAAO,eAAa,OAAO,SAAO,SAAO,eAAa,OAAO,OAAK,OAAK,CAAC;AAAE,UAAI,IAAG,IAAI,EAAE,QAAO;AAAM,YAAI,EAAE,wBAAsB,EAAE,yBAAuB,CAAC,GAAE,EAAE,sBAAsB,CAAC,IAAE,wCAAuC,EAAE,iCAA+B;AAAA,IAA0D,SAAOC,IAAE;AAAA,IAAC;AAAA,EAAC,GAAE;;;ACCja,UAAQ,IAAI,aAAa;;;ACEX,MAAO,gBAAuB;","names":["e","e"]}",
      "mytracelight-cli-mock.json": "["--auth-token","***","releases","new","CURRENT_SHA","--org","fake-org","--project","fake-project"],
    ["--auth-token","***","releases","set-commits","CURRENT_SHA","--auto","--ignore-missing","--ignore-empty","--org","fake-org"],
    ["--auth-token","***","releases","finalize","CURRENT_SHA","--org","fake-org"],
    ["--auth-token","***","sourcemaps","upload","mytracelight-bundler-plugin-upload-path","--release","CURRENT_SHA","--org","fake-org","--project","fake-project"],
    ",
    }
  `);

  const output = runFileInNode("basic-sourcemaps.js");
  expect(output).toBe("hello world\n");
});
