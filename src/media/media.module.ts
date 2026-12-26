import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { FormTemplateService } from './form-template.service';

@Module({
  imports: [AuthModule],
  controllers: [MediaController],
  providers: [MediaService, FormTemplateService],
  exports: [MediaService, FormTemplateService],
})
export class MediaModule {}
