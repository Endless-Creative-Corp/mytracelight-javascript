import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles, runFileInNode }) => {
  runBundler();
  expect(readOutputFiles()).toMatchInlineSnapshot(`
    {
      "bundle-size-optimizations.js": "(() => {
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

      // src/bundle.js
      console.log(
        JSON.stringify({
          debug: false ? "a" : "b",
          trace: false ? "a" : "b",
          replayCanvas: true ? "a" : "b",
          replayIframe: true ? "a" : "b",
          replayShadowDom: true ? "a" : "b",
          replayWorker: true ? "a" : "b"
        })
      );

      // src/bundle.js?mytracelightDebugIdProxy=true
      var bundle_default = void 0;
    })();
    ",
    }
  `);

  const output = runFileInNode("bundle-size-optimizations.js");
  expect(output).toBe(
    '{"debug":"b","trace":"b","replayCanvas":"a","replayIframe":"a","replayShadowDom":"a","replayWorker":"a"}\n'
  );
});
