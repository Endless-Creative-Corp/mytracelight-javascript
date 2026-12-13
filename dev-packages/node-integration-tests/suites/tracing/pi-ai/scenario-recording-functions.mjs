import * as MyTraceLight from '@mytracelight/node';
import { createModels } from '@earendil-works/pi-ai/models';
import { fauxAssistantMessage, fauxProvider } from '@earendil-works/pi-ai/providers/faux';

const faux = fauxProvider({ provider: 'faux', models: [{ id: 'faux-model' }] });
const models = createModels();
models.setProvider(faux.provider);
faux.setResponses([fauxAssistantMessage('Paris.'), fauxAssistantMessage('Paris.'), fauxAssistantMessage('Paris.')]);

const ask = content => ({ messages: [{ role: 'user', content, timestamp: Date.now() }] });

await MyTraceLight.startSpan({ name: 'pi-ai-test' }, async () => {
  const model = faux.getModel();
  await MyTraceLight.withScope(async scope => {
    scope.setTag('privacy', 'public');
    await models.complete(model, ask('public'));
  });
  await MyTraceLight.withScope(async scope => {
    scope.setTag('privacy', 'private');
    await models.complete(model, ask('private'));
    const events = models.stream(model, ask('public'));
    scope.setTag('privacy', 'public');
    for await (const _event of events) {
      // drain
    }
  });
});
