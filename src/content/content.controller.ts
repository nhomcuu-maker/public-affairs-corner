import { Body, Controller, Get, HttpCode, Param, Post, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { limitPerIp, sameSiteOnly } from '../common/request-guard';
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
  @HttpCode(200)
  report(
    @Param('businessCode') businessCode: string,
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    sameSiteOnly(req, res);
    limitPerIp(req, 'content-report', 5, 10 * 60_000);
    return this.service.reportError(businessCode, body ?? {});
  }
}
