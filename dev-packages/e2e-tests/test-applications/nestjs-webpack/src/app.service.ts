import { Injectable } from '@nestjs/common';
import * as MyTraceLight from '@mytracelight/nestjs';

@Injectable()
export class AppService {
  testTransaction() {
    MyTraceLight.startSpan({ name: 'test-span' }, () => {
      MyTraceLight.startSpan({ name: 'child-span' }, () => {});
    });
  }

  testException(id: string) {
    throw new Error(`This is an exception with id ${id}`);
  }
}
