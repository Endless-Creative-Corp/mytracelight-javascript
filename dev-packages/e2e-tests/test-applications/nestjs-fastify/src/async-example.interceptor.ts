import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import * as MyTraceLight from '@mytracelight/nestjs';
import { tap } from 'rxjs';

@Injectable()
export class AsyncInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    MyTraceLight.startSpan({ name: 'test-async-interceptor-span' }, () => {});
    return Promise.resolve(
      next.handle().pipe(
        tap(() => {
          MyTraceLight.startSpan({ name: 'test-async-interceptor-span-after-route' }, () => {});
        }),
      ),
    );
  }
}
