import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class ConfirmDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  code: string;
}
