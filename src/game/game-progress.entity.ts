import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../auth/user.entity';

@Entity('game_progress')
export class GameProgress {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', unique: true })
  userId: string;

  @Column({ name: 'current_level', default: 1 })
  currentLevel: number;

  @Column({ name: 'total_coins', default: 0 })
  totalCoins: number;

  @Column({ name: 'questions_answered', default: 0 })
  questionsAnswered: number;

  @Column({ name: 'total_score', default: 0 })
  totalScore: number;

  @Column({ type: 'json', nullable: true })
  achievements: any;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToOne(() => User, (user) => user.gameProgress)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
