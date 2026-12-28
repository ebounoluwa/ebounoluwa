
<div align="center">

# Aristide GBOHAÏDA

### Développeur Backend Node.js

**Conception d'API REST · Architecture Backend · Gestion des données**

Je conçois et développe des applications backend en mettant l'accent sur la qualité du code, la structuration des projets, la logique métier et la sécurité.

<p>
  <a href="https://www.linkedin.com/in/aristide-gbohaida">
    <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white" alt="LinkedIn" />
  </a>
  <a href="https://github.com/ebounoluwa">
    <img src="https://img.shields.io/badge/GitHub-24292F?style=flat-square&logo=github&logoColor=white" alt="GitHub" />
  </a>
  <a href="mailto:aristidegbohaida@gmail.com">
    <img src="https://img.shields.io/badge/Email-EA4335?style=flat-square&logo=gmail&logoColor=white" alt="Email" />
  </a>
</p>

</div>

---

## À propos

Je suis développeur backend orienté JavaScript, avec une spécialisation dans l'écosystème Node.js.

Je travaille principalement sur la conception et le développement d'API REST, la structuration des applications serveur et la gestion des données.

Au-delà de l'implémentation des fonctionnalités, je m'intéresse particulièrement à la manière dont un backend est conçu : responsabilités des composants, organisation de la logique métier, gestion des accès aux données et intégration des services externes.

Mon objectif est de construire des applications **compréhensibles, maintenables et adaptées aux besoins auxquels elles répondent.**

## Activité publique récente

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/ebounoluwa/ebounoluwa/main/assets/activity-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/ebounoluwa/ebounoluwa/main/assets/activity-light.svg">
  <img src="https://raw.githubusercontent.com/ebounoluwa/ebounoluwa/main/assets/activity-light.svg" alt="Carte d'activité publique récente" width="880">
</picture>

## Domaines de travail

| Backend & conception | Données & persistance | Sécurité & fiabilité |
|:---|:---|:---|
| API REST | PostgreSQL | Authentification |
| Node.js & Express | MongoDB | Autorisation |
| Architecture modulaire | Prisma | Validation des entrées |
| Organisation de la logique métier | Mongoose | Gestion des erreurs |
| Séparation des responsabilités | Modélisation des données | Transactions |

## Stack technique

**Langages et environnement backend**

<p>
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=222222" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-333333?style=flat-square&logo=express&logoColor=white" alt="Express" />
</p>

**Bases de données et ORM / ODM**

<p>
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/Mongoose-880000?style=flat-square&logo=mongoose&logoColor=white" alt="Mongoose" />
</p>

**Outils et environnement de développement**

<p>
  <img src="https://img.shields.io/badge/Git-F05032?style=flat-square&logo=git&logoColor=white" alt="Git" />
  <img src="https://img.shields.io/badge/GitHub-24292F?style=flat-square&logo=github&logoColor=white" alt="GitHub" />
  <img src="https://img.shields.io/badge/Linux-FCC624?style=flat-square&logo=linux&logoColor=black" alt="Linux" />
  <img src="https://img.shields.io/badge/Postman-FF6C37?style=flat-square&logo=postman&logoColor=white" alt="Postman" />
</p>

**En cours d'apprentissage**

<p>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

---

## Mon approche du développement backend

Je privilégie une architecture en couches associée à une organisation modulaire des responsabilités.

L'objectif est de séparer le traitement des requêtes HTTP, l'orchestration des cas d'utilisation, les règles métier et l'accès aux données.

Les controllers délèguent le traitement aux services. Les services orchestrent ensuite les opérations nécessaires en s'appuyant sur différents composants : repositories, rules, builders, helpers, utils et integrations.

Chaque composant intervient selon les besoins du cas d'utilisation, sans imposer une complexité inutile.

```text
src/
├── routes/
├── controllers/
├── services/
├── repositories/
├── rules/
├── builders/
├── helpers/
├── utils/
├── integrations/
├── validators/
├── middlewares/
└── config/
```

### Responsabilités

