import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrescriptionStatus } from '@prisma/client';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import { QueryPrescriptionsDto } from './dto/query-prescriptions.dto';
import { PrescriptionsService } from './prescriptions.service';

@ApiTags('prescriptions')
@Controller('prescriptions')
export class PrescriptionsController {
  constructor(private prescriptionsService: PrescriptionsService) {}

  @Post()
  create(@Body() dto: CreatePrescriptionDto) {
    return this.prescriptionsService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryPrescriptionsDto) {
    return this.prescriptionsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.prescriptionsService.findOne(id);
  }

  @Patch(':id/status')
  setStatus(@Param('id') id: string, @Body('status') status: PrescriptionStatus) {
    return this.prescriptionsService.setStatus(id, status);
  }

  @Post(':id/checks')
  addCheck(
    @Param('id') id: string,
    @Body() body: { label: string; detail?: string; passed: boolean },
  ) {
    return this.prescriptionsService.addCheck(id, body.label, body.detail, body.passed);
  }

  @Post(':id/queries')
  askQuery(@Param('id') id: string, @Body('question') question: string) {
    return this.prescriptionsService.askQuery(id, question);
  }

  @Patch(':id/queries/:queryId')
  answerQuery(
    @Param('id') id: string,
    @Param('queryId') queryId: string,
    @Body('answer') answer: string,
  ) {
    return this.prescriptionsService.answerQuery(id, queryId, answer);
  }
}
