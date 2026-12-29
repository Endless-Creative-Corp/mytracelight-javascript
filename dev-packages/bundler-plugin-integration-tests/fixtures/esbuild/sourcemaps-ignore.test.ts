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
        "mytracelight-debug-id-stub:_mytracelight-debug-id-injection-stub?mytracelight-module-id=00000000-0000-0000-0000-000000000000",
        "../../src/entry1.js",
        "../../src/entry1.js",
      ],
    ]
  `);
  expect(files["mytracelight-cli-mock.json"]).toMatchInlineSnapshot(`
    "["--auth-token","***","releases","new","CURRENT_SHA","--org","fake-org","--project","fake-project"],
    ["--auth-token","***","releases","set-commits","CURRENT_SHA","--auto","--ignore-missing","--ignore-empty","--org","fake-org"],
    ["--auth-token","***","releases","finalize","CURRENT_SHA","--org","fake-org"],
    ["--auth-token","***","sourcemaps","upload","mytracelight-bundler-plugin-upload-path","--release","CURRENT_SHA","--org","fake-org","--project","fake-project"],
    "
  `);
});
