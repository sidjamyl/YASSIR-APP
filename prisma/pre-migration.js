/**
 * PRE-MIGRATION SCRIPT - GIG-APP
 * 
 * Ce script DOIT être exécuté AVANT `prisma db push` pour migrer les données
 * sans perte lors des changements de schéma breaking.
 * 
 * Changements gérés :
 * 1. SiegeSocial enum → table Siege + FK siege_id (Utilisateur & Session)
 * 2. Session.budget (Int) → budget_ttc (Float)
 * 3. Création table Categorie
 * 
 * Le script est IDEMPOTENT : safe à exécuter plusieurs fois.
 */

const { PrismaClient } = require('./generated/client')
const prisma = new PrismaClient()

// ============================================================
// Helpers
// ============================================================

async function tableExists(tableName) {
  const result = await prisma.$queryRawUnsafe(`
    SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.TABLES 
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${tableName}'
  `)
  return Number(result[0].cnt) > 0
}

async function columnExists(tableName, columnName) {
  const result = await prisma.$queryRawUnsafe(`
    SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = '${tableName}' 
    AND COLUMN_NAME = '${columnName}'
  `)
  return Number(result[0].cnt) > 0
}

async function columnIsEnum(tableName, columnName) {
  const result = await prisma.$queryRawUnsafe(`
    SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = DATABASE() 
    AND TABLE_NAME = '${tableName}' 
    AND COLUMN_NAME = '${columnName}'
  `)
  if (result.length === 0) return false
  return result[0].DATA_TYPE === 'enum'
}

async function getCount(tableName) {
  try {
    const result = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as cnt FROM \`${tableName}\``)
    return Number(result[0].cnt)
  } catch {
    return -1 // table doesn't exist
  }
}

// ============================================================
// Migration Steps
// ============================================================

async function step1_createSiegeTable() {
  console.log('\n📋 Étape 1 : Table Siege')

  if (await tableExists('Siege')) {
    console.log('  ℹ️  Table Siege existe déjà, vérification des données...')
    const count = await getCount('Siege')
    console.log(`  ℹ️  ${count} siège(s) trouvé(s)`)
    if (count === 0) {
      console.log('  ⚠️  Table vide, insertion des sièges...')
      await prisma.$executeRawUnsafe(`
        INSERT INTO Siege (id, code, nom, actif) VALUES 
        (1, 'ORAN', 'Oran', 1),
        (2, 'ALGER', 'Alger', 1),
        (3, 'CONSTANTINE', 'Constantine', 1)
      `)
      console.log('  ✅ 3 sièges insérés')
    }
    return
  }

  console.log('  🔨 Création de la table Siege...')
  await prisma.$executeRawUnsafe(`
    CREATE TABLE \`Siege\` (
      \`id\` INT NOT NULL AUTO_INCREMENT,
      \`code\` VARCHAR(191) NOT NULL,
      \`nom\` VARCHAR(191) NOT NULL,
      \`actif\` TINYINT(1) NOT NULL DEFAULT 1,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`Siege_code_key\` (\`code\`)
    )
  `)

  await prisma.$executeRawUnsafe(`
    INSERT INTO \`Siege\` (\`id\`, \`code\`, \`nom\`, \`actif\`) VALUES 
    (1, 'ORAN', 'Oran', 1),
    (2, 'ALGER', 'Alger', 1),
    (3, 'CONSTANTINE', 'Constantine', 1)
  `)

  console.log('  ✅ Table Siege créée avec ORAN=1, ALGER=2, CONSTANTINE=3')
}

async function step2_createCategorieTable() {
  console.log('\n📋 Étape 2 : Table Categorie')

  if (await tableExists('Categorie')) {
    console.log('  ℹ️  Table Categorie existe déjà')
    return
  }

  console.log('  🔨 Création de la table Categorie...')
  await prisma.$executeRawUnsafe(`
    CREATE TABLE \`Categorie\` (
      \`id\` INT NOT NULL AUTO_INCREMENT,
      \`code\` VARCHAR(191) NOT NULL,
      \`nom\` VARCHAR(191) NOT NULL,
      \`actif\` TINYINT(1) NOT NULL DEFAULT 1,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`Categorie_code_key\` (\`code\`)
    )
  `)

  console.log('  ✅ Table Categorie créée')
}

