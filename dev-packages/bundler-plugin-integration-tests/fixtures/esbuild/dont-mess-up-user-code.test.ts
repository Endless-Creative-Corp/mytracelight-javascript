import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles, runFileInNode }) => {
  runBundler();
  expect(readOutputFiles()).toMatchInlineSnapshot(`
    {
      "index.js": "(() => {
      // _mytracelight-injection-stub
      !(function() {
        try {
          var e = "undefined" != typeof globalThis ? globalThis : "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {};
          e.MYTRACELIGHT_RELEASE = { id: "I am release!" };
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

      // src/import.js
      console.log("I am import!");

      // src/index.js
      console.log("I am index!");

      // src/index.js?mytracelightDebugIdProxy=true
      var index_default = void 0;
    })();
    //# sourceMappingURL=index.js.map
    ",
      "index.js.map": "{"version":3,"sources":["../../_mytracelight-injection-stub","mytracelight-debug-id-stub:_mytracelight-debug-id-injection-stub?mytracelight-module-id=00000000-0000-0000-0000-000000000000","../../src/import.js","../../src/index.js","../../src/index.js"],"sourcesContent":["!function(){try{var e=\\"undefined\\"!=typeof globalThis?globalThis:\\"undefined\\"!=typeof window?window:\\"undefined\\"!=typeof global?global:\\"undefined\\"!=typeof self?self:{};e.MYTRACELIGHT_RELEASE={id:\\"I am release!\\"};}catch(e){}}();","!function(){try{var e=\\"undefined\\"!=typeof globalThis?globalThis:\\"undefined\\"!=typeof window?window:\\"undefined\\"!=typeof global?global:\\"undefined\\"!=typeof self?self:{};var n=(new e.Error).stack;n&&(e._mytracelightDebugIds=e._mytracelightDebugIds||{},e._mytracelightDebugIds[n]=\\"00000000-0000-0000-0000-000000000000\\",e._mytracelightDebugIdIdentifier=\\"mytracelight-dbid-00000000-0000-0000-0000-000000000000\\");}catch(e){}}();","// eslint-disable-next-line no-console\\nconsole.log(\\"I am import!\\");\\n\\nexport {};\\n","import \\"./import\\";\\n\\n// eslint-disable-next-line no-console\\nconsole.log(\\"I am index!\\");\\n","\\n              import \\"_mytracelight-debug-id-injection-stub\\";\\n              import * as OriginalModule from \\"./src/index.js\\";\\n              export default OriginalModule.default;\\n              export * from \\"./src/index.js\\";"],"mappings":";;AAAA,IAAC,WAAU;AAAC,QAAG;AAAC,UAAI,IAAE,eAAa,OAAO,aAAW,aAAW,eAAa,OAAO,SAAO,SAAO,eAAa,OAAO,SAAO,SAAO,eAAa,OAAO,OAAK,OAAK,CAAC;AAAE,QAAE,uBAAqB,EAAC,IAAG,gBAAe;AAAA,IAAE,SAAOA,IAAE;AAAA,IAAC;AAAA,EAAC,GAAE;;;ACA9N,IAAC,WAAU;AAAC,QAAG;AAAC,UAAI,IAAE,eAAa,OAAO,aAAW,aAAW,eAAa,OAAO,SAAO,SAAO,eAAa,OAAO,SAAO,SAAO,eAAa,OAAO,OAAK,OAAK,CAAC;AAAE,UAAI,IAAG,IAAI,EAAE,QAAO;AAAM,YAAI,EAAE,wBAAsB,EAAE,yBAAuB,CAAC,GAAE,EAAE,sBAAsB,CAAC,IAAE,wCAAuC,EAAE,iCAA+B;AAAA,IAA0D,SAAOC,IAAE;AAAA,IAAC;AAAA,EAAC,GAAE;;;ACCja,UAAQ,IAAI,cAAc;;;ACE1B,UAAQ,IAAI,aAAa;;;ACAX,MAAO,gBAAuB;","names":["e","e"]}",
    }
  `);

  const output = runFileInNode("index.js");
  expect(output).toContain("I am import!");
  expect(output).toContain("I am index!");
});
