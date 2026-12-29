import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles, runFileInNode }) => {
  runBundler();
  expect(readOutputFiles()).toMatchInlineSnapshot(`
    {
      "basic.js": "//#region src/basic.js
    (function() {
    	try {
    		var e = "undefined" != typeof globalThis ? globalThis : "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {};
    		e.MYTRACELIGHT_RELEASE = { id: "CURRENT_SHA" };
    		var n = new e.Error().stack;
    		n && (e._mytracelightDebugIds = e._mytracelightDebugIds || {}, e._mytracelightDebugIds[n] = "00000000-0000-0000-0000-000000000000", e._mytracelightDebugIdIdentifier = "mytracelight-dbid-00000000-0000-0000-0000-000000000000");
    	} catch (e) {}
    })();
    console.log("hello world");
    //#endregion

    //# sourceMappingURL=basic.js.map",
      "basic.js.map": "{"version":3,"file":"basic.js","names":[],"sources":["../../src/basic.js"],"sourcesContent":["// eslint-disable-next-line no-console\\nconsole.log(\\"hello world\\");\\n"],"mappings":";;;;;;;;;AACA,QAAQ,IAAI,cAAc"}",
      "mytracelight-cli-mock.json": "["--auth-token","***","releases","new","CURRENT_SHA","--org","fake-org","--project","fake-project"],
    ["--auth-token","***","releases","set-commits","CURRENT_SHA","--auto","--ignore-missing","--ignore-empty","--org","fake-org"],
    ["--auth-token","***","releases","finalize","CURRENT_SHA","--org","fake-org"],
    ["--auth-token","***","sourcemaps","upload","mytracelight-bundler-plugin-upload-path","--release","CURRENT_SHA","--org","fake-org","--project","fake-project"],
    ",
    }
  `);

  const output = runFileInNode("basic.js");
  expect(output).toBe("hello world\n");
});
