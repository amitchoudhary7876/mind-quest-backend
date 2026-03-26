import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../auth/user.entity';

@Entity('mini_games')
export class MiniGame {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'game_type', length: 50 })
  gameType: string;

  @Column({ name: 'bet_amount', default: 0 })
  betAmount: number;

  @Column({ name: 'is_completed', default: false })
  isCompleted: boolean;

  @Column({ name: 'rounds_played', default: 0 })
  roundsPlayed: number;

  @Column({ name: 'win_count', default: 0 })
  winCount: number;

  @Column({ name: 'coins_earned', default: 0 })
  coinsEarned: number;

  @Column({ type: 'json', nullable: true })
  gameData: any;

  @CreateDateColumn({ name: 'played_at' })
  playedAt: Date;

  @ManyToOne(() => User, (user) => user.miniGames)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
