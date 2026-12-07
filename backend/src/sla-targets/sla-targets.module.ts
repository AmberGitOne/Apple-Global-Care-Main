import { Module } from '@nestjs/common';
import { SlaTargetsController } from './sla-targets.controller';
import { SlaTargetsService } from './sla-targets.service';

@Module({
  controllers: [SlaTargetsController],
  providers: [SlaTargetsService],
})
export class SlaTargetsModule {}
