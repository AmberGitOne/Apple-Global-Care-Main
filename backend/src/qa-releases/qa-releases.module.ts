import { Module } from '@nestjs/common';
import { QaReleasesController } from './qa-releases.controller';
import { QaReleasesService } from './qa-releases.service';

@Module({
  controllers: [QaReleasesController],
  providers: [QaReleasesService],
  exports: [QaReleasesService],
})
export class QaReleasesModule {}