async function step3_migrateUtilisateurSiege() {
  console.log('\n📋 Étape 3 : Migration Utilisateur.siege (enum) → siege_id (FK)')

  const hasSiegeEnum = await columnExists('Utilisateur', 'siege')
  const hasSiegeId = await columnExists('Utilisateur', 'siege_id')

  if (!hasSiegeEnum && hasSiegeId) {
    console.log('  ℹ️  Déjà migré (siege_id existe, siege enum absent)')
    return
  }

  if (!hasSiegeEnum && !hasSiegeId) {
    console.log('  ℹ️  Aucune colonne siege trouvée (nouvelle DB ?), prisma db push s\'en chargera')
    return
  }

  // hasSiegeEnum is true → need to migrate
  const isEnum = await columnIsEnum('Utilisateur', 'siege')
  if (!isEnum) {
    console.log('  ℹ️  Colonne siege existe mais n\'est pas un enum, skip')
    return
  }

  console.log('  🔄 Migration en cours...')

  // Snapshot des données siege actuelles
  const siegeData = await prisma.$queryRawUnsafe(`
    SELECT siege, COUNT(*) as cnt FROM \`Utilisateur\` GROUP BY siege
  `)
  console.log('  📊 Répartition actuelle des sièges:')
  for (const row of siegeData) {
    console.log(`     ${row.siege}: ${Number(row.cnt)} utilisateur(s)`)
  }

  // Ajouter siege_id si absent
  if (!hasSiegeId) {
    console.log('  🔨 Ajout colonne siege_id...')
    await prisma.$executeRawUnsafe(
      'ALTER TABLE `Utilisateur` ADD COLUMN `siege_id` INT NOT NULL DEFAULT 1'
    )
  }

  // Mapper les données
  console.log('  🔄 Mapping siege → siege_id...')
  await prisma.$executeRawUnsafe(`
    UPDATE \`Utilisateur\` SET \`siege_id\` = CASE \`siege\`
      WHEN 'ORAN' THEN 1
      WHEN 'ALGER' THEN 2
      WHEN 'CONSTANTINE' THEN 3
      ELSE 1
    END
  `)

  // Vérifier le mapping
  const mappedData = await prisma.$queryRawUnsafe(`
    SELECT siege_id, COUNT(*) as cnt FROM \`Utilisateur\` GROUP BY siege_id
  `)
  console.log('  📊 Après mapping siege_id:')
  for (const row of mappedData) {
    const siegeName = { 1: 'ORAN', 2: 'ALGER', 3: 'CONSTANTINE' }[Number(row.siege_id)] || 'INCONNU'
    console.log(`     siege_id=${row.siege_id} (${siegeName}): ${Number(row.cnt)} utilisateur(s)`)
  }

  // Supprimer l'ancienne colonne enum
  console.log('  🗑️  Suppression ancienne colonne siege (enum)...')
  await prisma.$executeRawUnsafe('ALTER TABLE `Utilisateur` DROP COLUMN `siege`')

  console.log('  ✅ Utilisateur.siege migré vers siege_id')
}

async function step4_migrateSessionSiege() {
  console.log('\n📋 Étape 4 : Migration Session.siege (enum) → siege_id (FK)')

  const hasSiegeEnum = await columnExists('Session', 'siege')
  const hasSiegeId = await columnExists('Session', 'siege_id')

  if (!hasSiegeEnum && hasSiegeId) {
    console.log('  ℹ️  Déjà migré')
    return
  }

  if (!hasSiegeEnum && !hasSiegeId) {
    console.log('  ℹ️  Aucune colonne siege, prisma db push s\'en chargera')
    return
  }

  const isEnum = await columnIsEnum('Session', 'siege')
  if (!isEnum) {
    console.log('  ℹ️  Colonne siege n\'est pas un enum, skip')
    return
  }

  console.log('  🔄 Migration en cours...')

  // Snapshot
  const siegeData = await prisma.$queryRawUnsafe(`
    SELECT siege, COUNT(*) as cnt FROM \`Session\` GROUP BY siege
  `)
  console.log('  📊 Répartition actuelle (sessions):')
  for (const row of siegeData) {
    console.log(`     ${row.siege}: ${Number(row.cnt)} session(s)`)
  }

  if (!hasSiegeId) {
    await prisma.$executeRawUnsafe(
      'ALTER TABLE `Session` ADD COLUMN `siege_id` INT NOT NULL DEFAULT 1'
    )
  }

  await prisma.$executeRawUnsafe(`
    UPDATE \`Session\` SET \`siege_id\` = CASE \`siege\`
      WHEN 'ORAN' THEN 1
      WHEN 'ALGER' THEN 2
      WHEN 'CONSTANTINE' THEN 3
      ELSE 1
    END
  `)

  await prisma.$executeRawUnsafe('ALTER TABLE `Session` DROP COLUMN `siege`')
  console.log('  ✅ Session.siege migré vers siege_id')
}

