import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { MyTraceLightGlobalFilter, MyTraceLightModule } from '@mytracelight/nestjs/setup';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [MyTraceLightModule.forRoot()],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: MyTraceLightGlobalFilter,
    },
  ],
})
export class AppModule {}