- **Routes** : définition des endpoints.
- **Middlewares** : traitements transversaux et contrôles des requêtes.
- **Controllers** : gestion des requêtes et réponses HTTP.
- **Services** : orchestration des cas d'utilisation et coordination des composants.
- **Repositories** : encapsulation des opérations d'accès aux données.
- **Rules** : centralisation des règles métier.
- **Builders** : construction des structures et objets nécessaires.
- **Helpers & Utils** : fonctions de support et opérations réutilisables.
- **Integrations** : communication avec les fournisseurs et services externes.
- **Validators** : validation des données entrantes.

Cette organisation favorise la séparation des responsabilités, la réutilisabilité et la maintenabilité du code.

---

## Expérience de développement

### eBulletin — Plateforme de gestion des ressources humaines

Contribution au développement backend d'une plateforme RH destinée aux entreprises, avec des fonctionnalités accessibles depuis des applications web et mobile.

**Domaines d'intervention :**

- Authentification et gestion des droits d'accès.
- Gestion des entreprises et des employés.
- Gestion des congés et des absences.
- Mise en place des règles métier.
- Organisation des services et repositories.
- Validation des données et gestion des erreurs.
- Gestion des documents et intégrations externes.
- Développement d'API pour les interfaces web et mobile.

**Environnement technique :**

`JavaScript` · `Node.js` · `Express` · `PostgreSQL` · `Prisma`

<sub>Projet développé dans un contexte professionnel et hébergé dans l'organisation GitHub de l'entreprise.</sub>

---

## Projets réalisés

### Plateforme de suivi médical

Projet de soutenance de fin de formation réalisé en binôme, consacré au suivi de patients atteints d'insuffisance rénale.

**Ma contribution : Backend**

- Conception et développement des API.
- Implémentation de la logique métier.
- Gestion et persistance des données.
- Intégration du backend avec la base de données.

**Technologies :**

`JavaScript` · `Node.js` · `Express` · `MongoDB` · `Mongoose`

### Application de gestion financière e-commerce

Projet d'équipe réalisé pour une entreprise du secteur e-commerce.

**Ma contribution : Backend**

- Développement des fonctionnalités serveur.
- Conception et implémentation des API.
- Gestion des données et des opérations de persistance.
- Implémentation de la logique métier.
- Intégration du backend avec les fonctionnalités de l'application.

**Technologies :**

`JavaScript` · `Node.js` · `Express` · `MongoDB` · `Mongoose`

---

## Dépôts publics

Quelques dépôts disponibles sur mon profil GitHub :

| Dépôt | Description |
|:---|:---|
| [Appli-client-backend](https://github.com/ebounoluwa/Appli-client-backend) | Backend de gestion des clients. |
| [ecommerce_prisma](https://github.com/ebounoluwa/ecommerce_prisma) | Projet backend autour de Prisma et PostgreSQL. |
| [test_typeScript](https://github.com/ebounoluwa/test_typeScript) | Travaux et expérimentations autour de TypeScript. |

---

## Apprentissage continu

### TypeScript

J'approfondis actuellement TypeScript afin de renforcer la sécurité du typage et la fiabilité de mes applications backend.

Mes axes de progression :

- Types et interfaces.
- Typage des requêtes et réponses Express.
- Structuration d'applications Node.js avec TypeScript.
- Utilisation de TypeScript avec les bases de données.

Je continue également à approfondir les bonnes pratiques de conception, la sécurité des API et l'organisation des applications backend.

---

## Contact

Je suis ouvert aux échanges autour de Node.js, du développement backend, de l'architecture logicielle et des bonnes pratiques d'ingénierie.

<p align="center">
  <a href="https://www.linkedin.com/in/aristide-gbohaida">
    <img src="https://img.shields.io/badge/LinkedIn-Me_contacter-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" />
  </a>
  <a href="mailto:aristidegbohaida@gmail.com">
    <img src="https://img.shields.io/badge/Email-M'écrire-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Email" />
  </a>
</p>

<p align="center">
  <i>Concevoir avec méthode. Développer avec rigueur. Construire des solutions utiles.</i>
</p>
