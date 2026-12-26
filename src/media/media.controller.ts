import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Put,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from '../auth/auth.service';
import { AdminGuard } from '../admin/admin.guard';
import { MediaService } from './media.service';
import { FormTemplateService } from './form-template.service';

function getToken(req: Request): string {
  const key = 'gds_session=';
  return (req.headers.cookie ?? '').split(';').map((x) => x.trim()).find((x) => x.startsWith(key))?.slice(key.length) ?? '';
}

function checkSameOrigin(req: Request): void {
  const origin = req.header('origin');
  const site = req.header('sec-fetch-site');
  if (site === 'cross-site') throw new ForbiddenException('Không chấp nhận yêu cầu từ website khác');
  if (!origin) {
    if (site !== 'same-origin') throw new ForbiddenException('Thiếu nguồn yêu cầu hợp lệ');
    return;
  }
  try {
    const url = new URL(origin);
    if (url.host !== req.header('host') || !['http:', 'https:'].includes(url.protocol)) {
      throw new Error('Origin không hợp lệ');
    }
  } catch {
    throw new ForbiddenException('Nguồn yêu cầu không hợp lệ');
  }
}

@Controller('api')
export class MediaController {
  constructor(
    private readonly media: MediaService,
    private readonly formTemplates: FormTemplateService,
    private readonly auth: AuthService,
  ) {}

  @Get('media/library')
  listLibrary(@Res({ passthrough: true }) res: Response) {
    res.setHeader('Cache-Control', 'no-store');
    return this.media.listLibrary();
  }

  @Get('media/file/:id')
  async serveFile(@Param('id') id: string, @Res() res: Response) {
    const file = await this.media.serveUploadedFile(id);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(file.buffer);
  }

  @Post('admin/media/upload')
  @UseGuards(AdminGuard)
  async upload(
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    checkSameOrigin(req);
    res.setHeader('Cache-Control', 'no-store');
    return this.media.uploadImage(await this.auth.profile(getToken(req)), body ?? {});
  }

  @Get('admin/content/:versionId/media')
  @UseGuards(AdminGuard)
  getVersionMedia(@Param('versionId') versionId: string, @Res({ passthrough: true }) res: Response) {
    res.setHeader('Cache-Control', 'no-store');
    return this.media.getVersionMedia(versionId);
  }

  @Put('admin/content/:versionId/media')
  @UseGuards(AdminGuard)
  async saveVersionMedia(
    @Param('versionId') versionId: string,
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    checkSameOrigin(req);
    res.setHeader('Cache-Control', 'no-store');
    return this.media.saveVersionMedia(versionId, await this.auth.profile(getToken(req)), body ?? {});
  }

  @Post('admin/content/:versionId/form-templates')
  @UseGuards(AdminGuard)
  async uploadFormTemplate(
    @Param('versionId') versionId: string,
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    checkSameOrigin(req);
    res.setHeader('Cache-Control', 'no-store');
    return this.formTemplates.upload(versionId, await this.auth.profile(getToken(req)), body ?? {});
  }

  @Get('form-templates/:fileId')
  async downloadFormTemplate(
    @Param('fileId') fileId: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    let actor = null;
    const tok = getToken(req);
    if (tok) {
      actor = await this.auth.profile(tok).catch(() => null);
    }
    const file = await this.formTemplates.serve(fileId, actor);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const encodedName = encodeURIComponent(file.fileName);
    res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodedName}`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.send(file.buffer);
  }
}
