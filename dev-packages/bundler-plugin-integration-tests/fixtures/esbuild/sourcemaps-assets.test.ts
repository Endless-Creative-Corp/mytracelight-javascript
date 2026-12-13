import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles }) => {
  runBundler({ MYTRACELIGHT_TEST_RECORD_UPLOADED_SOURCES: "1" });
  const files = readOutputFiles();

  expect(Object.keys(files).sort()).toMatchInlineSnapshot(`
    [
      "chunk.js",
      "chunk.js.map",
      "entry1.js",
      "entry1.js.map",
      "entry2.js",
      "entry2.js.map",
      "mytracelight-cli-mock.json",
      "mytracelight-uploaded-sources.json",
    ]
  `);
  expect(JSON.parse(files["mytracelight-uploaded-sources.json"]!)).toMatchInlineSnapshot(`
    [
      [
        "mytracelight-debug-id-stub:_sentry-debug-id-injection-stub?mytracelight-module-id=00000000-0000-0000-0000-000000000000",
        "../../src/entry1.js",
        "../../src/entry1.js",
      ],
    ]
  `);
  expect(files["mytracelight-cli-mock.json"]).toMatchInlineSnapshot(`
    "["release","create","CURRENT_SHA","--project","fake-project"],
    ["release","set-commits","CURRENT_SHA"],
    ["release","finalize","CURRENT_SHA"],
    ["sourcemap","upload","-p","fake-project","--release","CURRENT_SHA","mytracelight-bundler-plugin-upload-path"],
    "
  `);
});
