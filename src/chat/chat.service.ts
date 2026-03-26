import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from './message.entity';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
  ) {}

  async saveMessage(senderId: string, receiverId: string, content: string) {
    try {
      const message = this.messageRepository.create({
        senderId,
        receiverId,
        content,
      });
      return this.messageRepository.save(message);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async getChatHistory(userOneId: string, userTwoId: string) {
    try {
      return this.messageRepository.find({
        where: [
          { senderId: userOneId, receiverId: userTwoId },
          { senderId: userTwoId, receiverId: userOneId },
        ],
        order: { createdAt: 'ASC' },
      });
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
