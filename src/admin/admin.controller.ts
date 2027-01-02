import { Body, Controller, Get, Param, Post, Put, Query, Req, Res, UseGuards, ForbiddenException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from '../auth/auth.service';
import { AdminGuard } from './admin.guard';
import { AdminService } from './admin.service';
import { WorkflowService } from './workflow.service';
import { EvidenceIntakeService } from './evidence-intake.service';
import { AutoCheckService } from './auto-check.service';

function getToken(req: Request): string {
  const key = 'gds_session=';
  return (req.headers.cookie ?? '').split(';').map(x => x.trim())
    .find(x => x.startsWith(key))?.slice(key.length) ?? '';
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
    if (url.host !== req.header('host') || !['http:','https:'].includes(url.protocol)) {
      throw new Error('Origin không hợp lệ');
    }
  } catch { throw new ForbiddenException('Nguồn yêu cầu không hợp lệ'); }
}
function noCache(res: Response) { res.setHeader('Cache-Control', 'no-store'); }

@Controller('api/admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(private readonly admin: AdminService,
              private readonly workflow: WorkflowService,
              private readonly auth: AuthService,
              private readonly evidence: EvidenceIntakeService,
              private readonly autoCheck: AutoCheckService) {}

  @Get('overview')
  overview(@Res({passthrough:true}) res: Response) {
    noCache(res); return this.admin.overview();
  }
  @Get('post-review-report')
  postReviewReport(@Res({passthrough:true}) res: Response) {
    noCache(res); return this.admin.postReviewReport();
  }
  @Get('validity-review')
  validityReview(@Res({passthrough:true}) res: Response) {
    noCache(res); return this.admin.validityReviewReport();
  }
  @Get('intake-options')
  intakeOptions(@Res({passthrough:true}) res: Response) {
    noCache(res); return this.admin.intakeOptions();
  }
  @Post('content/auto-check')
  async runAutoCheck(@Body() body: Record<string,unknown>,
                     @Req() req: Request, @Res({passthrough:true}) res: Response) {
    checkSameOrigin(req); noCache(res);
    await this.auth.profile(getToken(req));
    return this.autoCheck.evaluate(body ?? {});
  }
  @Post('content/classify-risk')
  async classifyRisk(@Body() body: Record<string,unknown>,
                     @Req() req: Request, @Res({passthrough:true}) res: Response) {
    checkSameOrigin(req); noCache(res);
    await this.auth.profile(getToken(req));
    return this.autoCheck.classifyRisk(body ?? {});
  }
  @Post('content/sync-unrouted')
  async syncUnrouted(@Req() req: Request, @Res({passthrough:true}) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.syncUnroutedReviewVersions(
      await this.auth.profile(getToken(req)),
      (input) => this.autoCheck.classifyRisk(input),
    );
  }
  @Post('content/intake')
  async createIntake(@Body() body: Record<string,unknown>,
                     @Req() req: Request, @Res({passthrough:true}) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.createIntake(await this.auth.profile(getToken(req)), body ?? {});
  }
  @Get('content')
  list(@Query() query: {domain?:string;status?:string;q?:string;page?:string;reviewTrack?:string;grouped?:string;sort?:string},
       @Res({passthrough:true}) res: Response) {
    noCache(res); return this.admin.list(query);
  }
  @Get('content/duplicates-report')
  duplicatesReport(@Res({passthrough:true}) res: Response) {
    noCache(res); return this.admin.duplicatesReport();
  }
  @Get('content/data-quality-report')
  dataQualityReport(@Res({passthrough:true}) res: Response) {
    noCache(res); return this.admin.dataQualityReport();
  }
  @Get('content/nav-counts')
  navCounts(@Res({passthrough:true}) res: Response) {
    noCache(res); return this.admin.navCounts();
  }
  @Get('content/publisher-queue-counts')
  publisherQueueCounts(@Res({passthrough:true}) res: Response) {
    noCache(res); return this.admin.publisherQueueCounts();
  }
  @Get('content/publisher-history')
  publisherHistory(@Query() query: {action?:string;q?:string;from?:string;to?:string},
                   @Res({passthrough:true}) res: Response) {
    noCache(res); return this.admin.publisherHistory(query);
  }
  @Get('content/:versionId')
  detail(@Param('versionId') id: string, @Res({passthrough:true}) res: Response) {
    noCache(res); return this.admin.detail(id);
  }
  @Get('content/:versionId/history')
  itemHistory(@Param('versionId') id: string, @Res({passthrough:true}) res: Response) {
    noCache(res); return this.admin.itemHistory(id);
  }
  @Get('content/:versionId/evidence-candidates')
  evidenceCandidates(@Param('versionId') id: string, @Res({passthrough:true}) res: Response) {
    noCache(res); return this.evidence.candidates(id);
  }
  @Post('content/:versionId/evidence-attach')
  async evidenceAttach(@Param('versionId') id: string, @Body() body: Record<string,unknown>,
                       @Req() req: Request, @Res({passthrough:true}) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.evidence.attach(id,await this.auth.profile(getToken(req)),body ?? {});
  }
  @Post('content/:versionId/evidence-verify')
  async evidenceVerify(@Param('versionId') id: string, @Body() body: Record<string,unknown>,
                       @Req() req: Request, @Res({passthrough:true}) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.evidence.verify(id,await this.auth.profile(getToken(req)),body ?? {});
  }
  @Put('content/:versionId/draft')
  async edit(@Param('versionId') id: string, @Body() body: Record<string,unknown>,
             @Req() req:Request, @Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.saveDraft(id,await this.auth.profile(getToken(req)), body ?? {});
  }
  // Giao diện sửa tài liệu gọi POST .../save-draft; giữ cả PUT .../draft cho công cụ cũ.
  @Post('content/:versionId/save-draft')
  async saveDraftPost(@Param('versionId') id: string, @Body() body: Record<string,unknown>,
                      @Req() req:Request, @Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.saveDraft(id,await this.auth.profile(getToken(req)), body ?? {});
  }
  @Post('content/:versionId/change-domain')
  async changeDomain(@Param('versionId') id: string, @Body() body: Record<string,unknown>,
                     @Req() req:Request, @Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.changeDomain(id,await this.auth.profile(getToken(req)), body ?? {});
  }
  @Post('content/:versionId/submit')
  async submit(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
               @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.submit(
      id,
      await this.auth.profile(getToken(req)),
      body ?? {},
      (input) => this.autoCheck.classifyRisk(input),
    );
  }
  @Post('content/:versionId/undo-submit')
  async undoSubmit(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                   @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.undoSubmit(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/recall-to-draft')
  async recallToDraft(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                      @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.recallToDraft(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/request-recall')
  async requestRecall(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                      @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.requestRecall(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/undo-recall')
  async undoRecall(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                   @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.undoRecall(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/delete-draft')
  async deleteDraft(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                    @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.deleteDraft(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/undo-delete-draft')
  async undoDeleteDraft(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                        @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.undoDeleteDraft(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/reject')
  async reject(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
               @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.reject(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/undo-reject')
  async undoReject(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                   @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.undoReturn(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/approve')
  async approve(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.approve(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/undo-approve')
  async undoApprove(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                    @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.undoApprove(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Get('content/:versionId/review-progress')
  async getReviewProgress(@Param('versionId') id:string,@Req() req:Request,@Res({passthrough:true}) res:Response) {
    noCache(res);
    return this.workflow.getReviewProgress(id,await this.auth.profile(getToken(req)));
  }
  @Post('content/:versionId/review-progress')
  async saveReviewProgress(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                           @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.saveReviewProgress(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/publish')
  async publish(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.publish(id,await this.auth.profile(getToken(req)),body??{});
  }
  // Bước 5: đề xuất gỡ công bố (Biên tập viên, Kiểm duyệt viên); Người phê duyệt gỡ hoặc không gỡ.
  @Post('content/:versionId/propose-withdraw')
  async proposeWithdraw(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.proposeWithdraw(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Get('withdraw-proposals')
  async withdrawProposals(@Req() req:Request,@Res({passthrough:true}) res:Response) {
    noCache(res);
    return this.workflow.listWithdrawProposals(await this.auth.profile(getToken(req)));
  }
  @Post('withdraw-proposals/:proposalId/decline')
  async declineWithdrawProposal(@Param('proposalId') id:string,@Body() body:Record<string,unknown>,
                @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.declineWithdrawProposal(id,await this.auth.profile(getToken(req)),body??{});
  }
  // Bước 4: Người phê duyệt trả lại chỉnh sửa hoặc chuyển tài liệu xếp nhầm rủi ro thấp sang xác minh.
  @Post('content/:versionId/return')
  async returnByApprover(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.returnByApprover(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/undo-return')
  async undoReturnByApprover(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.undoReturn(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/transfer-to-review')
  async transferToReview(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.transferToReview(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/request-more-review')
  async requestMoreReview(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.requestMoreReview(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/undo-transfer')
  async undoTransfer(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.undoTransfer(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/publisher-approve')
  async publisherApprove(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.publisherApprove(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/undo-publisher-approve')
  async undoPublisherApprove(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.undoPublisherApprove(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/edit-draft')
  async editDraft(@Param('versionId') id: string,
                  @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.ensureEditableDraft(id, await this.auth.profile(getToken(req)));
  }
  @Post('content/:versionId/withdraw')
  async withdraw(@Param('versionId') id:string,@Body() body:Record<string,unknown>,
                 @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.withdraw(id,await this.auth.profile(getToken(req)),body??{});
  }
  @Post('content/:versionId/undo-withdraw')
  async undoWithdraw(@Param('versionId') id: string, @Body() body: Record<string, unknown>,
                     @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.undoWithdraw(id, await this.auth.profile(getToken(req)), body ?? {});
  }
  // Bước 2-3: kiểm tra tự động trên dữ liệu đã lưu trong CSDL (không tin dữ liệu trình duyệt gửi lên) rồi phân loại rủi ro.
  @Post('content/:versionId/auto-check')
  async saveAutoCheck(@Param('versionId') id: string,
                      @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    checkSameOrigin(req); noCache(res);
    const actor = await this.auth.profile(getToken(req));
    return this.workflow.runAutoCheck(id, actor, (input) => this.autoCheck.classifyRisk(input));
  }
  @Post('content/:versionId/evidence-verify-link')
  async evidenceVerifyLink(@Param('versionId') id: string, @Body() body: Record<string,unknown>,
                           @Req() req: Request, @Res({passthrough:true}) res: Response) {
    checkSameOrigin(req); noCache(res);
    return this.evidence.verifyLink(id, await this.auth.profile(getToken(req)), body ?? {});
  }
  @Post('content/:versionId/new-version')
  async createNewVersion(@Param('versionId') id:string,
                         @Req() req:Request,@Res({passthrough:true}) res:Response) {
    checkSameOrigin(req); noCache(res);
    return this.workflow.createNewVersion(id,await this.auth.profile(getToken(req)));
  }
}
