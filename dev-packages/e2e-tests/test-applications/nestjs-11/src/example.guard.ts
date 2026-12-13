import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import * as MyTraceLight from '@mytracelight/nestjs';

@Injectable()
export class ExampleGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    MyTraceLight.startSpan({ name: 'test-guard-span' }, () => {});
    return true;
  }
}
