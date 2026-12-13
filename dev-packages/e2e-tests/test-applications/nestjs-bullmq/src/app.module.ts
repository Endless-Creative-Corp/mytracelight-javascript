import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import { MyTraceLightGlobalFilter, MyTraceLightModule } from '@mytracelight/nestjs/setup';
import { AppController } from './app.controller';
import { TestProcessor } from './jobs/test.processor';

@Module({
  imports: [
    MyTraceLightModule.forRoot(),
    BullModule.forRoot({
      connection: { host: 'localhost', port: 6379 },
    }),
    BullModule.registerQueue({ name: 'test-queue' }),
  ],
  controllers: [AppController],
  providers: [
    TestProcessor,
    {
      provide: APP_FILTER,
      useClass: MyTraceLightGlobalFilter,
    },
  ],
})
export class AppModule {}
