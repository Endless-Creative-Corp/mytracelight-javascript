import type { Package } from './package';

export interface SdkInfo {
  name?: string;
  version?: string;
  integrations?: string[];
  packages?: Package[];
  settings?: {
    infer_ip?: 'auto' | 'never';
  };
}
