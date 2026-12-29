// fixme: this needs to be imported from @mytracelight/core, not @mytracelight/nuxt in dev mode (because of import-in-the-middle error)
// This could also be a problem with the specific setup of the pnpm E2E test setup, because this could not be reproduced outside of the E2E test.
import { setTag } from '@mytracelight/nuxt';

export default function useMyTraceLightTestTag(): void {
  setTag('test-tag', null);
}
