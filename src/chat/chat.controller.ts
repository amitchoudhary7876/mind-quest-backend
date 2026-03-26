import { Controller, Get, Param, UseGuards, Request } from '@nestjs/common';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('history/:friendId')
  async getChatHistory(@Request() req, @Param('friendId') friendId: string) {
    try {
      return this.chatService.getChatHistory(req.user.id, friendId);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
