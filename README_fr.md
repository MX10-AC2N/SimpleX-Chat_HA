# 💬 SimpleX Chat pour Home Assistant

[![hacs][hacs-badge]][hacs-url]
[![release][release-badge]][release-url]
![downloads][downloads-badge]

[![Ouvrez votre instance Home Assistant et ouvrez un dépôt dans le Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=MX10-AC2N&repository=SimpleX-Chat_HA)

> 🇬🇧 **English version** : [README.md](README.md)

SimpleX Chat est une messagerie **sans identifiants utilisateur**, chiffrée de
bout en bout et avec un minimum de métadonnées. Cette intégration l'amène dans
Home Assistant comme un citoyen à part entière : un canal de notification
sécurisé pour la maison, une interface de messagerie pour une tablette
murale, un outil d'automatisation sans YAML (alertes, commandes par chat,
résumés), et une cible pour les assistants vocaux et les agents IA.

---

<p align="center">
  <img src="docs/img/chats.png" width="190" alt="Liste des conversations">
  <img src="docs/img/thread.png" width="190" alt="Une conversation">
  <img src="docs/img/notifications.png" width="190" alt="Notifications, commandes et résumés">
  <img src="docs/img/command-wizard.png" width="190" alt="Assistant de commande">
</p>

*Les captures utilisent des données fictives.*

---

## Ce que vous obtenez

**Messagerie**
- 🔎 Auto-découverte — les contacts et les groupes apparaissent d'eux-mêmes, plus de lien d'invitation à coller pour chacun
- 🔔 Une entité `notify.*` par contact ou groupe, `@mentions` dans les groupes
- 💬 Messages entrants sous forme d'événements et de capteurs
- 👥 Gestion de groupes : créer, inviter, rôles, renommer, retirer, quitter — et `@mentions`
- 😀 Réactions et 🎤 messages vocaux, envoyés et reçus
- ⚡ Suivi de connexion en direct — un contact accepté pendant que HA tourne apparaît immédiatement

