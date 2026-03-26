import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ChatGateway {
  @WebSocketServer()
  server: Server;

  constructor(private readonly chatService: ChatService) {}

  // Map to store userId -> socketId for direct messaging
  private userSockets = new Map<string, string>();

  @SubscribeMessage('register')
  handleRegister(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string },
  ) {
    try {
      this.userSockets.set(data.userId, client.id);
      console.log(`User ${data.userId} registered with socket ${client.id}`);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: { senderId: string; receiverId: string; content: string },
  ) {
    try {
      // Save to DB
      const savedMsg = await this.chatService.saveMessage(
        data.senderId,
        data.receiverId,
        data.content,
      );

      // Send to receiver if online
      const receiverSocketId = this.userSockets.get(data.receiverId);
      if (receiverSocketId) {
        this.server.to(receiverSocketId).emit('newMessage', savedMsg);
      }

      // Also send back to sender (confirming delivery)
      client.emit('messageSent', savedMsg);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  // Generic method to send notifications to specific users
  sendNotification(userId: string, event: string, payload: any) {
    try {
      const socketId = this.userSockets.get(userId);
      if (socketId) {
        this.server.to(socketId).emit(event, payload);
        return true;
      }
      return false;
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  handleDisconnect(client: Socket) {
    try {
      // Clean up mapping
      for (const [userId, socketId] of this.userSockets.entries()) {
        if (socketId === client.id) {
          this.userSockets.delete(userId);
          break;
        }
      }
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
