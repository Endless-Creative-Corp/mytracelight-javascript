import * as MyTraceLight from '@mytracelight/node';
import { tracingChannel } from 'node:diagnostics_channel';

MyTraceLight.init({ tracesSampleRate: 0 });

let loads = 0;
let injections = 0;
MyTraceLight.getClient().on('orchestrion.module-injected', moduleName => {
  if (moduleName === 'dataloader') {
    injections++;
  }
});
tracingChannel('orchestrion:dataloader:load').start.subscribe(() => {
  loads++;
});

const { default: DataLoader } = await import(
  `${import.meta.resolve('dataloader')}${process.argv[2] ?? '?instrumentation-test'}`
);
const value = await new DataLoader(async keys => keys).load('real-key');
await MyTraceLight.close(1000);
process.stdout.write(JSON.stringify([{ value, loads, injections }]));
