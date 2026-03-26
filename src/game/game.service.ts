import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GameProgress } from './game-progress.entity';
import { Level } from './level.entity';
import { QuestionResponse } from '../mini-game/question-response.entity';
import { UserProfile } from '../profile/user-profile.entity';
import { AiService } from './ai.service';
import { AnswerQuestionDto } from './dto/game.dto';

@Injectable()
export class GameService {
  constructor(
    @InjectRepository(GameProgress)
    private gameProgressRepository: Repository<GameProgress>,
    @InjectRepository(Level)
    private levelRepository: Repository<Level>,
    @InjectRepository(QuestionResponse)
    private questionResponseRepository: Repository<QuestionResponse>,
    @InjectRepository(UserProfile)
    private profileRepository: Repository<UserProfile>,
    private aiService: AiService,
  ) {}

  async getCurrentLevel(userId: string) {
    try {
      const progress = await this.gameProgressRepository.findOne({
        where: { userId },
      });

      if (!progress) {
        throw new NotFoundException('Game progress not found');
      }

      // Check if current level exists
      let level = await this.levelRepository.findOne({
        where: { userId, levelNumber: progress.currentLevel },
        relations: ['responses'],
      });

      if (!level) {
        // Create new level
        level = this.levelRepository.create({
          userId,
          levelNumber: progress.currentLevel,
          isCompleted: false,
          coinsEarned: 0,
        });
        await this.levelRepository.save(level);
      }

      // Get user profile for interests
      const profile = await this.profileRepository.findOne({
        where: { userId },
      });

      // Generate questions if not already generated
      let questions: any[] = level.questions || [];

      if (questions.length === 0) {
        questions = await this.aiService.generateQuestions({
          interests: profile?.interests || [],
          level: progress.currentLevel,
        });
        level.questions = questions;
        await this.levelRepository.save(level);
      }

      // Strip correctAnswerIndex from questions sent to the client
      const clientQuestions = questions.map((q) => ({
        question: q.question,
        options: q.options,
      }));

      return {
        level: progress.currentLevel,
        totalCoins: progress.totalCoins,
        questionsAnswered: level.responses?.length || 0,
        totalQuestions: 5,
        questions: clientQuestions,
        isLevelComplete: level.isCompleted,
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async answerQuestion(userId: string, answerDto: AnswerQuestionDto) {
    try {
      const { question, answer } = answerDto;

      const progress = await this.gameProgressRepository.findOne({
        where: { userId },
      });

      if (!progress) {
        throw new NotFoundException('Game progress not found');
      }

      const level = await this.levelRepository.findOne({
        where: { userId, levelNumber: progress.currentLevel },
        relations: ['responses'],
      });

      if (!level) {
        throw new NotFoundException('Level not found');
      }

      if (level.isCompleted) {
        throw new BadRequestException('Level already completed');
      }

      // Check if already answered 5 questions
      if (level.responses && level.responses.length >= 5) {
        throw new BadRequestException(
          'All questions for this level already answered',
        );
      }

      // MCQ Validation
      const questions = level.questions as any[];
      // Be robust: trim both ends to avoid spacing issues
      const questionObj = questions.find(
        (q) => q.question.trim() === question.trim(),
      );

      if (!questionObj) {
        throw new BadRequestException('Question not found in this level');
      }

      // AI might return correctAnswerIndex as string or number.
      // Frontend sends answer as index string.
      const selectedIndex = parseInt(answer);
      const correctIndex = Number(questionObj.correctAnswerIndex);
      const isValid = selectedIndex === correctIndex;

      if (isValid) {
        level.validAnswersCount = (level.validAnswersCount || 0) + 1;
        await this.levelRepository.save(level);
      }

      // Save response
      const response = this.questionResponseRepository.create({
        userId,
        levelId: level.id,
        question,
        userAnswer: answer,
        aiGenerated: true,
        isValid,
      });
      await this.questionResponseRepository.save(response);

      // Update progress
      progress.questionsAnswered += 1;
      await this.gameProgressRepository.save(progress);

      return {
        message: isValid ? 'Correct!' : 'Incorrect!',
        questionsAnswered: progress.questionsAnswered + 1,
        totalQuestions: 5,
        isValid,
        correctAnswerIndex: questionObj.correctAnswerIndex,
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async completeLevel(userId: string) {
    try {
      const progress = await this.gameProgressRepository.findOne({
        where: { userId },
      });

      if (!progress) {
        throw new NotFoundException('Game progress not found');
      }

      const level = await this.levelRepository.findOne({
        where: { userId, levelNumber: progress.currentLevel },
        relations: ['responses'],
      });

      if (!level) {
        throw new NotFoundException('Level not found');
      }

      if (level.isCompleted) {
        throw new BadRequestException('Level already completed');
      }

      if (!level.responses || level.responses.length < 5) {
        throw new BadRequestException(
          'Please answer all 5 questions before completing the level',
        );
      }

      // CHECK: 3 out of 5 rule
      if (level.validAnswersCount < 3) {
        // Level Failed Logic
        await this.questionResponseRepository.delete({ levelId: level.id });

        level.validAnswersCount = 0;
        level.questions = [];
        await this.levelRepository.save(level);

        progress.questionsAnswered = 0;
        await this.gameProgressRepository.save(progress);

        throw new BadRequestException(
          `Level Failed. You only provided ${level.validAnswersCount} valid answers. You need at least 3. Level has been reset with new questions.`,
        );
      }

      // Calculate dynamic coins based on level and accuracy
      const coinsEarned = this.calculateCoins(
        progress.currentLevel,
        level.validAnswersCount,
      );

      // Mark level as complete
      level.isCompleted = true;
      level.coinsEarned = coinsEarned;
      level.completedAt = new Date();
      await this.levelRepository.save(level);

      // Update progress
      progress.totalCoins += coinsEarned;
      progress.currentLevel += 1;
      progress.totalScore += 100 + level.validAnswersCount * 10; // Bonus score for accuracy
      progress.questionsAnswered = 0; // Reset for next level
      await this.gameProgressRepository.save(progress);

      return {
        message: 'Level completed successfully!',
        coinsEarned,
        totalCoins: progress.totalCoins,
        nextLevel: progress.currentLevel,
        accuracy: `${level.validAnswersCount}/5`,
        miniGameUnlocked: true,
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async getProgress(userId: string) {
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

      return {
        currentLevel: progress.currentLevel,
        totalCoins: progress.totalCoins,
        questionsAnswered: progress.questionsAnswered,
        totalScore: progress.totalScore,
        completedLevels,
        achievements: progress.achievements || {},
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  private calculateCoins(level: number, correctAnswers: number): number {
    try {
      // Base coins + bonus for higher levels + accuracy bonus
      const base = 50 + level * 10;
      const accuracyBonus = (correctAnswers - 3) * 20; // 0 for 3, 20 for 4, 40 for 5
      return Math.max(0, base + accuracyBonus);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
