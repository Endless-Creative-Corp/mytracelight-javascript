import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { MyTraceLightGlobalFilter, MyTraceLightModule } from '@mytracelight/nestjs/setup';
import { AppController } from './app.controller.js';
import { AppGateway, EventsGateway } from './app.gateway.js';

@Module({
  imports: [MyTraceLightModule.forRoot()],
  controllers: [AppController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: MyTraceLightGlobalFilter,
    },
    AppGateway,
    EventsGateway,
  ],
})
export class AppModule {}
