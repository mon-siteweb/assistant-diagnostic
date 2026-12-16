# Assistant de diagnostic conseiller – TERSEA × Auchan

Page web statique (HTML / CSS / JavaScript, sans serveur ni base de données) qui guide le conseiller pas à pas :
menu principal (grand motif) → sous-motif → demande du client → diagnostic → solution → historisation Diamant validée.

## Contenu

| Fichier | Rôle |
|---|---|
| `index.html` | La page |
| `assets/style.css` | La mise en forme |
| `assets/app.js` | Le fonctionnement (script, historisation, validation) |
| `assets/data.js` | **Les données métier** : grands motifs du menu (GROUPS), libellés des sous-motifs (SOUS_MOTIFS), typologies, arbres de questions, motifs / sous-motifs Diamant |
| `.nojekyll` | Indique à GitHub Pages de publier les fichiers tels quels |

Pour faire évoluer un script, une réponse ou un motif, il suffit de modifier `assets/data.js`.

Chaque demande est rangée automatiquement sous un grand motif d'après l'adresse de sa page dans la base de connaissances
(champ `kb` de GROUPS). Pour ajouter une demande au grand motif « Diamant », ajoutez une ligne dans TYP avec un lien
vers une page de la rubrique Diamant de la base, et un `m` correspondant à un script existant dans TREES.

## Mise en ligne sur GitHub Pages

1. Sur github.com : **New repository** → nom par ex. `assistant-diagnostic` → **Create repository**.
2. **Add file → Upload files** : glisser tout le contenu du dossier (index.html, le dossier assets, .nojekyll, README.md) → **Commit changes**.
3. **Settings → Pages** → Source : *Deploy from a branch* → Branch : `main`, dossier `/ (root)` → **Save**.
4. Après 1 à 2 minutes, la page est disponible à l'adresse `https://<votre-compte>.github.io/assistant-diagnostic/`.

## Confidentialité

`assets/data.js` contient des règles de gestion internes Auchan. Sur un compte GitHub gratuit, une page GitHub Pages est
**publique** (accessible à toute personne qui a le lien), même si le dépôt est privé. La balise `noindex` évite le
référencement par Google mais ne protège pas l'accès. Avant de publier, faites valider ce point par Auchan, ou utilisez
GitHub Enterprise (Pages à accès restreint) ou un hébergement interne.

## Données conservées

L'appel en cours et les 10 derniers appels validés sont conservés uniquement dans le navigateur du poste (localStorage).
Rien n'est envoyé à un serveur.
