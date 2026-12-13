import { createWorkerGlobalSetup } from '@mytracelight-internal/test-utils/cloudflare';

export default createWorkerGlobalSetup({
  workerPrefix: 'e2e-flue-send-to-mytracelight',
  secrets: { OPENROUTER_API_KEY: 'E2E_OPENROUTER_API_KEY' },
});
