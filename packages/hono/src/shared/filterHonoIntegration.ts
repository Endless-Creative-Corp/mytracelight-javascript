import type { Integration } from '@mytracelight/core';

export const filterHonoIntegration = (integration: Integration): boolean => integration.name !== 'Hono';
