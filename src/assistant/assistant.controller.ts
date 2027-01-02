import { BadRequestException, Body, Controller, ForbiddenException, Get, HttpCode, HttpException, HttpStatus, Optional, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { Request,Response } from 'express';
import { AdminGuard } from '../admin/admin.guard';
import { AuthService } from '../auth/auth.service';
import { AssistantService } from './assistant.service';
import { ConversationInsightsService } from './conversation-insights.service';
import { FeedbackService } from '../feedback/feedback.service';
import { RetrievalLogService } from './retrieval-log.service';

function secure(req:Request,res:Response) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Robots-Tag','noindex,nofollow');
  const origin=req.header('origin');
  if(req.header('sec-fetch-site')==='cross-site') throw new ForbiddenException('Cross-site request denied');
  if(origin) {
    let expected:string;
    try {expected=new URL(origin).host;}catch {throw new ForbiddenException('Origin denied');}
    if(expected!==req.header('host')) throw new ForbiddenException('Origin denied');
  }
}
const counters=new Map<string,{num:number;expires:number}>();
function throttle(req:Request) {
  const now=Date.now(), key=req.ip||req.socket.remoteAddress||'local';
  if(counters.size>2000) for(const [k,v] of counters) if(v.expires<now) counters.delete(k);
  const current=counters.get(key);
  if(!current||current.expires<now) counters.set(key,{num:1,expires:now+60000});
  else {current.num++; if(current.num>12) throw new HttpException('Bạn gửi quá nhiều câu hỏi, vui lòng thử lại sau một phút.', HttpStatus.TOO_MANY_REQUESTS);}
}
function valid(body:unknown):Record<string,unknown> {
  if(!body||typeof body!=='object'||Array.isArray(body)) throw new BadRequestException('Dữ liệu gửi lên không hợp lệ.');
  const d=body as Record<string,unknown>;
  if(typeof d.question!=='string'||d.question.trim().length<5||d.question.trim().length>240)
    throw new BadRequestException('Câu hỏi cần từ 5 đến 240 ký tự.');
  if(d.history!==undefined && (!Array.isArray(d.history) || d.history.length>10 || !d.history.every((x:unknown)=>typeof x==='string' && x.length>=5 && x.length<=240)))
    throw new BadRequestException('Lịch sử trao đổi không hợp lệ.');
  if(d.turns!==undefined && (!Array.isArray(d.turns) || d.turns.length>10 || !d.turns.every((x:unknown)=>Boolean(x && typeof x==='object' && ['user','assistant'].includes(String((x as Record<string,unknown>).role)) && typeof (x as Record<string,unknown>).text==='string' && String((x as Record<string,unknown>).text).length<=1000))))
    throw new BadRequestException('Lịch sử hội thoại không hợp lệ.');
  if(d.domain!==undefined&&!['ALL','LEGAL','ADMIN','SCAM'].includes(String(d.domain)))
    throw new BadRequestException('Lĩnh vực không hợp lệ.');
  if(d.saveConversation!==undefined&&typeof d.saveConversation!=='boolean')
    throw new BadRequestException('Tùy chọn lưu hội thoại không hợp lệ.');
  if(d.consentGiven!==undefined&&typeof d.consentGiven!=='boolean')
    throw new BadRequestException('Trạng thái đồng ý không hợp lệ.');
  if(d.conversationId!==undefined&&(!Number.isInteger(d.conversationId)||Number(d.conversationId)<=0))
    throw new BadRequestException('Mã hội thoại không hợp lệ.');
  return d;
}
@Controller('api/assistant')
export class PublicAssistantController {
  constructor(
    private readonly assistant:AssistantService,
    private readonly feedback:FeedbackService,
    @Optional() private readonly auth?: AuthService,
  ) {}
  private async resolveUserId(req: Request): Promise<number | null> {
    if (!this.auth) return null;
    const token = (req.headers.cookie ?? '').split(';').map(x => x.trim()).find(x => x.startsWith('gds_session='))?.slice(12) ?? '';
    if (!token) return null;
    try {
      const actor = await this.auth.profile(token);
      return Number(actor.id) > 0 ? Number(actor.id) : null;
    } catch { return null; }
  }
  @Get('status')
  status(@Res({passthrough:true}) res:Response) {
    res.setHeader('Cache-Control','no-store');
    // No secrets returned. This reports CONFIGURATION only, not a live-provider success.
    const local = process.env.AI_PROVIDER?.toLowerCase() === 'ollama';
    const configured = Boolean(process.env.AI_MODEL?.trim() && (local || process.env.AI_API_KEY?.trim()));
    return { configured, provider: local ? 'ollama-local' : 'remote',
      model: configured ? process.env.AI_MODEL : null,
      staffDraftPreview: process.env.AI_ALLOW_STAFF_DRAFTS === 'true',
      publicPolicy: 'PUBLISHED_VERIFIED_ONLY',
      note: 'Trang thai cau hinh; de xac nhan AI thuc su tra loi, goi POST /api/assistant/ask.' };
  }
  @Get('history')
  async history(@Query('conversationId') convIdRaw: string | undefined, @Req() req:Request,@Res({passthrough:true}) res:Response) {
    res.setHeader('Cache-Control','no-store');
    const userId = await this.resolveUserId(req);
    if (!userId) return { loggedIn: false, conversationId: null, conversations: [], messages: [] };
    const cid = convIdRaw && /^\d+$/.test(convIdRaw) ? Number(convIdRaw) : null;
    return { loggedIn: true, ...(await this.assistant.listUserHistory(userId, cid)) };
  }
  @Post('ask')
  @HttpCode(200)
  async ask(@Body() body:unknown,@Req() req:Request,@Res({passthrough:true}) res:Response) {
    secure(req,res);throttle(req);
    const userId = await this.resolveUserId(req);
    const result=await this.assistant.ask(valid(body),false,userId);
    return {...result,feedbackReceipt:this.feedback.issue(result)};
  }
  @Post('conversation/delete')
  @HttpCode(200)
  async deleteConversation(@Body() body:unknown,@Req() req:Request,@Res({passthrough:true}) res:Response) {
    secure(req,res);
    if(!body||typeof body!=='object'||Array.isArray(body)) throw new BadRequestException('Dữ liệu không hợp lệ.');
    const d=body as Record<string,unknown>;
    const userId = await this.resolveUserId(req);
    return this.assistant.deleteConversation(d.conversationId,d.clientToken,userId);
  }
}
@Controller('api/admin/assistant')
@UseGuards(AdminGuard)
export class StaffAssistantController {
  constructor(
    private readonly assistant:AssistantService,
    private readonly feedback:FeedbackService,
    @Optional() private readonly insights?: ConversationInsightsService,
    @Optional() private readonly retrievalLogs?: RetrievalLogService,
  ) {}
  @Post('ask')
  @HttpCode(200)
  async ask(@Body() body:unknown,@Req() req:Request,@Res({passthrough:true}) res:Response) {
    secure(req,res);throttle(req);const result=await this.assistant.ask(valid(body),true);
    return {...result,feedbackReceipt:this.feedback.issue(result)};
  }
  @Get('insights')
  async getInsights(@Req() req:Request,@Res({passthrough:true}) res:Response) {
    res.setHeader('Cache-Control','no-store');
    const actor=(req as Request & {gdsActor?:{roles?:string[]}}).gdsActor;
    if(actor && !actor.roles?.some(r=>r==='reviewer'||r==='admin')) throw new ForbiddenException('Chỉ kiểm duyệt viên hoặc quản trị viên mới được xem thống kê câu hỏi.');
    if(!this.insights) return { enabled:false, unansweredQuestions:[], abbreviationSuggestions:[], faqSuggestions:[] };
    return this.insights.analyze();
  }
  @Get('retrieval-logs')
  getRetrievalLogs(@Query('limit') limitRaw: string | undefined, @Req() req:Request, @Res({passthrough:true}) res:Response) {
    res.setHeader('Cache-Control','no-store');
    const actor=(req as Request & {gdsActor?:{roles?:string[]}}).gdsActor;
    if(actor && !actor.roles?.some(r=>r==='reviewer'||r==='admin')) throw new ForbiddenException('Chỉ kiểm duyệt viên hoặc quản trị viên mới được xem nhật ký truy xuất.');
    const limit = limitRaw && /^\d+$/.test(limitRaw) ? Number(limitRaw) : 50;
    const fromSvc = this.assistant.getRecentRetrievalLogs(limit);
    if (fromSvc.count > 0) return fromSvc;
    if (!this.retrievalLogs) return { count:0, items:[] };
    return this.retrievalLogs.listRecent(limit);
  }
}
