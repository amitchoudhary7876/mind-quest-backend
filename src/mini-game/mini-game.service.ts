import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MiniGame } from './mini-game.entity';
import { GameProgress } from '../game/game-progress.entity';

@Injectable()
export class MiniGameService {
  constructor(
    @InjectRepository(MiniGame)
    private miniGameRepository: Repository<MiniGame>,
    @InjectRepository(GameProgress)
    private gameProgressRepository: Repository<GameProgress>,
  ) {}

  async playRockPaperScissors(
    userId: string,
    bet: number,
    choice: 'rock' | 'paper' | 'scissors',
  ) {
    try {
      const progress = await this.gameProgressRepository.findOne({
        where: { userId },
      });
      if (!progress) {
        throw new BadRequestException('Game progress not found');
      }

      // 1. Find or create an active session
      let session = await this.miniGameRepository.findOne({
        where: { userId, gameType: 'rock-paper-scissors', isCompleted: false },
      });

      if (!session) {
        if (bet <= 0) {
          throw new BadRequestException(
            'Bet must be greater than 0 to start a new game',
          );
        }
        if (progress.totalCoins < bet) {
          throw new BadRequestException(
            'Insufficient coins to start a new game',
          );
        }

        // Deduct bet immediately when starting
        progress.totalCoins -= bet;
        await this.gameProgressRepository.save(progress);

        session = this.miniGameRepository.create({
          userId,
          gameType: 'rock-paper-scissors',
          betAmount: bet,
          roundsPlayed: 0,
          winCount: 0,
          isCompleted: false,
          gameData: [],
          coinsEarned: 0,
        });
        await this.miniGameRepository.save(session);
      }

      // 2. Play the round
      const choices: ('rock' | 'paper' | 'scissors')[] = [
        'rock',
        'paper',
        'scissors',
      ];
      const botChoice = choices[Math.floor(Math.random() * choices.length)];

      let result: 'win' | 'lose' | 'draw';
      if (choice === botChoice) {
        result = 'draw';
      } else if (
        (choice === 'rock' && botChoice === 'scissors') ||
        (choice === 'paper' && botChoice === 'rock') ||
        (choice === 'scissors' && botChoice === 'paper')
      ) {
        result = 'win';
        session.winCount += 1;
      } else {
        result = 'lose';
      }

      session.roundsPlayed += 1;
      if (!Array.isArray(session.gameData)) {
        session.gameData = [];
      }
      session.gameData.push({
        round: session.roundsPlayed,
        userChoice: choice,
        botChoice,
        result,
      });

      // 3. Check if session is complete
      let sessionResult: 'ongoing' | 'win' | 'lose' = 'ongoing';
      if (session.roundsPlayed >= 5) {
        session.isCompleted = true;
        if (session.winCount >= 3) {
          sessionResult = 'win';
          // Award 2x bet (they already paid 1x, so we add 2x back)
          const prize = session.betAmount * 2;
          progress.totalCoins += prize;
          session.coinsEarned = session.betAmount; // Net gain
        } else {
          sessionResult = 'lose';
          session.coinsEarned = -session.betAmount; // Net loss
        }
        await this.gameProgressRepository.save(progress);
      }

      await this.miniGameRepository.save(session);

      return {
        round: session.roundsPlayed,
        roundResult: result,
        userChoice: choice,
        botChoice,
        totalWins: session.winCount,
        isSessionComplete: session.isCompleted,
        sessionResult,
        newBalance: progress.totalCoins,
        betAmount: session.betAmount,
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async getActiveRPSSession(userId: string) {
    try {
      return this.miniGameRepository.findOne({
        where: { userId, gameType: 'rock-paper-scissors', isCompleted: false },
      });
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async surrenderRPSSession(userId: string) {
    try {
      const session = await this.miniGameRepository.findOne({
        where: { userId, gameType: 'rock-paper-scissors', isCompleted: false },
      });
      if (session) {
        session.isCompleted = true;
        session.coinsEarned = -session.betAmount;
        await this.miniGameRepository.save(session);
      }
      return { success: true };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
