import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MiniGameService } from './mini-game.service';
import { MiniGameController } from './mini-game.controller';
import { MiniGame } from './mini-game.entity';
import { GameProgress } from '../game/game-progress.entity';
import { GameGateway } from './game.gateway';

@Module({
  imports: [TypeOrmModule.forFeature([MiniGame, GameProgress])],
  controllers: [MiniGameController],
  providers: [MiniGameService, GameGateway],
  exports: [MiniGameService],
})
export class MiniGameModule {}
