import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { MyTraceLightGlobalFilter, MyTraceLightModule } from '@mytracelight/nestjs/setup';
import { AppController } from './app.controller';
import { MicroserviceController } from './microservice.controller';

@Module({
  imports: [
    MyTraceLightModule.forRoot(),
    ClientsModule.register([
      {
        name: 'MATH_SERVICE',
        transport: Transport.TCP,
        options: {
          host: '127.0.0.1',
          port: 3040,
        },
      },
    ]),
  ],
  controllers: [AppController, MicroserviceController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: MyTraceLightGlobalFilter,
    },
  ],
})
export class AppModule {}
