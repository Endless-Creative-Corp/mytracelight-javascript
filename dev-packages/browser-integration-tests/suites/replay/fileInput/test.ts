import { expect } from '@playwright/test';
import type { inputData } from '@sentry/rrweb';
import { IncrementalSource } from '@sentry/rrweb';
import { mytracelightTest } from '../../../utils/fixtures';
import type { IncrementalRecordingSnapshot } from '../../../utils/replayHelpers';
import {
  getIncrementalRecordingSnapshots,
  shouldSkipReplayTest,
  waitForReplayRequest,
} from '../../../utils/replayHelpers';

mytracelightTest.skip(shouldSkipReplayTest());

function isInputMutation(
  snap: IncrementalRecordingSnapshot,
): snap is IncrementalRecordingSnapshot & { data: inputData } {
  return snap.data.source == IncrementalSource.Input;
}

mytracelightTest(
  'should not capture file input mutations',
  async ({ forceFlushReplay, getLocalTestUrl, page, browserName }) => {
    // This seems to be flaky on webkit, so skipping there
    if (browserName === 'webkit') {
      mytracelightTest.skip();
    }

    const reqPromise0 = waitForReplayRequest(page, 0);

    const url = await getLocalTestUrl({ testDir: __dirname });

    await page.goto(url);

    const res = await reqPromise0;

    await page.setInputFiles('#file-input', {
      name: 'file.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('this,is,test'),
    });

    await forceFlushReplay();

    const snapshots = getIncrementalRecordingSnapshots(res).filter(isInputMutation);

    expect(snapshots).toEqual([]);
  },
);