**Automatiser depuis le tableau de bord — sans YAML**
- 🚨 **Règles de notification** : transmettez la cloche, les appels `notify.*` ou l'état d'une entité vers les discussions de votre choix
- 🥶 **Alertes de seuil** : « si la température extérieure passe sous -6 °C, envoyer *grand froid* » (une seule fois, quand la valeur franchit la limite)
- 🎛 **Commandes depuis le chat** : envoyez `/chauffage_off` et Home Assistant exécute le service ; l'assistant propose les réglages de l'entité elle-même (modes du chauffage, température, luminosité, position d'un volet…)
- 🌙 **Heures calmes** : les notifications de la nuit sont retenues et résumées en un message le matin ; une règle *urgente* passe toujours ; les répétitions identiques sont regroupées
- 📋 **Résumés planifiés** : chaque matin à 8:00, l'état des entités de votre choix
- 🔍 **Activité récente** : ce qui a été reçu, et pourquoi quelque chose a été envoyé ou non

**Tableau de bord Messenger**
- 📌 Épingler, mettre en sourdine et archiver des conversations, réponses rapides par conversation
- 👤 Fiche contact : renommer, ajouter à un groupe / retirer d'un groupe, supprimer
- 🩺 Panneau de santé, installé et mis à jour automatiquement avec l'intégration

**Contenu**
- 🖼️ Images, audio et vidéo, envoyés comme du vrai contenu SimpleX et affichés en ligne
- 🔍 Recherche dans toutes les conversations, depuis la carte ou via un service
- 📊 Statistiques d'activité — messages par jour et par contact

**Home Assistant**
- 📇 Un device par contact : dernier message, compteur de non-lus, connectivité
- 🧩 21 services : envoi (avec @mentions), vocaux, réactions, fichiers, recherche, statistiques, invitations, gestion de groupes…
- 🤖 Deux outils Assist/LLM : `send_simplex_message` et `search_simplex_messages`
- 🌍 Français et anglais

---

## Démarrage

```bash
simplex-chat -p 5225
```

Puis ajoutez l'intégration :

**Paramètres → Appareils et services → Ajouter une integration → SimpleX Chat**,
et saisissez l'URL WebSocket (`ws://127.0.0.1:5225` par défaut).

Vos contacts sont découverts automatiquement — vous devriez voir une entité
`notify.simplex_chat_*` pour chacun d'eux quelques secondes plus tard.

Home Assistant tourne en Docker ? Le CLI tourne dans un conteneur séparé :
→ **[DOCKER.md](DOCKER.md)**.

---

## Prérequis

- **SimpleX Chat CLI** en mode WebSocket (`simplex-chat -p 5225`)
- Home Assistant **2025.8+**

Les trois cartes Lovelace SimpleX (avec éditeur visuel) et le tableau de bord sont fournis avec l'intégration — installation en un clic depuis *Configurer → Tableau de bord Messenger*.

---

## Tableau de bord

Un seul tableau de bord est fourni avec l'intégration : **SimpleX Messenger**,
une vraie messagerie plein écran (liste + conversation, réactions, messages
vocaux, groupes et mentions) pour PC, tablette et téléphone. Aucune carte
supplémentaire n'est nécessaire.

Installez-le depuis *Configurer → Tableau de bord Messenger* (ou
`simplex.install_dashboard`).

Détails : **[docs/dashboards.md](docs/dashboards.md)**.

---

## Recettes

Tout se règle depuis l'onglet **Notifications** du tableau de bord.

| Je veux… | Comment |
|---|---|
| Un message quand il gèle | *Alerte sur une valeur ou un état* → entité `sensor.temperature_exterieure`, déclencheur **passe sous**, seuil `-6`, message `🥶 Grand froid : {state} °C` |
| Savoir quand la porte d'entrée s'ouvre | *Alerte…* → entité `binary_sensor.porte_entree`, déclencheur **change**, état `on` |
| Arrêter le chauffage depuis mon téléphone | *Nouvelle commande* → choisir le chauffage, action **Changer le mode**, mode **Arrêt** → envoyer `/chauffage_off` |
| Toutes les notifications HA sur mon téléphone | *Envoyer toutes les notifs HA…* → choisir la discussion |
| Pas de bruit la nuit, mais jamais une alarme ratée | Règle → *Horaires* : heures calmes `22:00 → 07:00`, **Retenir** ; cocher **Urgent** sur la règle d'alarme |
| Un point météo chaque matin | *Nouveau résumé* → 08:00, les entités température, chauffage et porte |

Détails de chaque écran : **[docs/usage.md](docs/usage.md)**.

<p align="center">
  <img src="docs/img/rule-editor.png" width="230" alt="Éditeur de règle avec heures calmes">
  <img src="docs/img/summary-editor.png" width="230" alt="Résumé planifié">
  <img src="docs/img/contact.png" width="230" alt="Fiche contact">
</p>

---

## Documentation

| | |
|---|---|
| 📦 **[Installation](docs/installation.md)** | HACS, manuel, Docker, configuration du bridge |
| ⚙️ **[Configuration](docs/configuration.md)** | Auto-découverte, alias, contacts manuels |
| 💬 **[Utilisation](docs/usage.md)** | Services, événements, entités, recherche, images, statistiques, LLM |
| 🗂 **[Tableaux de bord & cartes](docs/dashboards.md)** | Le tableau de bord Messenger et ses options |
| 🩺 **[Dépannage](docs/troubleshooting.md)** | Par symptôme : cartes vides, aucun message, compteurs à zéro… |
| 🛠 **[Développement](docs/development.md)** | Architecture, modules, tests, feuille de route |

---

## Crédits

- [SimpleX Chat](https://simplex.chat/) — la messagerie elle-même
- [Mushroom](https://github.com/piitaya/lovelace-mushroom) et [Auto Entities](https://github.com/thomasloven/lovelace-auto-entities) — les cartes Lovelace sur lesquelles reposent les tableaux de bord
- [simplex-bridge](https://github.com/MX10-AC2N/simplex-bridge) — le démon WebSocket de référence

## Licence

MIT — SimpleX Chat est un projet de [SimpleX Chat Ltd](https://simplex.chat/).
Cette intégration est un projet communautaire indépendant, sans affiliation
officielle.

<!-- Badges -->

[hacs-url]: https://github.com/hacs/integration
[hacs-badge]: https://img.shields.io/badge/hacs-default-orange.svg?style=flat-square
[release-badge]: https://img.shields.io/github/v/release/MX10-AC2N/SimpleX-Chat_HA?style=flat-square
[downloads-badge]: https://img.shields.io/github/downloads/MX10-AC2N/SimpleX-Chat_HA/total?style=flat-square

<!-- References -->

[mushroom-url]: https://github.com/piitaya/lovelace-mushroom
[auto-entities-url]: https://github.com/thomasloven/lovelace-auto-entities
