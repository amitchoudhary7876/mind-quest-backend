import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, In, Like } from 'typeorm';
import { User } from '../auth/user.entity';
import { Friend, FriendStatus } from '../auth/friend.entity';
import { ChatGateway } from '../chat/chat.gateway';

@Injectable()
export class SocialService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Friend)
    private friendRepository: Repository<Friend>,
    private chatGateway: ChatGateway,
  ) {}

  async sendFriendRequest(userId: string, targetEmail: string) {
    try {
      const sender = await this.userRepository.findOne({
        where: { id: userId },
      });
      const targetUser = await this.userRepository.findOne({
        where: { email: targetEmail },
      });
      if (!targetUser) {
        throw new NotFoundException('User with this email not found');
      }

      if (targetUser.id === userId) {
        throw new BadRequestException('You cannot add yourself as a friend');
      }

      // Check if already friends or request pending
      const userOneId = userId < targetUser.id ? userId : targetUser.id;
      const userTwoId = userId < targetUser.id ? targetUser.id : userId;

      const existingFriendship = await this.friendRepository.findOne({
        where: { userOneId, userTwoId },
      });

      if (existingFriendship) {
        if (existingFriendship.status === FriendStatus.ACCEPTED) {
          throw new BadRequestException('Already friends');
        }
        if (existingFriendship.status === FriendStatus.PENDING) {
          throw new BadRequestException('Friend request already pending');
        }
      }

      const friendRequest = this.friendRepository.create({
        userOneId,
        userTwoId,
        status: FriendStatus.PENDING,
        actionUserId: userId,
      });

      const savedRequest = await this.friendRepository.save(friendRequest);

      // Notify target user via socket
      this.chatGateway.sendNotification(targetUser.id, 'newFriendRequest', {
        id: savedRequest.id,
        senderId: userId,
        senderName: sender?.name || 'Someone',
        senderEmail: sender?.email,
      });

      return savedRequest;
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async handleFriendRequest(
    userId: string,
    friendshipId: string,
    status: FriendStatus.ACCEPTED | FriendStatus.REJECTED,
  ) {
    try {
      const friendship = await this.friendRepository.findOne({
        where: { id: friendshipId },
      });

      if (!friendship) {
        throw new NotFoundException('Friend request not found');
      }

      // Only the target player can accept/reject the request (if it's pending)
      if (friendship.status !== FriendStatus.PENDING) {
        throw new BadRequestException('Request is not pending');
      }

      if (friendship.actionUserId === userId) {
        throw new BadRequestException('You cannot handle your own request');
      }

      // Ensure user is part of the friendship
      if (friendship.userOneId !== userId && friendship.userTwoId !== userId) {
        throw new BadRequestException('Not authorized');
      }

      friendship.status = status;
      friendship.actionUserId = userId;

      if (status === FriendStatus.REJECTED) {
        await this.friendRepository.remove(friendship);
        return { message: 'Friend request rejected' };
      }

      return this.friendRepository.save(friendship);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async getFriends(userId: string) {
    try {
      const friendships = await this.friendRepository.find({
        where: [
          { userOneId: userId, status: FriendStatus.ACCEPTED },
          { userTwoId: userId, status: FriendStatus.ACCEPTED },
        ],
        relations: ['userOne', 'userOne.profile', 'userTwo', 'userTwo.profile'],
      });

      return friendships.map((f) => {
        const friend = f.userOneId === userId ? f.userTwo : f.userOne;
        return {
          id: friend.id,
          name: friend.name,
          email: friend.email,
          avatar: friend.profile?.avatar || 'owl',
          status: 'online', // In a real app, track this via socket
        };
      });
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async getPendingRequests(userId: string) {
    try {
      const requests = await this.friendRepository.find({
        where: {
          status: FriendStatus.PENDING,
          actionUserId: Not(userId),
          userOneId: userId,
        },
        relations: ['userOne', 'userOne.profile', 'userTwo', 'userTwo.profile'],
      });

      // Also check the other way
      const requests2 = await this.friendRepository.find({
        where: {
          status: FriendStatus.PENDING,
          actionUserId: Not(userId),
          userTwoId: userId,
        },
        relations: ['userOne', 'userOne.profile', 'userTwo', 'userTwo.profile'],
      });

      return [...requests, ...requests2].map((f) => {
        const sender = f.actionUserId === f.userOneId ? f.userOne : f.userTwo;
        return {
          id: f.id,
          senderId: sender.id,
          senderName: sender.name,
          senderEmail: sender.email,
          avatar: sender.profile?.avatar || 'owl',
          createdAt: f.createdAt,
        };
      });
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async searchUsers(query: string, currentUserId: string, offset: number = 0) {
    try {
      const searchPattern = `%${query}%`;
      return this.userRepository
        .find({
          where: [
            { name: Like(searchPattern), id: Not(currentUserId) },
            { email: Like(searchPattern), id: Not(currentUserId) },
          ],
          relations: ['profile'],
          take: 10,
          skip: offset,
        })
        .then((users) =>
          users.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            avatar: u.profile?.avatar || 'owl',
          })),
        );
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
