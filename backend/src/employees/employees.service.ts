import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { UpdateEmployeeDto } from './dto/update-employee.dto.js';

const include = { department: true, position: true };

@Injectable()
export class EmployeesService {
  constructor(private prisma: PrismaService) {}

  // MongoDB has no foreign keys: make sure the referenced documents exist.
  private async assertRefs(departmentId?: string, positionId?: string) {
    if (departmentId) {
      const n = await this.prisma.department.count({ where: { id: departmentId } });
      if (!n) throw new BadRequestException('Département introuvable');
    }
    if (positionId) {
      const n = await this.prisma.position.count({ where: { id: positionId } });
      if (!n) throw new BadRequestException('Poste introuvable');
    }
  }

  async create(dto: CreateEmployeeDto) {
    await this.assertRefs(dto.departmentId, dto.positionId);
    return this.prisma.employee.create({
      data: { ...dto, dateEmbauche: new Date(dto.dateEmbauche) },
      include,
    });
  }

  findAll() {
    return this.prisma.employee.findMany({ include });
  }

  findOne(id: string) {
    return this.prisma.employee.findUniqueOrThrow({ where: { id }, include });
  }

  async update(id: string, dto: UpdateEmployeeDto) {
    await this.assertRefs(dto.departmentId, dto.positionId);
    const { dateEmbauche, ...rest } = dto;
    return this.prisma.employee.update({
      where: { id },
      data: { ...rest, ...(dateEmbauche && { dateEmbauche: new Date(dateEmbauche) }) },
      include,
    });
  }

  remove(id: string) {
    return this.prisma.employee.delete({ where: { id } });
  }
}
