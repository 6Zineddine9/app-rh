import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pkg from '@prisma/client';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const nom = process.env.ADMIN_NAME?.trim() || 'Responsable RH';
const reset = process.argv.includes('--reset');

if (!email || !password) {
  console.error('ADMIN_EMAIL et ADMIN_PASSWORD doivent être définis dans .env');
  process.exit(1);
}
if (password.length < 10) {
  console.error('ADMIN_PASSWORD doit contenir au moins 10 caractères');
  process.exit(1);
}

try {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && !reset) {
    console.log(`Le compte ${email} existe déjà. Utilisez --reset pour changer son mot de passe.`);
  } else {
    const passwordHash = await bcrypt.hash(password, 12);
    if (existing) {
      await prisma.user.update({ where: { email }, data: { passwordHash, nom } });
      console.log(`Mot de passe de ${email} mis à jour.`);
    } else {
      await prisma.user.create({ data: { email, passwordHash, nom } });
      console.log(`Compte créé : ${email}`);
    }
  }
} finally {
  await prisma.$disconnect();
}
