import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

const DUPLICATE_MESSAGES: Record<string, string> = {
  Employee_matricule_key: 'Ce matricule existe déjà',
  Employee_email_key: 'Cet e-mail existe déjà',
  Department_nom_key: 'Un département avec ce nom existe déjà',
  Position_intitule_key: 'Un poste avec cet intitulé existe déjà',
};

const LINKED_MESSAGE =
  'Suppression impossible : des employés sont liés à cet élément';

@Catch()
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(e: any, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    if (e instanceof HttpException) {
      return res.status(e.getStatus()).json(e.getResponse());
    }

    if (e?.code === 'P2002') {
      const target = [e?.meta?.target].flat().map(String).join(',');
      const key = Object.keys(DUPLICATE_MESSAGES).find((k) => target.includes(k));
      const message = key
        ? DUPLICATE_MESSAGES[key]
        : `Valeur déjà utilisée : ${target}`;
      return res
        .status(HttpStatus.CONFLICT)
        .json({ statusCode: HttpStatus.CONFLICT, message });
    }

    const map: Record<string, [number, string]> = {
      P2025: [HttpStatus.NOT_FOUND, 'Élément introuvable'],
      P2023: [HttpStatus.BAD_REQUEST, 'Identifiant invalide'],
      P2003: [HttpStatus.BAD_REQUEST, LINKED_MESSAGE],
      P2014: [HttpStatus.BAD_REQUEST, LINKED_MESSAGE],
    };

    const found = map[e?.code];
    if (found) {
      return res.status(found[0]).json({ statusCode: found[0], message: found[1] });
    }

    console.error(e);
    return res
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json({ statusCode: 500, message: 'Internal server error' });
  }
}
