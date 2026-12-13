import Route from '@ember/routing/route';
import * as MyTraceLight from '@mytracelight/ember';

export default class ReplayRoute extends Route {
  async beforeModel(): Promise<void> {
    const { replayIntegration } = MyTraceLight;
    const client = MyTraceLight.getClient();
    if (client && !client.getIntegrationByName('Replay')) {
      client.addIntegration(replayIntegration());
    }
  }
}
