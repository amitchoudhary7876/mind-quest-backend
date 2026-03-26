import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserProfile } from './user-profile.entity';
import { User } from '../auth/user.entity';
import { CreateProfileDto, UpdateInterestsDto } from './dto/profile.dto';

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(UserProfile)
    private profileRepository: Repository<UserProfile>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async createOrUpdateProfile(
    userId: string,
    createProfileDto: CreateProfileDto,
  ) {
    try {
      const { age, gender, location, interests } = createProfileDto;

      // Check if profile exists
      let profile = await this.profileRepository.findOne({ where: { userId } });

      if (profile) {
        // Update existing profile
        profile.age = age;
        profile.gender = gender;
        if (location) profile.location = location;
        profile.interests = interests;
      } else {
        // Create new profile
        profile = this.profileRepository.create({
          userId,
          age,
          gender,
          location,
          interests,
        });
      }

      await this.profileRepository.save(profile);

      // Mark user profile as complete
      await this.userRepository.update(userId, { profileComplete: true });

      return {
        message: 'Profile saved successfully',
        profile,
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async getProfile(userId: string) {
    try {
      const profile = await this.profileRepository.findOne({
        where: { userId },
        relations: ['user'],
      });

      if (!profile) {
        throw new NotFoundException('Profile not found');
      }

      return profile;
    } catch (error) {
      console.error(error);
      throw error;
    }
  }

  async updateInterests(
    userId: string,
    updateInterestsDto: UpdateInterestsDto,
  ) {
    try {
      const profile = await this.profileRepository.findOne({
        where: { userId },
      });

      if (!profile) {
        throw new NotFoundException('Profile not found');
      }

      profile.interests = updateInterestsDto.interests;
      await this.profileRepository.save(profile);

      return {
        message: 'Interests updated successfully',
        interests: profile.interests,
      };
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
}
