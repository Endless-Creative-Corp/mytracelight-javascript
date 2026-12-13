import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { MyTraceLightGlobalFilter, MyTraceLightModule } from '@mytracelight/nestjs/setup';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { TestEventListener } from './listeners/test-event.listener';

@Module({
  imports: [MyTraceLightModule.forRoot(), EventEmitterModule.forRoot()],
  controllers: [EventsController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: MyTraceLightGlobalFilter,
    },
    EventsService,
    TestEventListener,
  ],
})
export class EventsModule {}
