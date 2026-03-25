# Gestion des Notes - Application Next.js avec Prisma

Système de gestion des notes académiques avec CRUD complet pour Étudiants, Matières et Notes, avec système d'audit et rôles d'accès (Simple User / Admin).

---

## 📋 Table des matières

- [Prérequis](#-prérequis)
- [Installation](#-installation)
- [Configuration Prisma](#-configuration-prisma)
- [Configuration des Triggers SQL](#-configuration-des-triggers-sql)
- [Build et Lancement](#-build-et-lancement)
- [Structure du Projet](#-structure-du-projet)
- [API Routes](#-api-routes)
- [Fonctionnalités](#-fonctionnalités)

---

## 🔧 Prérequis

Avant de commencer, assurez-vous d'avoir installé :

- **Node.js** (v18+) - [Télécharger](https://nodejs.org/)
- **npm** (v9+) - Installé avec Node.js
- **PostgreSQL** (v12+) - [Télécharger](https://www.postgresql.org/download/)
- **Git** (optionnel)

### Vérifier les versions installées

```bash
node --version    # Doit afficher v18.x ou supérieur
npm --version     # Doit afficher 9.x ou supérieur
psql --version    # PostgreSQL Client version (optionnel, pour CLI)
```

---

## 📦 Installation

### 1. Cloner ou télécharger le projet

```bash
# Si vous avez le dépôt Git
git clone <url-du-repo>
cd bda

# Ou extraire le dossier du projet
cd bda
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Créer la base de données PostgreSQL

Avant de configurer Prisma, créez la base de données et l'utilisateur PostgreSQL :

```bash
# Accéder à PostgreSQL (sur Linux/Mac)
sudo -u postgres psql

# Ou sur Windows, utiliser pgAdmin ou l'invite de commande PostgreSQL
```

Ensuite, exécuter les commandes SQL :

```sql
-- Créer l'utilisateur
CREATE USER bda WITH PASSWORD '123456';

-- Créer la base de données
CREATE DATABASE bda_db OWNER bda;

-- Donner les permissions
GRANT ALL PRIVILEGES ON DATABASE bda_db TO bda;

-- Quitter
\q
```

**Important** : Modifiez le mot de passe `123456` pour plus de sécurité en production.

---

## 🗂️ Configuration Prisma

### 1. Créer le fichier `.env`

À la racine du projet, créer un fichier `.env` avec la configuration suivante :

```env
# .env - Configuration base de données Prisma

# Connexion PostgreSQL
# Format: postgresql://username:password@host:port/database?schema=public
DATABASE_URL="postgresql://bda:123456@localhost:5432/bda_db?schema=public"

# Autres variables (optionnelles)
# NODE_ENV=development
```

**Explication des paramètres** :
- `postgresql://` : Dialecte PostgreSQL
- `bda` : Nom d'utilisateur PostgreSQL
- `123456` : Mot de passe PostgreSQL
- `localhost` : Hôte (local) ou adresse du serveur
- `5432` : Port PostgreSQL (par défaut)
- `bda_db` : Nom de la base de données
- `schema=public` : Schéma Prisma (public par défaut)

### 2. Initialiser Prisma et les migrations

```bash
# Générer le client Prisma
npm run prisma:generate

# Créer la première migration (crée les tables)
npm run prisma:migrate

# Ou utiliser les commandes Prisma directement
npx prisma generate
npx prisma migrate dev --name init
```

### 3. Vérifier la connexion à la base de données

```bash
# Ouvrir Prisma Studio (interface web pour voir les données)
npm run prisma:studio
# Ou directement :
npx prisma studio
```

Cela ouvre une interface visuelle sur [http://localhost:5555](http://localhost:5555).

---

## 🏗️ Structure du Projet

```
bda/
├── app/
│   ├── api/              # Routes API Next.js
│   │   ├── audit/        # Audit des notes
│   │   ├── etudiants/    # CRUD Étudiants
│   │   ├── matieres/     # CRUD Matières
│   │   └── notes/        # CRUD Notes
│   ├── admin/            # Page Admin (audit)
│   ├── user/             # Dashboard User
│   ├── page.tsx          # Page d'accueil
│   ├── layout.tsx        # Layout global
│   └── globals.css       # Styles globaux
├── lib/
│   └── prisma.ts         # Client Prisma centralisé
├── prisma/
│   ├── schema.prisma     # Schéma Prisma
│   └── migrations/       # Historique des migrations
├── public/               # Fichiers statiques
├── .env                  # Variables d'environnement
├── package.json
└── README.md
```

---

## � Configuration des Triggers SQL

Après avoir configuré Prisma et créé les tables, vous devez exécuter les triggers SQL suivants pour activer le calcul automatique des moyennes et l'audit des notes.

### Exécution des Triggers

Connectez-vous à votre base de données PostgreSQL et exécutez les commandes SQL suivantes :

```sql
-- Fonction pour calculer automatiquement la moyenne des étudiants
CREATE OR REPLACE FUNCTION calcul_moyenne()
RETURNS TRIGGER AS $$
DECLARE
  etu_id INT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    etu_id := OLD."etudiantId";
  ELSE
    etu_id := NEW."etudiantId";
  END IF;

  UPDATE "Etudiant"
  SET moyenne = COALESCE((
    SELECT SUM(n.note * m.coef) / NULLIF(SUM(m.coef), 0)
    FROM "Note" n
    JOIN "Matiere" m ON n."matiereId" = m.id
    WHERE n."etudiantId" = etu_id
  ), 0)
  WHERE id = etu_id;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Supprimer le trigger s'il existe déjà
DROP TRIGGER IF EXISTS trigger_moyenne ON "Note";

-- Créer le trigger pour le calcul automatique des moyennes
CREATE TRIGGER trigger_moyenne
AFTER INSERT OR UPDATE OR DELETE ON "Note"
FOR EACH ROW
EXECUTE FUNCTION calcul_moyenne();

-- Fonction d'audit pour tracer les modifications des notes
CREATE OR REPLACE FUNCTION audit_note()
RETURNS TRIGGER AS $$
DECLARE
  etu_nom TEXT;
  mat_design TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT nom INTO etu_nom FROM "Etudiant" WHERE id = NEW."etudiantId";
    SELECT design INTO mat_design FROM "Matiere" WHERE id = NEW."matiereId";

    INSERT INTO "AuditNote"(
      operation, date, "etudiantId", nom, matiere, "noteNouveau", utilisateur
    )
    VALUES (
      'INSERT', NOW(), NEW."etudiantId", etu_nom, mat_design, NEW.note, current_user
    );

    RETURN NEW;

  ELSIF TG_OP = 'UPDATE' THEN
    SELECT nom INTO etu_nom FROM "Etudiant" WHERE id = NEW."etudiantId";
    SELECT design INTO mat_design FROM "Matiere" WHERE id = NEW."matiereId";

    INSERT INTO "AuditNote"(
      operation, date, "etudiantId", nom, matiere, "noteAncien", "noteNouveau", utilisateur
    )
    VALUES (
      'UPDATE', NOW(), NEW."etudiantId", etu_nom, mat_design, OLD.note, NEW.note, current_user
    );

    RETURN NEW;

  ELSIF TG_OP = 'DELETE' THEN
    SELECT nom INTO etu_nom FROM "Etudiant" WHERE id = OLD."etudiantId";
    SELECT design INTO mat_design FROM "Matiere" WHERE id = OLD."matiereId";

    INSERT INTO "AuditNote"(
      operation, date, "etudiantId", nom, matiere, "noteAncien", utilisateur
    )
    VALUES (
      'DELETE', NOW(), OLD."etudiantId", etu_nom, mat_design, OLD.note, current_user
    );

    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Supprimer le trigger d'audit s'il existe déjà
DROP TRIGGER IF EXISTS trigger_audit ON "Note";

-- Créer le trigger d'audit
CREATE TRIGGER trigger_audit
AFTER INSERT OR UPDATE OR DELETE ON "Note"
FOR EACH ROW
EXECUTE FUNCTION audit_note();
```

### Comment exécuter les triggers

1. **Via psql (ligne de commande)** :
   ```bash
   # Se connecter à la base de données
   psql -U bda -d bda_db

   # Copier-coller les commandes SQL ci-dessus
   # Ou exécuter le fichier TRIGERS.sql fourni :
   \i TRIGERS.sql

   # Quitter
   \q
   ```

2. **Via pgAdmin** :
   - Ouvrez pgAdmin
   - Connectez-vous à votre serveur PostgreSQL
   - Sélectionnez la base `bda_db`
   - Ouvrez l'éditeur de requête (Query Tool)
   - Copiez-collez les commandes SQL ci-dessus
   - Exécutez (F5 ou bouton Execute)

3. **Via Prisma Studio** (non recommandé pour les triggers) :
   - Les triggers doivent être exécutés directement sur la base de données

**Important** : Ces triggers sont essentiels pour :
- Le calcul automatique des moyennes des étudiants lors des modifications de notes
- L'audit complet des opérations sur les notes (INSERT, UPDATE, DELETE)

---

## �🚀 Build et Lancement

### Mode Développement

```bash
# Démarrer le serveur de développement (avec hot-reload)
npm run dev

# Puis ouvrir http://localhost:3000 dans le navigateur
```

Le serveur écoute sur [http://localhost:3000](http://localhost:3000) par défaut.

### Mode Production

```bash
# Compiler l'application
npm run build

# Lancer la version compilée
npm run start
```

---

## 📝 Scripts disponibles

```bash
# Développement
npm run dev              # Démarrer le dev server

# Build et production
npm run build            # Compiler l'app
npm run start            # Lancer l'app compilée

# Prisma
npm run prisma:generate  # Générer le client Prisma
npm run prisma:studio    # Ouvrir Prisma Studio
npm run prisma:migrate   # Créer une migration

# Linting (optionnel)
npm run lint             # Vérifier la qualité du code
```

---

## 🗄️ Schéma Prisma

Le schéma Prisma (`prisma/schema.prisma`) définit la structure de la base de données :

```prisma
// Étudiant
model Etudiant {
  id        Int     @id @default(autoincrement())
  nom       String
  moyenne   Float   @default(0)
  notes     Note[]
}

// Matière
model Matiere {
  id        Int     @id @default(autoincrement())
  design    String
  coef      Float
  notes     Note[]
}

// Note (note d'un étudiant dans une matière)
model Note {
  id          Int       @id @default(autoincrement())
  etudiantId  Int
  matiereId   Int
  note        Float
  etudiant    Etudiant  @relation(fields: [etudiantId], references: [id])
  matiere     Matiere   @relation(fields: [matiereId], references: [id])
  @@unique([etudiantId, matiereId])
}

// Audit des modifications
model AuditNote {
  id         Int      @id @default(autoincrement())
  operation  String   // INSERT, UPDATE, DELETE
  date       DateTime @default(now())
  etudiantId Int
  nom        String
  matiere    String
  noteAncien Float?
  noteNouveau Float?
  utilisateur String
}
```

---

## 🔗 API Routes

### Étudiants

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/etudiants` | Lister tous les étudiants |
| POST | `/api/etudiants` | Créer un étudiant |
| PUT | `/api/etudiants?id=1` | Modifier un étudiant |
| DELETE | `/api/etudiants?id=1` | Supprimer un étudiant |

### Matières

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/matieres` | Lister toutes les matières |
| POST | `/api/matieres` | Créer une matière |
| PUT | `/api/matieres?id=1` | Modifier une matière |
| DELETE | `/api/matieres?id=1` | Supprimer une matière |

### Notes

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/notes` | Lister toutes les notes |
| GET | `/api/notes?etudiantId=1` | Notes d'un étudiant |
| POST | `/api/notes` | Créer une note |
| PUT | `/api/notes?id=1` | Modifier une note |
| DELETE | `/api/notes?id=1` | Supprimer une note |

### Audit

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/audit` | Lister l'historique d'audit |

---

## 🎯 Fonctionnalités

### Simple User (Élève)
- ✅ Voir la liste des étudiants
- ✅ Ajouter/modifier/supprimer des étudiants
- ✅ Gérer les matières (ajouter/modifier/supprimer)
- ✅ Enregistrer les notes des étudiants
- ✅ Voir la moyenne de chaque étudiant

### Admin
- ✅ Accès à la page d'audit (sécurisée par mot de passe)
- ✅ Voir l'historique complet des opérations (INSERT, UPDATE, DELETE)
- ✅ Statistiques : nombre d'ajouts, modifications, suppressions
- ✅ Détails : qui a fait quoi et quand

### Sécurité
- ✅ Authentification par rôle (guest/simple/admin)
- ✅ LocalStorage pour persister le rôle
- ✅ Audit automatique des modifications

### ⚠️ Mot de passe Admin (STATIQUE)

**⚠️ IMPORTANT : Le mot de passe admin est actuellement statique dans le code source :**

```typescript
// app/admin/page.tsx
const ADMIN_PASSWORD = "admin123";
```

**Risques de sécurité** :
- ❌ Le mot de passe est visible dans le code
- ❌ Pas de hashage ni chiffrement
- ❌ Impossible de le changer sans redéployer
- ❌ À NE PAS utiliser en production

**Pour le développement** : 
- Utilisez `admin123` comme mot de passe par défaut
- Vous pouvez le changer dans `app/admin/page.tsx` ligne constante `ADMIN_PASSWORD`

**Pour la production** : 
- Migrer vers une authentification robuste (OAuth2, JWT, session DB)
- Stocker les mots de passe hashés en base de données avec bcrypt
- Implémenter une gestion des utilisateurs avec permissions granulaires
- Ajouter 2FA (authentification à deux facteurs)
- Utiliser des variables d'environnement pour les secrets

---

## 🎨 UI/UX

L'application utilise **Tailwind CSS** avec une charte visuelle moderne :

- **Responsive** : Fonctionne sur mobile, tablette et desktop
- **Contraste** : Texte bien lisible avec couleurs cohérentes
- **Transitions** : Animations fluides sur hover/focus
- **Accessibilité** : Labels, focus states, feedback visuel

### Pages
- `/` : Accueil (sélection du rôle)
- `/user` : Dashboard (CRUD complet)
- `/admin` : Audit (historique et statistiques)

---

## 🐛 Dépannage

### Erreur : "Can't reach database server"
Vérifiez que :
1. PostgreSQL est en cours d'exécution
2. Le `DATABASE_URL` dans `.env` est correct
3. L'utilisateur `bda` existe et a les permissions

### Erreur : "database does not exist"
Assurez-vous d'avoir exécuté les commandes SQL de création de la base de données.

### Erreur : "Prisma Client not generated"
Exécutez : `npm run prisma:generate`

### Le serveur ne démarre pas
```bash
# Nettoyer et réinstaller
rm -rf node_modules .next
npm install
npm run build
npm run start
```

---

## 📚 Ressources d'apprentissage

- [Documentation Next.js](https://nextjs.org/docs)
- [Documentation Prisma](https://www.prisma.io/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs)

---

## 📄 Licence

Projet éducatif - Tous droits réservés.

