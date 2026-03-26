import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { User } from './user.entity';
import { GameProgress } from '../game/game-progress.entity';
import { UserProfile } from '../profile/user-profile.entity';
import { SignupDto, LoginDto, VerifyOtpDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(GameProgress)
    private gameProgressRepository: Repository<GameProgress>,
    @InjectRepository(UserProfile)
    private userProfileRepository: Repository<UserProfile>,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async signup(signupDto: SignupDto) {
    try {
      const { name, email, password, interests, avatar } = signupDto;

      // Check if user already exists
      const existingUser = await this.userRepository.findOne({
        where: { email },
      });
      if (existingUser) {
        throw new ConflictException('User with this email already exists');
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Generate OTP (default 123456 for testing)
      const otp = this.configService.get('OTP_DEFAULT') || '123456';

      // Create user
      const user = this.userRepository.create({
        name,
        email,
        passwordHash,
        otp,
        isVerified: false,
        profileComplete: false,
      });

      const savedUser = await this.userRepository.save(user);

      // Create Profile with interests
      if (interests && interests.length > 0) {
        const profile = this.userProfileRepository.create({
          userId: savedUser.id,
          interests: interests,
          avatar: signupDto.avatar || 'owl',
        });
        await this.userProfileRepository.save(profile);
      }

      // In production, send OTP via email/SMS here
      console.log(`OTP for ${email}: ${otp}`);

      return {
        message: 'User registered successfully. Please verify OTP.',
        email: user.email,
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async verifyOtp(verifyOtpDto: VerifyOtpDto) {
    try {
      const { email, otp } = verifyOtpDto;

      const user = await this.userRepository.findOne({ where: { email } });
      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (user.isVerified) {
        throw new ConflictException('User already verified');
      }

      if (user.otp !== otp) {
        throw new UnauthorizedException('Invalid OTP');
      }

      // Mark user as verified
      user.isVerified = true;
      user.otp = null;
      await this.userRepository.save(user);

      // Initialize game progress
      const gameProgress = this.gameProgressRepository.create({
        userId: user.id,
        currentLevel: 1,
        totalCoins: 200, // Signup Bonus
        questionsAnswered: 0,
        totalScore: 0,
      });
      await this.gameProgressRepository.save(gameProgress);

      return {
        message: 'OTP verified successfully. You can now login.',
      };
    } catch (error) {
      throw error;
    }
  }

  async login(loginDto: LoginDto) {
    try {
      const { email, password } = loginDto;

      const user = await this.userRepository.findOne({
        where: { email },
        relations: ['profile'],
      });
      if (!user) {
        throw new UnauthorizedException('Invalid credentials');
      }

      if (!user.isVerified) {
        throw new UnauthorizedException('Please verify your account first');
      }

      // Verify password
      if (!user.passwordHash) {
        throw new UnauthorizedException(
          'Please login with your social account',
        );
      }

      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid credentials');
      }

      // Instead of returning token, send OTP for login verification
      const otp = this.configService.get('OTP_DEFAULT') || '123456';
      user.otp = otp;
      await this.userRepository.save(user);

      console.log(`Login OTP for ${email}: ${otp}`);

      return {
        message: 'OTP sent for login verification',
        email: user.email,
        requiresOtp: true,
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async verifyLoginOtp(verifyOtpDto: VerifyOtpDto) {
    try {
      const { email, otp } = verifyOtpDto;

      const user = await this.userRepository.findOne({
        where: { email },
        relations: ['profile'],
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (user.otp !== otp) {
        throw new UnauthorizedException('Invalid OTP');
      }

      // Clear OTP after successful verification
      user.otp = null;
      await this.userRepository.save(user);

      // Generate JWT token
      const payload = { sub: user.id, email: user.email };
      const token = this.jwtService.sign(payload);

      return {
        access_token: token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          profileComplete: user.profileComplete,
          avatar: user.profile?.avatar || 'owl',
        },
      };
    } catch (error) {
      throw error;
    }
  }

  async validateSocialUser(profile: any, provider: string) {
    try {
      const { emails, displayName, photos, id } = profile;
      const email = emails[0].value;

      let user = await this.userRepository.findOne({
        where: { email },
        relations: ['profile'],
      });

      if (!user) {
        // Create new user
        user = this.userRepository.create({
          name: displayName,
          email,
          passwordHash: null,
          provider,
          socialId: id,
          isVerified: true, // Social login is verified
          profileComplete: false,
        });

        const savedUser = await this.userRepository.save(user);

        // Initialize game progress
        const gameProgress = this.gameProgressRepository.create({
          userId: savedUser.id,
          currentLevel: 1,
          totalCoins: 50, // Signup Bonus
          questionsAnswered: 0,
          totalScore: 0,
        });
        await this.gameProgressRepository.save(gameProgress);

        // Create Profile (optional, maybe with photo)
      } else {
        // Update provider info if missing
        if (!user.provider) {
          user.provider = provider;
          user.socialId = id;
          if (!user.isVerified) user.isVerified = true; // Trust social email
          await this.userRepository.save(user);
        }
      }

      // Generate JWT
      const payload = { sub: user.id, email: user.email };
      const token = this.jwtService.sign(payload);

      return {
        access_token: token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          profileComplete: user.profileComplete,
          avatar: user.profile?.avatar || 'owl',
        },
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async forgotPassword(email: string) {
    try {
      const user = await this.userRepository.findOne({ where: { email } });
      if (!user) {
        // Don't leak user existence
        return { message: 'If account exists, OTP has been sent.' };
      }

      if (user.provider && !user.passwordHash) {
        // User is social login only
        return { message: 'Please login with your social account.' };
      }

      const otp = this.configService.get('OTP_DEFAULT') || '123456';
      user.otp = otp;
      await this.userRepository.save(user);

      // Mock Email Send
      console.log(`Password Reset OTP for ${email}: ${otp}`);

      return { message: 'OTP sent to your email.' };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async resetPassword(resetDto: any) {
    try {
      // using any to avoid import for now, will fix imports
      const { email, otp, newPassword } = resetDto;
      const user = await this.userRepository.findOne({ where: { email } });

      if (!user || user.otp !== otp) {
        throw new UnauthorizedException('Invalid OTP');
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);
      user.passwordHash = passwordHash;
      user.otp = null;
      await this.userRepository.save(user);

      return { message: 'Password reset successfully. You can now login.' };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async resendOtp(email: string) {
    try {
      const user = await this.userRepository.findOne({ where: { email } });
      if (!user) {
        throw new NotFoundException('User not found');
      }

      const otp = this.configService.get('OTP_DEFAULT') || '123456';
      user.otp = otp;
      await this.userRepository.save(user);

      console.log(`OTP for ${email}: ${otp}`);

      return {
        message: 'OTP resent successfully',
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
