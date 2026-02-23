import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { GameService } from './game.service';
import { AnswerQuestionDto } from './dto/game.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('game')
@UseGuards(JwtAuthGuard)
export class GameController {
  constructor(private gameService: GameService) {}

  @Get('current-level')
  async getCurrentLevel(@Request() req) {
    return this.gameService.getCurrentLevel(req.user.userId);
  }

  @Post('answer')
  async answerQuestion(@Request() req, @Body() answerDto: AnswerQuestionDto) {
    return this.gameService.answerQuestion(req.user.userId, answerDto);
  }

  @Post('complete-level')
  async completeLevel(@Request() req) {
    return this.gameService.completeLevel(req.user.userId);
  }

  @Get('progress')
  async getProgress(@Request() req) {
    return this.gameService.getProgress(req.user.userId);
  }
}
