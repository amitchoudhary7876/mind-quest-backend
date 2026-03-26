import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GameProgress } from '../game/game-progress.entity';
import { Level } from '../game/level.entity';
import { MiniGame } from '../mini-game/mini-game.entity';
import { User } from '../auth/user.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(GameProgress)
    private gameProgressRepository: Repository<GameProgress>,
    @InjectRepository(Level)
    private levelRepository: Repository<Level>,
    @InjectRepository(MiniGame)
    private miniGameRepository: Repository<MiniGame>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async getStats(userId: string) {
    try {
      const user = await this.userRepository.findOne({
        where: { id: userId },
        relations: ['profile'],
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const progress = await this.gameProgressRepository.findOne({
        where: { userId },
      });

      const completedLevels = await this.levelRepository.count({
        where: { userId, isCompleted: true },
      });

      const totalMiniGames = await this.miniGameRepository.count({
        where: { userId },
      });

      const miniGameWins = await this.miniGameRepository
        .createQueryBuilder('miniGame')
        .where('miniGame.userId = :userId', { userId })
        .andWhere('miniGame.winCount >= 3')
        .getCount();

      // Fetch recent activity
      const recentLevels = await this.levelRepository.find({
        where: { userId, isCompleted: true },
        order: { completedAt: 'DESC' },
        take: 5,
      });

      const recentActivity = recentLevels.map((level) => ({
        action: `Completed Level ${level.levelNumber}`,
        time: level.completedAt
          ? level.completedAt.toLocaleDateString()
          : 'Recently',
        coins: `+${level.coinsEarned}`,
      }));

      const currentLevelEntity = await this.levelRepository.findOne({
        where: { userId, levelNumber: progress?.currentLevel || 1 },
        relations: ['responses'],
      });

      const levelProgress = currentLevelEntity
        ? currentLevelEntity.responses?.length || 0
        : 0;

      return {
        user: {
          name: user.name,
          email: user.email,
          profileComplete: user.profileComplete,
        },
        stats: {
          currentLevel: progress?.currentLevel || 1,
          totalCoins: progress?.totalCoins || 0,
          questionsAnswered: progress?.questionsAnswered || 0,
          totalScore: progress?.totalScore || 0,
          levelProgress, // Added field
          completedLevels,
          totalMiniGames,
          miniGameWins,
        },
        achievements: progress?.achievements || {},
        recentActivity,
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async getLeaderboard(limit: number = 10) {
    try {
      const leaderboard = await this.gameProgressRepository
        .createQueryBuilder('progress')
        .leftJoinAndSelect('progress.user', 'user')
        .orderBy('progress.totalCoins', 'DESC')
        .addOrderBy('progress.currentLevel', 'DESC')
        .limit(limit)
        .getMany();

      return leaderboard.map((entry, index) => ({
        rank: index + 1,
        name: entry.user.name,
        level: entry.currentLevel,
        coins: entry.totalCoins,
        score: entry.totalScore,
      }));
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async getAchievements(userId: string) {
    try {
      const progress = await this.gameProgressRepository.findOne({
        where: { userId },
      });

      if (!progress) {
        throw new NotFoundException('Game progress not found');
      }

      const completedLevels = await this.levelRepository.count({
        where: { userId, isCompleted: true },
      });

      // Calculate achievements
      const achievements = {
        firstSteps: progress.questionsAnswered >= 5,
        levelMaster: completedLevels >= 5,
        coinCollector: progress.totalCoins >= 500,
        dedicated: progress.questionsAnswered >= 50,
        champion: completedLevels >= 10,
      };

      return {
        achievements,
        totalUnlocked: Object.values(achievements).filter(Boolean).length,
        totalAvailable: Object.keys(achievements).length,
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
