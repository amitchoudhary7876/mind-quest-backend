import { IsNotEmpty, IsString, IsIn } from 'class-validator';

export class PlayRoundDto {
  @IsNotEmpty()
  @IsString()
  @IsIn(['stone', 'paper', 'scissors'])
  choice: string;
}
