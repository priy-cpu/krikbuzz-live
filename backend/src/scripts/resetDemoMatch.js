const prisma = require('../config/prisma');

async function resetDemoMatch() {
  const archiveId = 'demo-archive-20261224';

  await prisma.$transaction(async (tx) => {
    const oldMatch = await tx.match.findUnique({
      where: { id: 'demo' }
    });

    if (!oldMatch) {
      throw new Error('Demo match not found.');
    }

    const existingArchive = await tx.match.findUnique({
      where: { id: archiveId }
    });

    if (existingArchive) {
      throw new Error(
        'Archive already exists. Stopping safely to prevent data loss.'
      );
    }

    // 1. Create archive match.
    await tx.match.create({
      data: {
        id: archiveId,
        status: 'COMPLETED',
        innings: oldMatch.innings,
        currentOver: oldMatch.currentOver,
        createdAt: oldMatch.createdAt
      }
    });

    // 2. Move historical balls.
    await tx.ball.updateMany({
      where: { matchId: 'demo' },
      data: { matchId: archiveId }
    });

    // 3. Move historical predictions.
    await tx.prediction.updateMany({
      where: { matchId: 'demo' },
      data: { matchId: archiveId }
    });

    // 4. Move historical chat messages.
    await tx.chatMessage.updateMany({
      where: { matchId: 'demo' },
      data: { matchId: archiveId }
    });

    // 5. Delete the now-empty old match.
    await tx.match.delete({
      where: { id: 'demo' }
    });

    // 6. Create a fresh demo match.
    await tx.match.create({
      data: {
        id: 'demo',
        status: 'LIVE',
        innings: 1,
        currentOver: 0
      }
    });
  });

  console.log('Demo match safely reset!');
  console.log('Old data archived as:', archiveId);
  console.log('Fresh demo match created: demo');
}

resetDemoMatch()
  .catch((error) => {
    console.error('Reset failed:', error.message);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });