import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { TrimLower } from '../../common/transforms.js';

export class LoginDto {
  @TrimLower()
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
