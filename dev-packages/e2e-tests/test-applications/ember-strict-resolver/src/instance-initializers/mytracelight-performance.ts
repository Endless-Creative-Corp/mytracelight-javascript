import type ApplicationInstance from '@ember/application/instance';
import * as MyTraceLight from '@mytracelight/ember';

export function initialize(appInstance: ApplicationInstance): void {
  MyTraceLight.instrumentAppInstancePerformance(appInstance, {
    minimumRunloopQueueDuration: 0,
    minimumComponentRenderDuration: 0,
  });
}

export default {
  initialize,
  name: 'mytracelight-performance',
};
