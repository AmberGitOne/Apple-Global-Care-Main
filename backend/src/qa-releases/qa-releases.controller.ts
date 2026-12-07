import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { QaStatus } from '@prisma/client';
import { CreateQaReleaseDto } from './dto/create-qa-release.dto';
import { QaReleasesService } from './qa-releases.service';

@ApiTags('qa-releases')
@Controller('qa-releases')
export class QaReleasesController {
  constructor(private qaReleasesService: QaReleasesService) {}

  @Post()
  create(@Body() dto: CreateQaReleaseDto) {
    return this.qaReleasesService.create(dto);
  }

  @Get()
  findAll(@Query('status') status?: QaStatus) {
    return this.qaReleasesService.findAll(status);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.qaReleasesService.findOne(id);
  }

  @Post(':id/checks')
  addCheck(
    @Param('id') id: string,
    @Body() body: { label: string; detail?: string; passed: boolean },
  ) {
    return this.qaReleasesService.addCheck(id, body.label, body.detail, body.passed);
  }

  @Patch(':id/status')
  setStatus(
    @Param('id') id: string,
    @Body() body: { status: QaStatus; quarantineReason?: string },
  ) {
    return this.qaReleasesService.setStatus(id, body.status, body.quarantineReason);
  }
}
