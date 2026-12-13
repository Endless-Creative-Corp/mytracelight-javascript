import { instrumentCron } from './cron';
import { instrumentNodeCron } from './node-cron';
import { instrumentNodeSchedule } from './node-schedule';

/** Methods to instrument cron libraries for MyTraceLight check-ins */
export const cron = {
  // oxlint-disable-next-line typescript/no-deprecated
  instrumentCron,
  // oxlint-disable-next-line typescript/no-deprecated
  instrumentNodeCron,
  instrumentNodeSchedule,
};
