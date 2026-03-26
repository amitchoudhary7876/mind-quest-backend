import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
// Note: We might need a WsAuthGuard later, but for now we'll trust the client sends userId or implement basic handshake auth if needed.
// For simplicity in this demo, we'll allow connection and identify via payload.

interface GameSession {
  roomId: string;
  isPrivate?: boolean;
  p1: {
    id: string;
    socketId: string;
    name: string;
    choice?: string;
    score: number;
  };
  p2: {
    id: string;
    socketId: string;
    name: string;
    choice?: string;
    score: number;
  };
  rounds: number;
  timer?: NodeJS.Timeout;
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class GameGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // Simple in-memory queue for matchmaking
  private waitingPlayer: {
    userId: string;
    socketId: string;
    name: string;
  } | null = null;

  // Active games: roomId -> session
  private activeGames = new Map<string, GameSession>();

  // Private rooms: roomCode -> host (for joining)
  private privateRooms = new Map<
    string,
    { userId: string; socketId: string; name: string }
  >();

  private generateRoomCode(): string {
    try {
      return Math.random().toString(36).substring(2, 6).toUpperCase();
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  handleConnection(client: Socket) {
    try {
      console.log(`Client connected: ${client.id}`);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  handleDisconnect(client: Socket) {
    try {
      console.log(`Client disconnected: ${client.id}`);

      // Remove from queue if waiting
      if (this.waitingPlayer?.socketId === client.id) {
        this.waitingPlayer = null;
      }

      // Remove from private rooms if host disconnects before game starts
      for (const [code, host] of this.privateRooms) {
        if (host.socketId === client.id) {
          this.privateRooms.delete(code);
          console.log(`Private room ${code} closed: Host disconnected`);
          break;
        }
      }

      // Handle active game disconnection: award win to the remaining player
      for (const [roomId, game] of this.activeGames) {
        if (game.p1.socketId === client.id || game.p2.socketId === client.id) {
          const remainingPlayerSocketId =
            game.p1.socketId === client.id
              ? game.p2.socketId
              : game.p1.socketId;
          const winner = game.p1.socketId === client.id ? 'p2' : 'p1';

          this.server.to(roomId).emit('opponentLeft', { winner });
          this.activeGames.delete(roomId);
          break;
        }
      }
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @SubscribeMessage('joinQueue')
  handleJoinQueue(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string; name: string },
  ) {
    try {
      // If already in queue, ignore
      if (this.waitingPlayer?.userId === data.userId) return;

      if (this.waitingPlayer) {
        // Match found!
        const roomId = `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const p1 = this.waitingPlayer;
        const p2 = {
          userId: data.userId,
          socketId: client.id,
          name: data.name,
        };

        this.waitingPlayer = null;

        // Join both to room
        this.server.sockets.sockets.get(p1.socketId)?.join(roomId);
        client.join(roomId);

        // Create session
        this.activeGames.set(roomId, {
          roomId,
          p1: { id: p1.userId, socketId: p1.socketId, name: p1.name, score: 0 },
          p2: { id: p2.userId, socketId: p2.socketId, name: p2.name, score: 0 },
          rounds: 1,
        });

        // Notify players
        this.server.to(roomId).emit('matchFound', {
          roomId,
          p1: { id: p1.userId, name: p1.name, socketId: p1.socketId },
          p2: { id: p2.userId, name: p2.name, socketId: p2.socketId },
        });

        this.startRoundTimer(roomId);
        console.log(`Match started: ${p1.name} vs ${p2.name} in ${roomId}`);
      } else {
        // WaitFor opponent
        this.waitingPlayer = {
          userId: data.userId,
          socketId: client.id,
          name: data.name,
        };
        client.emit('queueJoined');
        console.log(`Player joined queue: ${data.name}`);
      }
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @SubscribeMessage('createPrivateRoom')
  handleCreatePrivateRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string; name: string },
  ) {
    try {
      console.log(
        `Received createPrivateRoom request from user: ${data.name} (ID: ${data.userId})`,
      );
      try {
        const roomCode = this.generateRoomCode();
        this.privateRooms.set(roomCode, {
          userId: data.userId,
          socketId: client.id,
          name: data.name,
        });
        client.join(roomCode);
        client.emit('privateRoomCreated', { roomCode });
        console.log(
          `Private room created: ${roomCode} by ${data.name} (Socket: ${client.id})`,
        );
      } catch (error) {
        console.error('Error creating private room:', error);
        client.emit('error', { message: 'Failed to create private room' });
      }
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  @SubscribeMessage('joinPrivateRoom')
  handleJoinPrivateRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string; name: string; roomCode: string },
  ) {
    try {
      const roomCode = data.roomCode.toUpperCase();
      console.log(`[Socket] Attempt to join private room: ${roomCode} by ${data.name} (${data.userId})`);
      const host = this.privateRooms.get(roomCode);

      if (!host) {
        console.warn(`[Socket] Room not found or expired: ${roomCode}`);
        client.emit('error', { message: 'Room not found or expired' });
        return;
      }

      if (host.userId === data.userId) {
        console.warn(`[Socket] User ${data.userId} tried to join their own room ${roomCode}`);
        client.emit('error', { message: 'You cannot join your own room' });
        return;
      }

      const hostSocket = this.server.sockets.sockets.get(host.socketId);
      if (!hostSocket) {
        console.warn(`[Socket] Host socket ${host.socketId} not found for room ${roomCode}`);
        this.privateRooms.delete(roomCode);
        client.emit('error', { message: 'Host is no longer available' });
        return;
      }

      const roomId = `private_${roomCode}_${Date.now()}`;
      const p1 = host;
      const p2 = { userId: data.userId, socketId: client.id, name: data.name };

      // Successfully matching - clean up the room code
      this.privateRooms.delete(roomCode);

      hostSocket.join(roomId);
      client.join(roomId);

      // Create session
      this.activeGames.set(roomId, {
        roomId,
        isPrivate: true,
        p1: { id: p1.userId, socketId: p1.socketId, name: p1.name, score: 0 },
        p2: { id: p2.userId, socketId: p2.socketId, name: p2.name, score: 0 },
        rounds: 1,
      });

      // Notify players
      this.server.to(roomId).emit('matchFound', {
        roomId,
        p1: { id: p1.userId, name: p1.name, socketId: p1.socketId },
        p2: { id: p2.userId, name: p2.name, socketId: p2.socketId },
      });

      this.startRoundTimer(roomId);
      console.log(`[Socket] Private Match started: ${p1.name} vs ${p2.name} in ${roomId}`);
    } catch (error) {
      console.error('[Socket] Error joining private room:', error);
      client.emit('error', { message: 'Failed to join private room' });
    }
  }

  @SubscribeMessage('makeMove')
  handleMakeMove(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: { roomId: string; choice: 'rock' | 'paper' | 'scissors' },
  ) {
    try {
      const game = this.activeGames.get(data.roomId);
      if (!game) return;

      const isP1 = game.p1.socketId === client.id;
      const isP2 = game.p2.socketId === client.id;

      if (!isP1 && !isP2) return;

      // Record move
      if (isP1) game.p1.choice = data.choice;
      else game.p2.choice = data.choice;

      // Notify that player made a move (but hide what it is)
      this.server
        .to(data.roomId)
        .emit('opponentMadeMove', { playerId: isP1 ? game.p1.id : game.p2.id });

      // Check if both moved
      if (game.p1.choice && game.p2.choice) {
        if (game.timer) clearTimeout(game.timer);
        this.resolveRound(game);
      }
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  private startRoundTimer(roomId: string) {
    try {
      const game = this.activeGames.get(roomId);
      if (!game) return;

      if (game.timer) clearTimeout(game.timer);

      game.timer = setTimeout(() => {
        this.handleTimeout(roomId);
      }, 30000); // 30 seconds for P2P
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  private handleTimeout(roomId: string) {
    try {
      const game = this.activeGames.get(roomId);
      if (!game) return;

      const choices: ('rock' | 'paper' | 'scissors')[] = [
        'rock',
        'paper',
        'scissors',
      ];

      if (!game.p1.choice) {
        game.p1.choice = choices[Math.floor(Math.random() * choices.length)];
      }
      if (!game.p2.choice) {
        game.p2.choice = choices[Math.floor(Math.random() * choices.length)];
      }

      this.resolveRound(game);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  private resolveRound(game: GameSession) {
    try {
      const c1 = game.p1.choice!;
      const c2 = game.p2.choice!;

      let winner: 'p1' | 'p2' | 'draw';

      if (c1 === c2) {
        winner = 'draw';
      } else if (
        (c1 === 'rock' && c2 === 'scissors') ||
        (c1 === 'paper' && c2 === 'rock') ||
        (c1 === 'scissors' && c2 === 'paper')
      ) {
        winner = 'p1';
        game.p1.score++;
      } else {
        winner = 'p2';
        game.p2.score++;
      }

      // Reset choices
      game.p1.choice = undefined;
      game.p2.choice = undefined;

      // Emit round result
      this.server.to(game.roomId).emit('roundResult', {
        winner,
        p1Choice: c1,
        p2Choice: c2,
        scores: { p1: game.p1.score, p2: game.p2.score },
        round: game.rounds,
      });

      game.rounds++;

      // End game after 5 rounds or if someone wins 3
      if (game.p1.score >= 3 || game.p2.score >= 3 || game.rounds > 5) {
        // Fixed logic: best of 5, or first to 3
        const gameWinner =
          game.p1.score > game.p2.score
            ? 'p1'
            : game.p2.score > game.p1.score
              ? 'p2'
              : 'draw';
        this.server.to(game.roomId).emit('gameOver', { winner: gameWinner });
        this.activeGames.delete(game.roomId);
      } else {
        // Ready for next round
        this.server.to(game.roomId).emit('nextRound', { round: game.rounds });
        this.startRoundTimer(game.roomId);
      }
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
