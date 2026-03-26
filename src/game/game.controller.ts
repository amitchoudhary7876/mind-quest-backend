import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { GameService } from './game.service';
import { AnswerQuestionDto } from './dto/game.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('game')
@UseGuards(JwtAuthGuard)
export class GameController {
  constructor(private gameService: GameService) {}

  @Get('current-level')
  async getCurrentLevel(@Request() req) {
    try {
      return this.gameService.getCurrentLevel(req.user.userId);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Post('answer')
  async answerQuestion(@Request() req, @Body() answerDto: AnswerQuestionDto) {
    try {
      return this.gameService.answerQuestion(req.user.userId, answerDto);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Post('complete-level')
  async completeLevel(@Request() req) {
    try {
      return this.gameService.completeLevel(req.user.userId);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Get('progress')
  async getProgress(@Request() req) {
    try {
      return this.gameService.getProgress(req.user.userId);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
