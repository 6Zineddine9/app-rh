import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePositionDto } from './dto/create-position.dto.js';
import { UpdatePositionDto } from './dto/update-position.dto.js';


@Injectable()
export class PositionsService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreatePositionDto) {
    return this.prisma.position.create({ data: dto });
  }

  findAll() {
    return this.prisma.position.findMany();
  }

  findOne(id: string) {
    return this.prisma.position.findUniqueOrThrow({ where: { id } });
  }

  update(id: string, dto: UpdatePositionDto) {
    return this.prisma.position.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    const count = await this.prisma.employee.count({ where: { positionId: id } });
    if (count > 0) {
      throw new BadRequestException(
        `Impossible de supprimer : ${count} employé(s) occupent ce poste.`,
      );
    }
    return this.prisma.position.delete({ where: { id } });
  }
}