async function step5_migrateSessionBudget() {
  console.log('\n📋 Étape 5 : Migration Session.budget (Int) → budget_ttc (Float)')

  const hasBudgetInt = await columnExists('Session', 'budget')
  const hasBudgetTtc = await columnExists('Session', 'budget_ttc')

  if (!hasBudgetInt && hasBudgetTtc) {
    console.log('  ℹ️  Déjà migré (budget_ttc existe, budget absent)')
    return
  }

  if (!hasBudgetInt && !hasBudgetTtc) {
    console.log('  ℹ️  Aucune colonne budget, prisma db push s\'en chargera')
    return
  }

  console.log('  🔄 Migration en cours...')

  // Snapshot
  const budgetData = await prisma.$queryRawUnsafe(`
    SELECT id, nom, budget FROM \`Session\` WHERE budget IS NOT NULL
  `)
  if (budgetData.length > 0) {
    console.log(`  📊 ${budgetData.length} session(s) avec budget:`)
    for (const row of budgetData) {
      console.log(`     Session #${row.id} "${row.nom}": ${Number(row.budget)} DZD`)
    }
  } else {
    console.log('  ℹ️  Aucune session avec budget renseigné')
  }

  // Ajouter budget_ttc si absent
  if (!hasBudgetTtc) {
    await prisma.$executeRawUnsafe(
      'ALTER TABLE `Session` ADD COLUMN `budget_ttc` DOUBLE NULL'
    )
  }

  // Ajouter budget_ht si absent
  if (!(await columnExists('Session', 'budget_ht'))) {
    await prisma.$executeRawUnsafe(
      'ALTER TABLE `Session` ADD COLUMN `budget_ht` DOUBLE NULL'
    )
  }

  // Copier budget → budget_ttc
  console.log('  🔄 Copie budget → budget_ttc...')
  await prisma.$executeRawUnsafe(`
    UPDATE \`Session\` SET \`budget_ttc\` = CAST(\`budget\` AS DOUBLE) WHERE \`budget\` IS NOT NULL
  `)

  // Supprimer ancien budget
  console.log('  🗑️  Suppression ancienne colonne budget (Int)...')
  await prisma.$executeRawUnsafe('ALTER TABLE `Session` DROP COLUMN `budget`')

  // Vérification
  const afterData = await prisma.$queryRawUnsafe(`
    SELECT id, budget_ttc FROM \`Session\` WHERE budget_ttc IS NOT NULL
  `)
  console.log(`  📊 Après migration: ${afterData.length} session(s) avec budget_ttc`)

  console.log('  ✅ Session.budget migré vers budget_ttc')
}

// ============================================================
// Main
// ============================================================

async function main() {
  console.log('═══════════════════════════════════════════')
  console.log('🔄 PRÉ-MIGRATION GIG-APP')
  console.log('═══════════════════════════════════════════')

  // Vérification initiale
  const userCountBefore = await getCount('Utilisateur')
  const sessionCountBefore = await getCount('Session')
  const formationCountBefore = await getCount('Formation')
  const mobiliteCountBefore = await getCount('Mobilite')

  console.log('\n📊 État AVANT migration :')
  console.log(`   Utilisateurs: ${userCountBefore}`)
  console.log(`   Sessions: ${sessionCountBefore}`)
  console.log(`   Formations: ${formationCountBefore}`)
  console.log(`   Mobilités: ${mobiliteCountBefore}`)

  if (userCountBefore === -1) {
    console.log('\n⚠️  Tables principales absentes → nouvelle base de données')
    console.log('   Rien à migrer, prisma db push créera tout.')
    console.log('═══════════════════════════════════════════')
    return
  }

  // Exécution des étapes
  await step1_createSiegeTable()
  await step2_createCategorieTable()
  await step3_migrateUtilisateurSiege()
  await step4_migrateSessionSiege()
  await step5_migrateSessionBudget()

  // Vérification finale
  console.log('\n═══════════════════════════════════════════')
  console.log('📊 VÉRIFICATION FINALE')
  console.log('═══════════════════════════════════════════')

  const userCountAfter = await getCount('Utilisateur')
  const sessionCountAfter = await getCount('Session')
  const formationCountAfter = await getCount('Formation')
  const mobiliteCountAfter = await getCount('Mobilite')

  console.log(`   Utilisateurs: ${userCountBefore} → ${userCountAfter}`)
  console.log(`   Sessions: ${sessionCountBefore} → ${sessionCountAfter}`)
  console.log(`   Formations: ${formationCountBefore} → ${formationCountAfter}`)
  console.log(`   Mobilités: ${mobiliteCountBefore} → ${mobiliteCountAfter}`)

  // Vérifier AUCUNE perte de données
  const checks = [
    { name: 'Utilisateurs', before: userCountBefore, after: userCountAfter },
    { name: 'Sessions', before: sessionCountBefore, after: sessionCountAfter },
    { name: 'Formations', before: formationCountBefore, after: formationCountAfter },
    { name: 'Mobilités', before: mobiliteCountBefore, after: mobiliteCountAfter },
  ]

  let hasError = false
  for (const check of checks) {
    if (check.before !== check.after) {
      console.error(`\n❌ ALERTE : ${check.name} count mismatch! ${check.before} → ${check.after}`)
      hasError = true
    }
  }

  if (hasError) {
    throw new Error('❌ PERTE DE DONNÉES DÉTECTÉE ! Restaurez le backup immédiatement !')
  }

  console.log('\n✅ AUCUNE PERTE DE DONNÉES - Pré-migration terminée avec succès !')
  console.log('═══════════════════════════════════════════\n')
}

main()
  .catch((error) => {
    console.error('\n❌ PRÉ-MIGRATION ÉCHOUÉE :', error.message)
    console.error('💾 Restaurez le backup de la base de données !')
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
