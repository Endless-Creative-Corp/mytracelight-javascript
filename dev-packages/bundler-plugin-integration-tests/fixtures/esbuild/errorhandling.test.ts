import { expect } from "vitest";
import { test } from "./utils";
import { withFakeMyTraceLightServer } from "../utils";

test(import.meta.url, async ({ runBundler }) => {
  await withFakeMyTraceLightServer((port) => {
    // Run bundler with fake server - should succeed despite server errors
    runBundler({
      FAKE_MYTRACELIGHT_PORT: port,
      MYTRACELIGHT_HTTP_MAX_RETRIES: "1", // Only retry once to avoid timeout
    });

    // If we get here, the build succeeded (didn't throw)
    expect(true).toBe(true);
  });
});
