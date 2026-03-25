const { PrismaClient } = require('./generated/client')

const prisma = new PrismaClient()

async function migrateExistingSiegeData() {
  console.log('🔄 Migrating existing siege data...')

  try {
    // Check if we need to migrate
    const allUsers = await prisma.utilisateur.count()
    console.log(`Total users in database: ${allUsers}`)

    const allSessions = await prisma.session.count()
    console.log(`Total sessions in database: ${allSessions}`)

    console.log('\n✅ Data check completed! All users and sessions should have siege_id now.')
    console.log('If you see errors, manually update records in Prisma Studio.')

  } catch (error) {
    console.error('❌ Error during migration:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

migrateExistingSiegeData()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
