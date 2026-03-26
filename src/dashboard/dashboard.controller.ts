import { Controller, Get, UseGuards, Request, Query } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get('stats')
  async getStats(@Request() req) {
    try {
      return this.dashboardService.getStats(req.user.userId);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Get('leaderboard')
  async getLeaderboard(@Query('limit') limit?: string) {
    try {
      const limitNum = limit ? parseInt(limit, 10) : 10;
      return this.dashboardService.getLeaderboard(limitNum);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @Get('achievements')
  async getAchievements(@Request() req) {
    try {
      return this.dashboardService.getAchievements(req.user.userId);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
