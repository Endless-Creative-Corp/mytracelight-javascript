import { MiddlewareConsumer, Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { MyTraceLightGlobalFilter, MyTraceLightModule } from '@mytracelight/nestjs/setup';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ExampleGlobalFilter } from './example-global.filter.js';
import { ExampleMiddleware } from './example.middleware.js';

@Module({
  imports: [MyTraceLightModule.forRoot(), ScheduleModule.forRoot()],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: MyTraceLightGlobalFilter,
    },
    {
      provide: APP_FILTER,
      useClass: ExampleGlobalFilter,
    },
  ],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(ExampleMiddleware).forRoutes('test-middleware-instrumentation');
  }
}
