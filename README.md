# Glad Rappels

Application Android du coordonnateur du groupe Glad : ne plus oublier la liste des chants, les communiqués et les messages à l'équipe.

- **Répertoire** : la liste des chants de la semaine suivante, à envoyer avant dimanche 23 h 59. Les rappels s'arrêtent dès qu'elle est envoyée et reprennent le lundi.
- **Communiqués** : texte, date et heure ; rappel avant, à l'heure, puis 30 minutes après s'il n'est pas lancé.
- **Messages** : un message d'encouragement proposé chaque jour, modifiable.
- **Rappels** : jours, heures et alarme au choix, chaque semaine ou une seule fois.

Android 8 ou plus. Aucune donnée ne sort du téléphone, sauf ce que l'on choisit d'envoyer.

## Organisation

| Dossier | Contenu |
|---|---|
| `web/` | Interface : `app.js`, `style.css`, `textes.js` (messages et rappels préréglés) |
| `src/` | Android : `Planner.java` (calcul des rappels), `Scheduler.java` (alarmes), `Notifs.java` |
| `tests/` | `PlannerTest.java` (calendrier), `interface.py` (parcours complet dans Chrome) |
| `outils/` | Fabrication des sons et de l'icône |

## Compiler

`./build.sh` produit `build/Glad-Rappels.apk`. GitHub Actions fait de même à chaque envoi sur `main`.

La clé de signature n'est pas dans ce dépôt public. Pour que les APK de GitHub puissent mettre à jour l'application installée, ajouter les secrets `CLE_BASE64` (fichier `.p12` en base64) et `CLE_MDP`.

Polices : Bricolage Grotesque et Figtree (licence SIL OFL, voir `web/fonts/`).
