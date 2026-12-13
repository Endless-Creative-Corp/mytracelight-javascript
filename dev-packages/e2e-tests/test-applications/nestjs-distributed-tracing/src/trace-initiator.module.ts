import { Module } from '@nestjs/common';
import { MyTraceLightModule } from '@mytracelight/nestjs/setup';
import { TraceInitiatorController } from './trace-initiator.controller';
import { TraceInitiatorService } from './trace-initiator.service';

@Module({
  imports: [MyTraceLightModule.forRoot()],
  controllers: [TraceInitiatorController],
  providers: [TraceInitiatorService],
})
export class TraceInitiatorModule {}
