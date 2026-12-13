import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import * as MyTraceLight from '@mytracelight/nestjs';
import { tap } from 'rxjs';

@Injectable()
export class ExampleInterceptor1 implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    MyTraceLight.startSpan({ name: 'test-interceptor-span-1' }, () => {});
    return next.handle().pipe(
      tap(() => {
        MyTraceLight.startSpan({ name: 'test-interceptor-span-after-route' }, () => {});
      }),
    );
  }
}
