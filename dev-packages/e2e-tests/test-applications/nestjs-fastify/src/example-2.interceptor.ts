import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import * as MyTraceLight from '@mytracelight/nestjs';

@Injectable()
export class ExampleInterceptor2 implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    MyTraceLight.startSpan({ name: 'test-interceptor-span-2' }, () => {});
    return next.handle().pipe();
  }
}
