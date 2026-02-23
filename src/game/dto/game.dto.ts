import { IsNotEmpty, IsString } from 'class-validator';

export class AnswerQuestionDto {
  @IsNotEmpty()
  @IsString()
  question: string;

  @IsNotEmpty()
  @IsString()
  answer: string;
}
