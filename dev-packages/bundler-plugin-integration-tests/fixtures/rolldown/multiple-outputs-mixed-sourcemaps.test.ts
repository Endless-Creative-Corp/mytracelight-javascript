import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles }) => {
  runBundler();
  const files = readOutputFiles();

  expect(Object.keys(files).sort()).toMatchInlineSnapshot(`
    [
      "common.cjs",
      "common.mjs",
      "common.mjs.map",
      "entry1.cjs",
      "entry1.mjs",
      "entry1.mjs.map",
      "entry2.cjs",
      "entry2.mjs",
      "entry2.mjs.map",
      "mytracelight-cli-mock.json",
    ]
  `);
  // The two outputs write at the same time, so the order of the CLI calls varies.
  expect(files["mytracelight-cli-mock.json"]!.trim().split("\n").sort()).toMatchInlineSnapshot(`
    [
      "["--auth-token","***","releases","finalize","CURRENT_SHA","--org","fake-org"],",
      "["--auth-token","***","releases","finalize","CURRENT_SHA","--org","fake-org"],",
      "["--auth-token","***","releases","new","CURRENT_SHA","--org","fake-org","--project","fake-project"],",
      "["--auth-token","***","releases","new","CURRENT_SHA","--org","fake-org","--project","fake-project"],",
      "["--auth-token","***","releases","set-commits","CURRENT_SHA","--auto","--ignore-missing","--ignore-empty","--org","fake-org"],",
      "["--auth-token","***","releases","set-commits","CURRENT_SHA","--auto","--ignore-missing","--ignore-empty","--org","fake-org"],",
      "["--auth-token","***","sourcemaps","upload","mytracelight-bundler-plugin-upload-path","--release","CURRENT_SHA","--org","fake-org","--project","fake-project"],",
      "["--auth-token","***","sourcemaps","upload","mytracelight-bundler-plugin-upload-path","--release","CURRENT_SHA","--org","fake-org","--project","fake-project"],",
    ]
  `);
});
