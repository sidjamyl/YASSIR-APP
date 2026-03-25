-- CreateTable
CREATE TABLE `Siege` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(191) NOT NULL,
    `nom` VARCHAR(191) NOT NULL,
    `actif` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `Siege_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Utilisateur` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nom` VARCHAR(191) NOT NULL,
    `matricule` VARCHAR(191) NOT NULL,
    `prenom` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `mot_de_passe` VARCHAR(191) NOT NULL,
    `photo_url` VARCHAR(191) NULL,
    `date_recrutement` DATETIME(3) NOT NULL,
    `droits_id` INTEGER NULL DEFAULT 1,
    `actif` BOOLEAN NOT NULL DEFAULT true,
    `manager_id` INTEGER NULL,
    `siege_id` INTEGER NOT NULL DEFAULT 1,

    UNIQUE INDEX `Utilisateur_matricule_key`(`matricule`),
    UNIQUE INDEX `Utilisateur_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DroitAcces` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `peut_voir_tous_les_passeports` BOOLEAN NOT NULL DEFAULT false,
    `peut_ajouter_formation` BOOLEAN NOT NULL DEFAULT false,
    `peut_valider_formations` BOOLEAN NOT NULL DEFAULT false,
    `peut_modifier_mobilite` BOOLEAN NOT NULL DEFAULT false,
    `peut_assigner_formation` BOOLEAN NOT NULL DEFAULT false,
    `peut_voir_stats_globale` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Mobilite` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `utilisateur_id` INTEGER NOT NULL,
    `poste_id` INTEGER NOT NULL,
    `date_debut` DATETIME(3) NOT NULL,
    `date_fin` DATETIME(3) NULL,
    `cachet_id` INTEGER NULL,
    `raison` ENUM('mutation', 'promotion', 'retrogradation', 'reconversion', 'premier_poste') NOT NULL DEFAULT 'premier_poste',

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Formation` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nom` VARCHAR(191) NOT NULL,
    `obligatoire` BOOLEAN NOT NULL,
    `description` VARCHAR(191) NOT NULL,
    `generique` BOOLEAN NOT NULL DEFAULT true,
    `type` ENUM('interne', 'externe') NOT NULL DEFAULT 'interne',
    `delai_validation` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Poste` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nom` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FormationPoste` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `formation_id` INTEGER NOT NULL,
    `poste_id` INTEGER NOT NULL,

    INDEX `FormationPoste_formation_id_idx`(`formation_id`),
    INDEX `FormationPoste_poste_id_idx`(`poste_id`),
    UNIQUE INDEX `FormationPoste_formation_id_poste_id_key`(`formation_id`, `poste_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FormationAssignee` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `utilisateur_id` INTEGER NOT NULL,
    `formation_id` INTEGER NOT NULL,
    `mobilite_id` INTEGER NOT NULL,
    `date_assignation` DATETIME(3) NOT NULL,
    `statut` ENUM('non_faite', 'en_cours', 'completee') NOT NULL,
    `date_debut` DATETIME(3) NULL,
    `date_fin` DATETIME(3) NULL,
    `competence_acquise` ENUM('en_attente', 'validee', 'rejetee') NOT NULL DEFAULT 'en_attente',
    `valide_par_manager` ENUM('en_attente', 'validee', 'rejetee') NOT NULL DEFAULT 'en_attente',
    `session_id` INTEGER NULL,

    INDEX `FormationAssignee_utilisateur_id_idx`(`utilisateur_id`),
    INDEX `FormationAssignee_formation_id_idx`(`formation_id`),
    INDEX `FormationAssignee_mobilite_id_idx`(`mobilite_id`),
    INDEX `FormationAssignee_session_id_idx`(`session_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CachetValidation` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `mobilite_id` INTEGER NOT NULL,
    `valide_par` INTEGER NOT NULL,
    `date_validation` DATETIME(3) NOT NULL,
    `commentaire` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Session` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `formation_id` INTEGER NOT NULL,
    `nom` VARCHAR(191) NOT NULL,
    `date_debut` DATETIME(3) NOT NULL,
    `date_fin` DATETIME(3) NOT NULL,
    `date_ouverture_inscription` DATETIME(3) NOT NULL,
    `date_fermeture_inscription` DATETIME(3) NOT NULL,
    `quota` INTEGER NOT NULL,
    `lieu` VARCHAR(191) NULL,
    `description` VARCHAR(191) NULL,
    `statut` ENUM('planifiee', 'en_cours', 'terminee', 'annulee') NOT NULL DEFAULT 'planifiee',
    `durée` INTEGER NULL,
    `delai_validation` INTEGER NULL,
    `budget` INTEGER NULL,
    `siege_id` INTEGER NOT NULL DEFAULT 1,
    `partenaire_id` INTEGER NULL,

    INDEX `Session_formation_id_idx`(`formation_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SessionInscription` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `session_id` INTEGER NOT NULL,
    `utilisateur_id` INTEGER NOT NULL,
    `statut` VARCHAR(191) NOT NULL DEFAULT 'non_faite',
    `date_inscription` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `date_debut` DATETIME(3) NULL,
    `date_fin` DATETIME(3) NULL,
    `commentaire` VARCHAR(191) NULL,
    `validee` BOOLEAN NOT NULL DEFAULT false,
    `convertie_en_formation` BOOLEAN NOT NULL DEFAULT false,
    `rejetee` BOOLEAN NOT NULL DEFAULT false,

    INDEX `SessionInscription_session_id_idx`(`session_id`),
    INDEX `SessionInscription_utilisateur_id_idx`(`utilisateur_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VerificationToken` (
    `identifier` VARCHAR(191) NOT NULL,
    `token` VARCHAR(191) NOT NULL,
    `expires` DATETIME(3) NOT NULL,

    UNIQUE INDEX `VerificationToken_token_key`(`token`),
    UNIQUE INDEX `VerificationToken_identifier_token_key`(`identifier`, `token`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Partenaire` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nom` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Budget` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `annee` INTEGER NOT NULL,
    `montant` INTEGER NOT NULL,

    UNIQUE INDEX `Budget_annee_key`(`annee`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_PartenaireFormations` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_PartenaireFormations_AB_unique`(`A`, `B`),
    INDEX `_PartenaireFormations_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Utilisateur` ADD CONSTRAINT `Utilisateur_droits_id_fkey` FOREIGN KEY (`droits_id`) REFERENCES `DroitAcces`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Utilisateur` ADD CONSTRAINT `Utilisateur_manager_id_fkey` FOREIGN KEY (`manager_id`) REFERENCES `Utilisateur`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Utilisateur` ADD CONSTRAINT `Utilisateur_siege_id_fkey` FOREIGN KEY (`siege_id`) REFERENCES `Siege`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Mobilite` ADD CONSTRAINT `Mobilite_utilisateur_id_fkey` FOREIGN KEY (`utilisateur_id`) REFERENCES `Utilisateur`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Mobilite` ADD CONSTRAINT `Mobilite_poste_id_fkey` FOREIGN KEY (`poste_id`) REFERENCES `Poste`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Mobilite` ADD CONSTRAINT `Mobilite_cachet_id_fkey` FOREIGN KEY (`cachet_id`) REFERENCES `CachetValidation`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FormationPoste` ADD CONSTRAINT `FormationPoste_formation_id_fkey` FOREIGN KEY (`formation_id`) REFERENCES `Formation`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FormationPoste` ADD CONSTRAINT `FormationPoste_poste_id_fkey` FOREIGN KEY (`poste_id`) REFERENCES `Poste`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FormationAssignee` ADD CONSTRAINT `FormationAssignee_utilisateur_id_fkey` FOREIGN KEY (`utilisateur_id`) REFERENCES `Utilisateur`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FormationAssignee` ADD CONSTRAINT `FormationAssignee_formation_id_fkey` FOREIGN KEY (`formation_id`) REFERENCES `Formation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FormationAssignee` ADD CONSTRAINT `FormationAssignee_mobilite_id_fkey` FOREIGN KEY (`mobilite_id`) REFERENCES `Mobilite`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FormationAssignee` ADD CONSTRAINT `FormationAssignee_session_id_fkey` FOREIGN KEY (`session_id`) REFERENCES `Session`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CachetValidation` ADD CONSTRAINT `CachetValidation_valide_par_fkey` FOREIGN KEY (`valide_par`) REFERENCES `Utilisateur`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Session` ADD CONSTRAINT `Session_formation_id_fkey` FOREIGN KEY (`formation_id`) REFERENCES `Formation`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Session` ADD CONSTRAINT `Session_siege_id_fkey` FOREIGN KEY (`siege_id`) REFERENCES `Siege`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Session` ADD CONSTRAINT `Session_partenaire_id_fkey` FOREIGN KEY (`partenaire_id`) REFERENCES `Partenaire`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SessionInscription` ADD CONSTRAINT `SessionInscription_session_id_fkey` FOREIGN KEY (`session_id`) REFERENCES `Session`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SessionInscription` ADD CONSTRAINT `SessionInscription_utilisateur_id_fkey` FOREIGN KEY (`utilisateur_id`) REFERENCES `Utilisateur`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_PartenaireFormations` ADD CONSTRAINT `_PartenaireFormations_A_fkey` FOREIGN KEY (`A`) REFERENCES `Formation`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_PartenaireFormations` ADD CONSTRAINT `_PartenaireFormations_B_fkey` FOREIGN KEY (`B`) REFERENCES `Partenaire`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
