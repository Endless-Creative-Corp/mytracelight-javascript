import { createWorkerGlobalSetup } from '@mytracelight-internal/test-utils/cloudflare';

export default createWorkerGlobalSetup({ workerPrefix: 'e2e-send-to-mytracelight' });
