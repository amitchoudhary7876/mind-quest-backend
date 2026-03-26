import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { User } from './user.entity';

export enum FriendStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
}

@Entity('friends')
@Unique(['userOneId', 'userTwoId'])
export class Friend {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_one_id' })
  userOneId: string;

  @Column({ name: 'user_two_id' })
  userTwoId: string;

  @Column({
    type: 'enum',
    enum: FriendStatus,
    default: FriendStatus.PENDING,
  })
  status: FriendStatus;

  @Column({ name: 'action_user_id' })
  actionUserId: string; // The user who performed the last action (sent or accepted/rejected)

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_one_id' })
  userOne: User;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_two_id' })
  userTwo: User;
}
