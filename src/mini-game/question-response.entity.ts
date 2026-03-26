import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../auth/user.entity';
import { Level } from '../game/level.entity';

@Entity('question_responses')
export class QuestionResponse {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'level_id' })
  levelId: string;

  @Column({ type: 'text' })
  question: string;

  @Column({ type: 'text', name: 'user_answer' })
  userAnswer: string;

  @Column({ name: 'ai_generated', default: true })
  aiGenerated: boolean;

  @Column({ name: 'is_valid', default: true })
  isValid: boolean;

  @CreateDateColumn({ name: 'answered_at' })
  answeredAt: Date;

  @ManyToOne(() => User, (user) => user.responses)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Level, (level) => level.responses)
  @JoinColumn({ name: 'level_id' })
  level: Level;
}
