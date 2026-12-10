import { IsNotEmpty, IsString } from 'class-validator';
import { Trim } from '../../common/transforms.js';

export class CreateDepartmentDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  nom: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  responsable: string;
}
