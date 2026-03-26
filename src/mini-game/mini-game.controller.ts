import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { MiniGameService } from './mini-game.service';
import { PlayRoundDto } from './dto/mini-game.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('mini-game')
@UseGuards(JwtAuthGuard)
export class MiniGameController {
  constructor(private miniGameService: MiniGameService) {}

  @Post('rps/play')
  async playRPS(
    @Request() req,
    @Body() body: { bet: number; choice: 'rock' | 'paper' | 'scissors' },
  ) {
    try {
      return this.miniGameService.playRockPaperScissors(
        req.user.userId,
        body.bet,
        body.choice,
      );
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Get('rps/session')
  async getSession(@Request() req) {
    try {
      return this.miniGameService.getActiveRPSSession(req.user.userId);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Post('rps/surrender')
  async surrender(@Request() req) {
    try {
      return this.miniGameService.surrenderRPSSession(req.user.userId);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
