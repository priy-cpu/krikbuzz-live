
const prisma = require('../config/prisma');

async function main() {
  const match = await prisma.match.upsert({
    where: {
      id: 'demo'
    },
    update: {},
    create: {
      id: 'demo',
      status: 'LIVE',
      innings: 1,
      currentOver: 0
    }
  });

  console.log('Demo match ready:', match);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
