import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CreatePatientCaseDto } from './dto/create-patient-case.dto';
import { UpdatePatientCaseDto } from './dto/update-patient-case.dto';
import { AddTimelineEntryDto } from './dto/add-timeline-entry.dto';
import { PatientCasesService } from './patient-cases.service';

@ApiTags('patient-cases')
@Controller('patient-cases')
export class PatientCasesController {
  constructor(private patientCasesService: PatientCasesService) {}

  @Post()
  create(@Body() dto: CreatePatientCaseDto) {
    return this.patientCasesService.create(dto);
  }

  @Get()
  findAll() {
    return this.patientCasesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.patientCasesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePatientCaseDto) {
    return this.patientCasesService.update(id, dto);
  }

  @Post(':id/timeline')
  addTimelineEntry(@Param('id') id: string, @Body() dto: AddTimelineEntryDto) {
    return this.patientCasesService.addTimelineEntry(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.patientCasesService.remove(id);
  }
}
