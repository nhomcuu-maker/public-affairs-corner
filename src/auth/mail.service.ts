import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

export type OtpPurpose = 'register' | 'reset_password';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  private config() {
    const webhookUrl = (process.env.MAIL_WEBHOOK_URL || '').trim();
    const webhookSecret = (process.env.MAIL_WEBHOOK_SECRET || '').trim();
    const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
    const port = Number(process.env.SMTP_PORT || '465');
    const user = (process.env.SMTP_USER || '').trim();
    const pass = (process.env.SMTP_PASS || '').trim();
    const from = (process.env.MAIL_FROM || (user ? `"Góc Dân Sinh" <${user}>` : '')).trim();
    return { webhookUrl, webhookSecret, host, port: Number.isFinite(port) && port > 0 ? port : 465, user, pass, from };
  }

  isConfigured(): boolean {
    const cfg = this.config();
    return Boolean(cfg.webhookUrl || (cfg.user && cfg.pass && cfg.from));
  }

  async sendOtpEmail(toEmail: string, otpCode: string, purpose: OtpPurpose): Promise<void> {
    const cfg = this.config();
    if (!cfg.webhookUrl && (!cfg.user || !cfg.pass || !cfg.from)) {
      throw new ServiceUnavailableException(
        'Hệ thống chưa cấu hình email gửi OTP (MAIL_WEBHOOK_URL hoặc SMTP_USER / SMTP_PASS).',
      );
    }

    const actionLabel =
      purpose === 'register' ? 'xác minh đăng ký tài khoản' : 'đặt lại mật khẩu';
    const subject =
      purpose === 'register'
        ? '[Góc Dân Sinh] Mã OTP xác minh đăng ký tài khoản'
        : '[Góc Dân Sinh] Mã OTP đặt lại mật khẩu';

    const text = [
      'Xin chào,',
      '',
      `Mã OTP ${actionLabel} của bạn tại Góc Dân Sinh là: ${otpCode}`,
      'Mã có hiệu lực trong 10 phút và chỉ sử dụng một lần.',
      '',
      'Lưu ý bảo mật: KHÔNG chia sẻ mã OTP này cho bất kỳ ai (kể cả người tự xưng nhân viên hỗ trợ).',
      'Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.',
    ].join('\n');

    const html = `
      <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;color:#1a202c">
        <h2 style="margin:0 0 12px;color:#2b6cb0;font-size:20px">Góc Dân Sinh</h2>
        <p style="margin:0 0 14px;font-size:14px">Mã OTP để <strong>${actionLabel}</strong> của bạn là:</p>
        <div style="font-size:28px;font-weight:700;letter-spacing:6px;text-align:center;padding:14px 18px;background:#ebf8ff;color:#1a365d;border-radius:8px;margin:16px 0">
          ${otpCode}
        </div>
        <p style="margin:0 0 10px;font-size:13px;color:#4a5568">Mã có hiệu lực trong <strong>10 phút</strong> và chỉ dùng một lần.</p>
        <p style="margin:0;font-size:12px;color:#b91c1c"><strong>Cảnh báo bảo mật:</strong> Không chia sẻ mã OTP này cho bất kỳ ai. Nếu bạn không thực hiện yêu cầu, hãy bỏ qua email này.</p>
      </div>
    `;

    if (cfg.webhookUrl) {
      try {
        const res = await fetch(cfg.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            secret: cfg.webhookSecret || undefined,
            to: toEmail,
            subject,
            text,
            html,
          }),
          redirect: 'follow',
          signal: AbortSignal.timeout(12000),
        });
        const bodyText = (await res.text()).trim();
        if (!res.ok || bodyText === 'forbidden' || bodyText.startsWith('<')) {
          throw new Error(`HTTP ${res.status} (${bodyText.slice(0, 80)})`);
        }
        return;
      } catch (err) {
        const msg = (err as Error).message;
        this.logger.error(`Gửi email OTP qua webhook thất bại tới ${toEmail}: ${msg}`);
        throw new ServiceUnavailableException(
          `Không thể gửi email OTP qua webhook (${msg}).`,
        );
      }
    }

    try {
      const transporter = nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.port === 465,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        auth: { user: cfg.user, pass: cfg.pass },
      });
      await transporter.sendMail({
        from: cfg.from,
        to: toEmail,
        subject,
        text,
        html,
      });
    } catch (err) {
      this.logger.error(`Gửi email OTP thất bại tới ${toEmail}: ${(err as Error).message}`);
      throw new ServiceUnavailableException(
        'Không thể gửi email OTP lúc này (máy chủ host có thể đang chặn cổng SMTP 465/587).',
      );
    }
  }
}
