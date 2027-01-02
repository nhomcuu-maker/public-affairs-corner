import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SearchModule } from '../search/search.module';
import { AdminGuard } from '../admin/admin.guard';
import { PublicAssistantController, StaffAssistantController } from './assistant.controller';
import { AssistantService } from './assistant.service';
import { ConversationInsightsService } from './conversation-insights.service';
import { ConversationStoreService } from './conversation-store.service';
import { FeedbackModule } from '../feedback/feedback.module';
import { RetrievalLogService } from './retrieval-log.service';

@Module({
  imports: [SearchModule, AuthModule, FeedbackModule],
  controllers: [PublicAssistantController, StaffAssistantController],
  providers: [AssistantService, ConversationStoreService, ConversationInsightsService, RetrievalLogService, AdminGuard],
})
export class AssistantModule {}
