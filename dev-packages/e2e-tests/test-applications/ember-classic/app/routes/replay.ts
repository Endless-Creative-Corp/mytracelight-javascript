import Route from '@ember/routing/route';
import type { BrowserClient } from '@mytracelight/ember';
import * as MyTraceLight from '@mytracelight/ember';

export default class ReplayRoute extends Route {
  public async beforeModel(): Promise<void> {
    const { replayIntegration } = MyTraceLight;
    const client = MyTraceLight.getClient<BrowserClient>();
    if (client && !client.getIntegrationByName('Replay')) {
      client.addIntegration(replayIntegration());
    }
  }
}
