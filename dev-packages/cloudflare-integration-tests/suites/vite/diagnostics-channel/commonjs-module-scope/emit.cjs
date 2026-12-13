// The code that the MyTraceLight Vite plugin injects into a CommonJS package (for example `express`), reduced to one event.
const { tracingChannel } = require('@mytracelight/cloudflare/orchestrion-diagnostics-channel');

const channel = tracingChannel('mytracelight-test:module-scope');
const context = { arguments: ['from a CommonJS module'] };

channel.start.runStores(context, () => {
  channel.end.publish(context);
});
