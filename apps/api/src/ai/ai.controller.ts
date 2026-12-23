import { Body, Controller, Get, Post, Query, Req } from "@nestjs/common";
import { AiService, type AiChatRequest } from "./ai.service";

@Controller("ai")
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post("chat")
  async chat(@Req() req: any, @Body() body: AiChatRequest) {
    const userId = this.aiService.extractUserIdFromAuthHeader(req?.headers?.authorization);
    return this.aiService.chat(userId, body);
  }

  @Get("mascot-tips")
  async getMascotTips(@Req() req: any, @Query("path") path?: string) {
    const userId = this.aiService.extractUserIdFromAuthHeader(req?.headers?.authorization);
    return this.aiService.getMascotTips(userId, path);
  }
}
