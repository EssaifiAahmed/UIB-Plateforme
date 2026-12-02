
const { PrismaClient } = require('@prisma/client');

async function main() {
  const prisma = new PrismaClient();
  try {
    const users = await prisma.compteUtilisateur.findMany({
      include: {
        personne: true
      }
    });
    console.log('---START_USERS---');
    console.log(JSON.stringify(users, null, 2));
    console.log('---END_USERS---');
  } catch (error) {
    console.error('Error fetching users:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
