import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanExpiredInvites() {
  console.log('🧹 Cleaning expired team invites...');

  try {
    // Delete all expired invites
    const result = await prisma.teamInvite.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });

    console.log(`✅ Deleted ${result.count} expired invite(s)`);

    // Also set expiresAt for invites that don't have it (legacy invites)
    const invitesWithoutExpiry = await prisma.teamInvite.findMany({
      where: {
        expiresAt: null,
      },
    });

    if (invitesWithoutExpiry.length > 0) {
      console.log(`📅 Found ${invitesWithoutExpiry.length} invite(s) without expiration date`);
      console.log('   Setting expiration to 7 days from creation date...');

      for (const invite of invitesWithoutExpiry) {
        const expiresAt = new Date(invite.createdAt.getTime() + 7 * 24 * 60 * 60 * 1000);
        await prisma.teamInvite.update({
          where: { id: invite.id },
          data: { expiresAt },
        });
      }

      console.log(`✅ Updated ${invitesWithoutExpiry.length} invite(s) with expiration dates`);
    }

    // Delete expired invites again (in case some legacy ones are now expired)
    const result2 = await prisma.teamInvite.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });

    if (result2.count > 0) {
      console.log(`✅ Deleted ${result2.count} additional expired invite(s)`);
    }

    console.log('✨ Cleanup complete!');
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

cleanExpiredInvites();
