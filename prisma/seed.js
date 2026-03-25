const { PrismaClient } = require('./generated/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Début du seeding...')

  try {
    // 1. Créer les sièges par défaut
    console.log('Création des sièges sociaux...')
    
    const siegeOran = await prisma.siege.upsert({
      where: { code: 'ORAN' },
      update: {},
      create: {
        id: 1,
        code: 'ORAN',
        nom: 'Oran',
        actif: true,
      },
    })

    const siegeAlger = await prisma.siege.upsert({
      where: { code: 'ALGER' },
      update: {},
      create: {
        id: 2,
        code: 'ALGER',
        nom: 'Alger',
        actif: true,
      },
    })

    const siegeConstantine = await prisma.siege.upsert({
      where: { code: 'CONSTANTINE' },
      update: {},
      create: {
        id: 3,
        code: 'CONSTANTINE',
        nom: 'Constantine',
        actif: true,
      },
    })

    console.log('✅ Sièges créés')

    // 2. Créer les 3 droits d'accès
    console.log('Création des droits d\'accès...')
    
    const droitAdmin = await prisma.droitAcces.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        peut_voir_tous_les_passeports: true,
        peut_ajouter_formation: true,
        peut_valider_formations: true,
        peut_modifier_mobilite: true,
        peut_assigner_formation: true,
        peut_voir_stats_globale: true,
      },
    })

    const droitManager = await prisma.droitAcces.upsert({
      where: { id: 2 },
      update: {},
      create: {
        id: 2,
        peut_voir_tous_les_passeports: true,
        peut_ajouter_formation: false,
        peut_valider_formations: true,
        peut_modifier_mobilite: true,
        peut_assigner_formation: true,
        peut_voir_stats_globale: true,
      },
    })

    const droitEmploye = await prisma.droitAcces.upsert({
      where: { id: 3 },
      update: {},
      create: {
        id: 3,
        peut_voir_tous_les_passeports: false,
        peut_ajouter_formation: false,
        peut_valider_formations: false,
        peut_modifier_mobilite: false,
        peut_assigner_formation: false,
        peut_voir_stats_globale: false,
      },
    })

    console.log('✅ Droits créés')

    // 3. Créer un poste par défaut
    console.log('Création du poste par défaut...')
    
    const posteDefault = await prisma.poste.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        nom: 'Administrateur Système',
        description: 'Poste d\'administrateur système avec tous les privilèges pour la gestion de l\'application GIG.'
      },
    })

    console.log('✅ Poste par défaut créé')

    // 4. Créer un utilisateur administrateur super sécurisé
    console.log('Création de l\'administrateur...')
    
    const hashedPassword = await bcrypt.hash('Admin@2024!GIG', 12)
    
    const adminUser = await prisma.utilisateur.upsert({
      where: { matricule: 'ADMIN001' },
      update: {
        mot_de_passe: hashedPassword,
        droits_id: 1,
        actif: true
      },
      create: {
        nom: 'ADMINISTRATEUR',
        prenom: 'SYSTÈME',
        matricule: 'ADMIN001',
        email: 'admin@gig-app.local',
        mot_de_passe: hashedPassword,
        date_recrutement: new Date('2024-01-01'),
        droits_id: 1,
        actif: true,
        siege_id: 2 // ALGER
      },
    })

    console.log('✅ Administrateur créé')

    // 5. Créer un utilisateur super manager
    console.log('Création du super manager...')
    
    const hashedPasswordManager = await bcrypt.hash('Manager@2024!GIG', 12)
    
    const managerUser = await prisma.utilisateur.upsert({
      where: { matricule: 'MANAGER001' },
      update: {
        mot_de_passe: hashedPasswordManager,
        droits_id: 3,
        actif: true
      },
      create: {
        nom: 'MANAGER',
        prenom: 'SUPER',
        matricule: 'MANAGER001',
        email: 'manager@gig-app.local',
        mot_de_passe: hashedPasswordManager,
        date_recrutement: new Date('2024-01-01'),
        droits_id: 3,
        actif: true,
        siege_id: 2 // ALGER
      },
    })

    console.log('✅ Super Manager créé')
    
    console.log('\n=== INFORMATIONS DE CONNEXION ===')
    console.log('👑 ADMINISTRATEUR:')
    console.log('   📧 Email: admin@gig-app.local')
    console.log('   🔑 Mot de passe: Admin@2024!GIG')
    console.log('   🆔 Matricule: ADMIN001')
    console.log('   🎯 Droits: Administrateur complet (ID: 1)')
    
    console.log('\n🏢 SUPER MANAGER:')
    console.log('   📧 Email: manager@gig-app.local')
    console.log('   🔑 Mot de passe: Manager@2024!GIG')
    console.log('   🆔 Matricule: MANAGER001')
    console.log('   🎯 Droits: Manager (ID: 2)')
    
    console.log('\n💼 POSTE PAR DÉFAUT:')
    console.log('   🏷️ Nom: Administrateur Système')
    console.log('   🆔 ID: 1')
    console.log('   📝 Description: Poste d\'administrateur système avec tous les privilèges')

  } catch (error) {
    console.error('❌ Erreur lors du seeding:', error)
    throw error
  }
}

main()
  .then(async () => {
    await prisma.$disconnect()
    console.log('\n🎉 Seeding terminé avec succès!')
  })
  .catch(async (e) => {
    console.error('❌ Erreur fatale:', e)
    await prisma.$disconnect()
    process.exit(1)
  })