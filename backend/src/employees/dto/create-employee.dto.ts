import {
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
} from 'class-validator';
import { Trim, TrimLower } from '../../common/transforms.js';

export class CreateEmployeeDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  matricule: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  nom: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  prenom: string;

  @TrimLower()
  @IsEmail()
  email: string;

  @Trim()
  @Matches(/^\+?[0-9\s]{8,15}$/, { message: 'telephone invalide' })
  telephone: string;

  @IsDateString()
  dateEmbauche: string;

  @Matches(/^[0-9a-fA-F]{24}$/, { message: 'departmentId invalide' })
  departmentId: string;

  @Matches(/^[0-9a-fA-F]{24}$/, { message: 'positionId invalide' })
  positionId: string;
}
