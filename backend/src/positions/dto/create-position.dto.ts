import { IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';
import { Trim } from '../../common/transforms.js';

export class CreatePositionDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  intitule: string;

  @IsNumber()
  @Min(0)
  salaireBase: number;
}
