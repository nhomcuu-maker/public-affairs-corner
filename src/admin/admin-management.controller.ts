import { Body, Controller, ForbiddenException, Get, Param, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from '../auth/auth.service';
import { AdminGuard } from './admin.guard';
import { AdminManagementService } from './admin-management.service';
import { AdminDiagnosticsService } from './admin-diagnostics.service';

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

function noCache(res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

@Controller('api/admin')
@UseGuards(AdminGuard)
export class AdminManagementController {
  constructor(
    private readonly mgmt: AdminManagementService,
    private readonly diag: AdminDiagnosticsService,
    private readonly auth: AuthService,
  ) {}

  @Post('validity-review')
  async submitValidityReview(@Body() body: Record<string, unknown>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.mgmt.submitValidityReview(await this.auth.profile(getToken(req)), body ?? {});
  }

  @Post('post-review-report/:id/resolve')
  async resolvePostReview(@Param('id') id: string, @Body() body: Record<string, unknown>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.mgmt.resolvePostReviewReport(id, await this.auth.profile(getToken(req)), body ?? {});
  }

  @Get('users')
  async listUsers(@Query() query: { q?: string; role?: string; status?: string }, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    noCache(res);
    return this.mgmt.listUsers(await this.auth.profile(getToken(req)), query);
  }

  @Post('users')
  async createUser(@Body() body: Record<string, unknown>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.mgmt.createUser(await this.auth.profile(getToken(req)), body ?? {});
  }

  @Post('users/:id/roles')
  async updateUserRoles(@Param('id') id: string, @Body() body: Record<string, unknown>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.mgmt.updateUserRoles(id, await this.auth.profile(getToken(req)), body ?? {});
  }

  @Post('users/:id/status')
  async updateUserStatus(@Param('id') id: string, @Body() body: Record<string, unknown>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.mgmt.updateUserStatus(id, await this.auth.profile(getToken(req)), body ?? {});
  }

  @Post('users/:id/revoke-sessions')
  async revokeSessions(@Param('id') id: string, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.mgmt.revokeUserSessions(id, await this.auth.profile(getToken(req)));
  }

  @Get('system/overview')
  async systemOverview(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    noCache(res);
    return this.mgmt.systemOverview(await this.auth.profile(getToken(req)));
  }

  @Post('system/categories/:id/toggle')
  async toggleCategory(@Param('id') id: string, @Body() body: Record<string, unknown>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.mgmt.toggleCategory(id, await this.auth.profile(getToken(req)), body?.isActive === true);
  }

  @Post('organizations')
  async createOrganization(@Body() body: Record<string, unknown>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.mgmt.createOrganization(await this.auth.profile(getToken(req)), body ?? {});
  }

  @Get('trash')
  async listTrash(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    noCache(res);
    return this.mgmt.listTrash(await this.auth.profile(getToken(req)));
  }

  @Post('trash/:versionId')
  async trashItem(@Param('versionId') id: string, @Body() body: Record<string, unknown>,
                  @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.mgmt.trashItem(await this.auth.profile(getToken(req)), id, body ?? {});
  }

  @Post('trash/:versionId/restore')
  async restoreItem(@Param('versionId') id: string, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.mgmt.restoreItem(await this.auth.profile(getToken(req)), id);
  }

  @Get('rag/overview')
  ragOverview(@Res({ passthrough: true }) res: Response) {
    noCache(res);
    return this.mgmt.ragOverview();
  }

  @Post('rag/resync')
  async ragResync(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.diag.ragResync(await this.auth.profile(getToken(req)));
  }

  @Get('content/:versionId/links')
  getLinks(@Param('versionId') id: string, @Res({ passthrough: true }) res: Response) {
    noCache(res);
    return this.diag.getLinks(id);
  }

  @Post('content/:versionId/links/check')
  async checkLinks(
    @Param('versionId') id: string,
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    checkSameOrigin(req); noCache(res);
    return this.diag.checkLinks(id, await this.auth.profile(getToken(req)), body ?? {});
  }

  @Post('content/:versionId/links/manual-check')
  async markLinkChecked(
    @Param('versionId') id: string,
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    checkSameOrigin(req); noCache(res);
    return this.diag.markLinkChecked(id, await this.auth.profile(getToken(req)), body ?? {});
  }

  @Post('content/:versionId/links/update')
  async updateLink(
    @Param('versionId') id: string,
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    checkSameOrigin(req); noCache(res);
    return this.diag.updateLink(id, await this.auth.profile(getToken(req)), body ?? {});
  }

  @Get('content/:versionId/issues')
  getIssues(@Param('versionId') id: string, @Res({ passthrough: true }) res: Response) {
    noCache(res);
    return this.diag.getIssues(id);
  }

  @Post('content/:versionId/issues/apply')
  async applyIssue(
    @Param('versionId') id: string,
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    checkSameOrigin(req); noCache(res);
    return this.diag.applyIssueSuggestion(id, await this.auth.profile(getToken(req)), body ?? {});
  }

  @Post('content/:versionId/issues/dismiss')
  async dismissIssue(
    @Param('versionId') id: string,
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    checkSameOrigin(req); noCache(res);
    return this.diag.dismissIssue(id, await this.auth.profile(getToken(req)), body ?? {});
  }
}
