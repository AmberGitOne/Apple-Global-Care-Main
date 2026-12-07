import { Module } from '@nestjs/common';
import { PatientCasesController } from './patient-cases.controller';
import { PatientCasesService } from './patient-cases.service';

@Module({
  controllers: [PatientCasesController],
  providers: [PatientCasesService],
  exports: [PatientCasesService],
})
export class PatientCasesModule {}
