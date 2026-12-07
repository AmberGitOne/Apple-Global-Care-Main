import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { QueryDocumentsDto } from './dto/query-documents.dto';
import { SendDocumentDto } from './dto/send-document.dto';
import { DocumentsService } from './documents.service';

// Proforma Invoices live on the Accounts/Finance screen, Purchase Orders on
// the Sales/Supply-chain Purchasing screen — both share this one endpoint
// (distinguished by `type` in the body/query) since the template, PDF
// rendering and "send to customer/supplier" flow are identical either way.
@ApiTags('documents')
@Roles(Role.ADMIN, Role.DSALES, Role.DACCT, Role.DPROC)
@Controller('documents')
export class DocumentsController {
  constructor(private documentsService: DocumentsService) {}

  @Post()
  create(@Body() dto: CreateDocumentDto, @CurrentUser() user: AuthenticatedUser) {
    return this.documentsService.create(dto, user?.sub);
  }

  @Get()
  findAll(@Query() query: QueryDocumentsDto) {
    return this.documentsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.documentsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateDocumentDto) {
    return this.documentsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.documentsService.remove(id);
  }

  // Streams the rendered PDF directly — bypasses the global TransformInterceptor's
  // { data, meta } JSON envelope since this response body is binary, not JSON.
  @Get(':id/pdf')
  async downloadPdf(@Param('id') id: string, @Res() res: Response) {
    const { filename, buffer } = await this.documentsService.renderPdf(id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${filename}"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  @Post(':id/send')
  send(@Param('id') id: string, @Body() dto: SendDocumentDto) {
    return this.documentsService.send(id, dto);
  }
}
