import {
  IsNotEmpty,
  IsNumber,
  IsString,
  IsArray,
  IsOptional,
  Min,
  Max,
} from 'class-validator';

export class CreateProfileDto {
  @IsNotEmpty()
  @IsNumber()
  @Min(13)
  @Max(100)
  age: number;

  @IsNotEmpty()
  @IsString()
  gender: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsNotEmpty()
  @IsArray()
  @IsString({ each: true })
  interests: string[];
}

export class UpdateInterestsDto {
  @IsNotEmpty()
  @IsArray()
  @IsString({ each: true })
  interests: string[];
}
