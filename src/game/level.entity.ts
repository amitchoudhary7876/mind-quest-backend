import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { User } from '../auth/user.entity';
import { QuestionResponse } from '../mini-game/question-response.entity';

@Entity('levels')
export class Level {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'level_number' })
  levelNumber: number;

  @Column({ name: 'is_completed', default: false })
  isCompleted: boolean;

  @Column({ name: 'coins_earned', default: 0 })
  coinsEarned: number;

  @Column({ name: 'valid_answers_count', default: 0 })
  validAnswersCount: number;

  @CreateDateColumn({ name: 'completed_at', nullable: true })
  completedAt: Date;

  @Column({ type: 'json', nullable: true })
  questions: any[];

  @ManyToOne(() => User, (user) => user.levels)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToMany(() => QuestionResponse, (response) => response.level)
  responses: QuestionResponse[];
}
