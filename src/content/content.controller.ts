import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ContentService } from './content.service';

@Controller('api')
export class ContentController {
  constructor(private readonly service: ContentService) {}

  @Get('categories') categories(@Query('domain') domain?: string) {
    return this.service.categories(domain);
  }

  @Get('content') content(@Query('domain') domain?: string, @Query('q') query?: string) {
    return this.service.list(domain, query);
  }

  @Get('content/:businessCode') detail(@Param('businessCode') businessCode: string) {
    return this.service.detail(businessCode);
  }

  @Post('content/:businessCode/report')
  report(@Param('businessCode') businessCode: string, @Body() body: Record<string, unknown>) {
    return this.service.reportError(businessCode, body ?? {});
  }
}
