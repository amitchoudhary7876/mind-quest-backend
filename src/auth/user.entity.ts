import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
} from 'typeorm';
import { UserProfile } from '../profile/user-profile.entity';
import { GameProgress } from '../game/game-progress.entity';
import { Level } from '../game/level.entity';
import { QuestionResponse } from '../mini-game/question-response.entity';
import { MiniGame } from '../mini-game/mini-game.entity';
import { Friend } from './friend.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  name: string;

  @Column({ unique: true, length: 100 })
  email: string;

  @Column({
    type: 'varchar',
    name: 'password_hash',
    nullable: true,
    length: 255,
  })
  passwordHash: string | null;

  @Column({ name: 'is_verified', default: false })
  isVerified: boolean;

  @Column({ name: 'profile_complete', default: false })
  profileComplete: boolean;

  @Column({ type: 'varchar', name: 'otp', nullable: true, length: 10 })
  otp: string | null;

  @Column({ type: 'varchar', name: 'provider', nullable: true, length: 50 })
  provider: string | null;

  @Column({ type: 'varchar', name: 'social_id', nullable: true, length: 100 })
  socialId: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToOne(() => UserProfile, (profile) => profile.user)
  profile: UserProfile;

  @OneToOne(() => GameProgress, (progress) => progress.user)
  gameProgress: GameProgress;

  @OneToMany(() => Level, (level) => level.user)
  levels: Level[];

  @OneToMany(() => QuestionResponse, (response) => response.user)
  responses: QuestionResponse[];

  @OneToMany(() => MiniGame, (miniGame) => miniGame.user)
  miniGames: MiniGame[];

  @OneToMany(() => Friend, (friend) => friend.userOne)
  sentFriendRequests: Friend[];

  @OneToMany(() => Friend, (friend) => friend.userTwo)
  receivedFriendRequests: Friend[];
}
