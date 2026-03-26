import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GameService } from './game.service';
import { GameController } from './game.controller';
import { AiService } from './ai.service';
import { GameProgress } from './game-progress.entity';
import { Level } from './level.entity';
import { QuestionResponse } from '../mini-game/question-response.entity';
import { UserProfile } from '../profile/user-profile.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      GameProgress,
      Level,
      QuestionResponse,
      UserProfile,
    ]),
  ],
  controllers: [GameController],
  providers: [GameService, AiService],
  exports: [GameService],
})
export class GameModule {}
