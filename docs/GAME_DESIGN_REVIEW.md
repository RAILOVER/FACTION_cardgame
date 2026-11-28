# Revue game design de FACTION

Cette revue est une analyse de conception et de simulations, pas un avis de testeur humain externe.

## Attaches persistantes

Les treize attaches ne perdent plus de charge par duel. Le remplaçant prend le même emplacement et l’ancienne carte va en défausse, y compris pour le Familier unique par porteur. Aucune des treize ne proposait une dépense choisie par le joueur : aucun compteur n’est conservé dans ce catalogue.

| Carte | Décision de conception |
| --- | --- |
| B18 · Coupe-papier | +1 Esprit dès la pose, durable ; la chaîne Sortilège en fait le Bijou de tempo. |
| B32 · Lentille à facettes | +1 Esprit dès la pose, durable ; le trait Artisan le distingue du Coupe-papier. |
| B36 · Lampe d’inventaire | +1 Esprit en défense uniquement ; son ciblage allié en fait un outil de placement défensif. |
| R21 · Bannière du rempart | +1 Défense aux autres alliés tant que le porteur la garde ; la réponse passe par le placement ou le retrait de l’attache. |
| R25 · Le corbeau d’abord | +1 Attaque aux autres alliés tant que le porteur la garde ; Yrsa conserve son Enchaînement offensif. |
| R29 · Hache de revers | +1 Attaque immédiat et durable ; une base modeste pour la Forge. |
| R30 · Lame de forge | +1 Attaque durable ; +1 Attaque et +1 Défense supplémentaires à la pose seulement, pour conserver son pic. |
| R38 · Cuirasse de la houle | +1 Défense au porteur au lieu de +2 ; l’aura défensive de +1 reste intacte. |
| N19 · Cape de route | +1 Défense immédiat et durable ; Styr garde sa chaîne Artisan. |
| V11 · Serpent-plume | +2 Défense à la pose en défense, puis +1 en défense tant qu’il est porté ; le pic ne se répète pas. |
| V15 · Jaguar d’argile | +1 Défense à la pose, puis seulement à l’initiative, doublé pour Balam à l’initiative : un soutien de chasse plutôt qu’une garde systématique. |
| V32 · Phalène du seuil | Soin d’1 PV au début des duels à l’initiative ; Balam conserve son lien défensif avec Sak. |
| V37 · Caïman de rive | +1 Défense durable au lieu de +2 ; le Renvoi ne se déclenche qu’à la pose. |
| RP5 · Runa | +1 Défense au duelliste déjà en Armure aux tours 1 et 4, pour elle-même ou depuis la réserve ; l’Ordre protège sans recharger. |
| R27 · Rune de la porte | +2 Défense en Armure, +1 Attaque avec une Arme ; la signature récompense la préparation des deux emplacements. |
| R15 · …du prix du serment | +1 Défense, ou +2 en Armure, et +1 Attaque en diptyque ; le second volet protège même joué seul. |

Avant correction, Skald marquait 33,9 % en tempo et 29,4 % en endurance contre Xibalba (2 000 paires). **Ricochet de forge (R34)** reçoit +2 dégâts directs si l’adversaire porte un Familier : Skald garde sa frappe et sa Défense, mais peut mettre la pression sur le porteur. Ce seul changement portait le score à 37,2 % et 34,0 %. Le Jaguar d’argile a ensuite recentré sa Défense durable sur l’initiative. Aucun soin ni liste de départ n’a changé.

### Matrice des starters après la suppression de l’usure

Graine 1729, 2 000 paires par confrontation et politique, à initiative inversée. Score de la première faction, un demi-point par nul. Commande : `tsx scripts/simulate-balance.ts --starters-only --pairs=2000 --policy=tempo --match=0-1 --seed=1729` (répéter pour les trois paires de factions et les deux politiques).

| Confrontation | Tempo : score [IC 95 %] · tours | Endurance : score [IC 95 %] · tours |
| --- | ---: | ---: |
| Ophir – Skald | 54,1 % [52,5–55,8] · 10,2 | 56,6 % [54,9–58,3] · 10,3 |
| Ophir – Xibalba | 44,8 % [43,1–46,4] · 14,4 | 43,7 % [42,0–45,3] · 14,7 |
| Skald – Xibalba | 45,0 % [43,4–46,6] · 21,8 | 40,8 % [39,2–42,3] · 26,3 |

Les six scores restent dans la bande indicative 40–60 %. Les 24 000 parties se terminent par élimination, dont 2 444 doubles éliminations départagées au score. Aucune n’atteint les 120 tours d’observation du simulateur ; ce plafond n’existe pas dans le jeu.

## Catalogue validé et parties sans plafond de tours

L’élimination détermine l’issue du combat ; le score ne départage que les éliminations mutuelles. La fatigue de pioche reste inchangée. Il n’y a pas de durée cible : les contres de deck et les parties longues sont acceptés.

- **Xibalba** : V04 reste le dégât fractionné ; V19 prépare l’Attaque au prochain duel via un Familier. V14 garde son soin collectif ; V21 soigne seulement son porteur si le Renvoi blesse. V23 soigne la ligne ; V27 reprend un Familier dans la défausse lorsque Sak est blessé et n’en porte pas. V12 protège un porteur hors duel, V11 défend une fois, V02 reste durable. V38 réduit un seul effet de carte ; les soins répétés de V02, V13 et V26 sont réduits.
- **Ophir** : B32 reste le Bijou durable et B36, sans dépendance à Aster, reste le Bijou bref qui peut partir en réserve. B03 conserve son effet contre les cibles ordinaires et ajoute de la pression contre un porteur de Familier, sans changer les héros ni le starter.
- **Skald et neutres** : R02 installe l’Armure, R08 protège à défaut d’Armure et R13 ouvre une Arme. R35 récompense une Arme déjà forgée ou ouvre une Armure. N19 garde son Enchaînement avec Styr.

Les essais de remplacement d’une seule carte évaluent des rôles, pas des tier lists : 48 paires par carte et par politique, en échangeant l’initiative. Les scores sont ceux de la liste modifiée. Les premiers essais Ophir (B02/B11/B20) précèdent l’ajustement de B03 ; chaque groupe garde la même version du catalogue entre ses variantes.

| Carte remplacée | Cartes testées (même emplacement) | Score tempo / endurance, par carte |
| --- | --- | --- |
| B08 (Ophir contre Xibalba) | B08 / B02 / B11 / B20 | 25,0 / 25,0 % · 37,5 / 56,3 % · 35,4 / 52,1 % · 29,2 / 24,0 % |
| R17 (Skald contre Xibalba) | R07 / N17 / R20 / B10 | 40,6 / 43,8 % · 39,6 / 46,9 % · 36,5 / 41,7 % · 47,9 / 42,7 % |
| V16 (Xibalba contre Ophir) | V16 / V22 | 57,3 / 61,5 % · 60,4 / 63,5 % |
| N04 (Xibalba contre Ophir) | V33 / N18 | 41,7 / 44,8 % · 47,9 / 50,0 % |

B02/B11 restent respectivement la fin de chaîne à dégâts fixes et le sort sensible à l’initiative. B20 reste une pioche qui dépend de la lecture déjà effectuée. R07/N17 comparent deux seuils de frappe ; R20/B10 comparent l’accent offensif de Skald à un malus d’Attaque neutre. V22 reste une option de soin du banc. Les petits dégâts directs conservent leur différenciation : Bijou pour B31, Familier pour V33, Arme et Défense pour R34, Esprit sans attache pour N18. Les petits échantillons ne justifient ni archive ni changement de chiffres pour ces cartes.

### Matrice finale des starters

Graine maîtresse 1729, 2 000 paires par confrontation et par politique, initiative inversée dans chaque paire. Le score est celui du premier deck, avec un demi-point par nul ; les IC à 95 % sont calculés sur les paires. Commande : `node_modules/.bin/tsx scripts/simulate-balance.ts --starters-only --pairs=2000 --policy=tempo --match=0-1` (répéter pour `0-2`, `1-2` et `endurance`).

| Politique | Confrontation | Score [IC 95 %] | Tours moyens | Ligne adverse éliminée / élimination mutuelle |
| --- | --- | ---: | ---: | ---: |
| Tempo | Ophir – Skald | 51,1 % [49,4–52,7] | 10,2 | 3 292 / 708 |
| Endurance | Ophir – Skald | 53,8 % [52,1–55,5] | 10,4 | 3 385 / 615 |
| Tempo | Ophir – Xibalba | 42,0 % [40,4–43,7] | 14,8 | 3 833 / 167 |
| Endurance | Ophir – Xibalba | 39,9 % [38,3–41,5] | 15,3 | 3 931 / 69 |
| Tempo | Skald – Xibalba | 46,6 % [45,0–48,2] | 22,4 | 3 470 / 530 |
| Endurance | Skald – Xibalba | 50,3 % [48,7–51,9] | 27,0 | 3 594 / 406 |

**24 000 éliminations sur 24 000 parties ; 0 fin forcée.** Parmi elles, 2 495 éliminations mutuelles sont départagées par le score. Le simulateur observe jusqu’à 120 tours et signalerait une partie non terminée sans lui donner de résultat ; aucune n’a atteint cette limite et elle n’existe pas dans le jeu.

Sans le bonus de B03 contre les Familiers, Ophir ne marquait que 24,2 % en tempo et 26,6 % en endurance contre Xibalba. Le bonus corrige cet écart sans l’effacer : le score endurance de 39,9 % est au bord de la bande indicative 40–60 %, et son IC la recoupe. Aucun autre changement pour rapprocher les scores de 50 % ou raccourcir Skald – Xibalba.

## Ancienne version : passe ciblée Xibalba

Ces résultats sont historiques : ils incluent des règles de fin forcée qui n’existent plus. Cette ancienne passe avait aussi réduit le Renvoi de **Sève sacrée** et la Défense de **Peau de kapok**, et augmenté l’Esprit de Sak.

Contrôle : graine maîtresse 1729, 2 000 paires par confrontation et par politique, une partie avec chaque initiative, soit 24 000 parties. Un nul vaut un demi-point ; l’IC à 95 % est calculé sur les scores moyens des paires.

`node_modules/.bin/tsx scripts/simulate-balance.ts --starters-only --pairs=2000 --match=0-1 --policy=tempo --card-stats` ; répéter pour `0-2` et `1-2`, puis avec `--policy=endurance`.

| Politique | Premier deck contre le second | Score [IC 95 %] | Éliminations | Tours | Ligne éliminée / mutuelle |
| --- | --- | ---: | ---: | ---: | ---: |
| Tempo | Ophir – Skald | 51,5 % [49,9–53,2] | 100,0 % | 10,2 | 3 271 / 729 |
| Tempo | Ophir – Xibalba | 50,4 % [48,8–51,9] | 100,0 % | 14,2 | 3 333 / 667 |
| Tempo | Skald – Xibalba | 53,2 % [51,7–54,8] | 100,0 % | 15,8 | 2 848 / 1 152 |
| Endurance | Ophir – Skald | 53,9 % [52,2–55,5] | 100,0 % | 10,4 | 3 375 / 625 |
| Endurance | Ophir – Xibalba | 51,5 % [49,9–53,1] | 100,0 % | 14,2 | 3 546 / 454 |
| Endurance | Skald – Xibalba | 47,4 % [45,8–48,9] | 100,0 % | 15,9 | 3 046 / 954 |

Les six scores historiques étaient dans la bande de 45–55 %. Ces durées et fréquences d’élimination ne décrivent pas les parties actuelles.

## Historique : contrôle avant la passe Xibalba

Ces tableaux décrivent l’ancienne version avec départage automatique au tour 30, et non les règles actuelles.

Graine maîtresse 1729, 2 000 paires par confrontation et par politique, soit 24 000 parties. Chaque paire rejoue la même graine en inversant l’initiative ; un nul vaut un demi-point. L’IC à 95 % est calculé sur les scores moyens des paires, pas sur les parties supposées indépendantes.

`node_modules/.bin/tsx scripts/simulate-balance.ts --starters-only --pairs=2000 --match=0-1 --policy=tempo --card-stats` ; répéter pour `0-2` et `1-2`, puis avec `--policy=endurance`.

| Politique | Premier deck contre le second | Score [IC 95 %] | Éliminations | Tours | Ligne éliminée / mutuelle / tour 30 |
| --- | --- | ---: | ---: | ---: | ---: |
| Tempo | Ophir – Skald | 51,1 % [49,4–52,7] | 100,0 % | 10,2 | 3 292 / 708 / 0 |
| Tempo | Ophir – Xibalba | 37,1 % [35,5–38,7] | 100,0 % | 14,5 | 3 823 / 177 / 0 |
| Tempo | Skald – Xibalba | 43,6 % [42,0–45,2] | 97,2 % | 22,4 | 3 413 / 474 / 113 |
| Endurance | Ophir – Skald | 53,8 % [52,1–55,5] | 100,0 % | 10,4 | 3 385 / 615 / 0 |
| Endurance | Ophir – Xibalba | 41,0 % [39,4–42,6] | 100,0 % | 14,7 | 3 889 / 111 / 0 |
| Endurance | Skald – Xibalba | 39,0 % [37,5–40,6] | 78,2 % | 26,4 | 2 860 / 266 / 874 |

La cible d’au moins 75 % d’éliminations est atteinte dans les six mesures ; les cibles de 45–55 % et 10–13 tours ne sont atteintes que pour Ophir–Skald. Le bot résout Déluge de signes dans 100 % des parties où il le voit contre Xibalba, mais Compas d’or dans seulement 9,3 % en tempo et 11,7 % en endurance. Côté Xibalba, les résolutions de Voile de sève coïncident avec 73,3 % de victoires contre Ophir en tempo, contre 48,0 % lorsque la carte est vue sans être résolue. Ce contraste suggère un test de liste ciblé ; il ne mesure pas à lui seul l’effet causal de la carte.

### Variantes isolées

Mêmes 2 000 paires et même ordre des listes que le contrôle, avec `--variant=skald` ou `--variant=ophir`. Le score est toujours celui du premier deck.

| Variante | Politique | Premier deck contre le second | Contrôle → variante [IC 95 %] | Éliminations | Tours | Ligne éliminée / mutuelle / tour 30 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| N05 → R18 | Tempo | Ophir – Skald | 51,1 → 47,5 % [45,8–49,1] | 100,0 % | 10,2 | 3 240 / 760 / 0 |
| N05 → R18 | Endurance | Ophir – Skald | 53,8 → 50,0 % [48,3–51,7] | 100,0 % | 10,3 | 3 333 / 667 / 0 |
| N05 → R18 | Tempo | Skald – Xibalba | 43,6 → 36,1 % [34,6–37,7] | 97,3 % | 22,7 | 3 562 / 332 / 106 |
| N05 → R18 | Endurance | Skald – Xibalba | 39,0 → 27,8 % [26,3–29,2] | 78,1 % | 26,5 | 2 918 / 205 / 877 |
| B08 → B31 | Tempo | Ophir – Xibalba | 37,1 → 40,9 % [39,3–42,5] | 100,0 % | 14,4 | 3 792 / 208 / 0 |
| B08 → B31 | Endurance | Ophir – Xibalba | 41,0 → 46,5 % [44,8–48,1] | 100,0 % | 14,4 | 3 883 / 117 / 0 |

Les starters restent ceux du contrôle. Retirer Dénouer pénalise trop Skald contre Xibalba. Trait sans marge améliore Ophir contre Xibalba, mais ne suffit pas à entrer dans la cible en tempo et n’a pas été testé contre Skald.

### Listes de référence : mesure exploratoire

`node_modules/.bin/tsx scripts/simulate-balance.ts --mixed --signatures --pairs=96 --policy=tempo`, puis `--policy=endurance`. Les 66 confrontations par politique donnent 25 344 parties ; chaque référence joue 1 536 parties par politique contre les huit autres références. Ces 96 paires par confrontation situent les écarts, sans remplacer une validation à 2 000 paires.

| Référence contre les huit autres références | Tempo | Endurance | Cumul |
| --- | ---: | ---: | ---: |
| Garde de l’archive | 43,5 % | 44,9 % | 44,2 % |
| Raideurs du fjord | 33,6 % | 31,1 % | 32,4 % |
| Portée des jaguars | 43,4 % | 37,6 % | 40,5 % |
| Frères de la Tour | 41,2 % | 42,4 % | 41,8 % |
| Équipage de Runa | 54,1 % | 53,9 % | 54,0 % |
| Veilleurs du seuil | 64,7 % | 63,3 % | 64,0 % |
| Rien à signaler | 35,2 % | 41,5 % | 38,3 % |
| Les Dormeurs | 58,3 % | 60,3 % | 59,3 % |
| La Sève | 76,0 % | 75,0 % | 75,5 % |

Cinq références sur neuf sont dans la bande 40–60 % au cumul. Priorité suivante : tester La Sève et le starter Xibalba séparément, puis ajuster la liste des Raideurs sans affaiblir l’Équipage de Runa, déjà dans la cible.

## Passe de finitions : Enchaînements et équilibrage ciblé

Les cinq illustrations V19, V26, V29, V31 et B40 sont intégrées. Les notes de visionnage de Galmara Bomb Noz et Crystal Storm décrivent notamment les synergies de sorts à porteur nommé et les séquences qui jouent préparation et effet dans un même duel. FACTION donne à 16 signatures un Enchaînement de type imprimé. Les trois identifiants de cartes retirées restent dans les données historiques, sans pouvoir être ajoutés aux decks.

Passe limitée à trois modifications de héros (Hald +1 PV, Ixïm −1 Défense, Arbre Zouza −1 PV) et deux remplacements de contrôle par des soins d’équipe dans Portée des jaguars. Raideurs du fjord remplace la carte retirée N16 par Trempe de guerre. Le bot utilise les Enchaînements proposés par le moteur ; la matrice reste une mesure de sa politique de jeu et non un test humain.

`npx tsx scripts/simulate-balance.ts --mixed --signatures --games=48 --seed=<graine>` : 9 504 parties (3 168 par graine). Un nul vaut un demi-point.

| Starters | 1729 | 2689 | 3613 |
| --- | ---: | ---: | ---: |
| Ophir contre Skald | 60,4 % | 52,1 % | 39,6 % |
| Ophir contre Xibalba | 47,9 % | 58,3 % | 50,0 % |
| Skald contre Xibalba | 56,3 % | 39,6 % | 60,4 % |

| De référence contre les huit autres références | 1729 | 2689 | 3613 | Cumul |
| --- | ---: | ---: | ---: | ---: |
| Garde de l’archive | 35,4 % | 45,4 % | 37,8 % | 39,5 % |
| Raideurs du fjord | 60,9 % | 60,8 % | 56,8 % | 59,5 % |
| Portée des jaguars | 37,4 % | 38,5 % | 39,5 % | 38,5 % |
| Frères de la Tour | 46,4 % | 51,2 % | 48,4 % | 48,7 % |
| Équipage de Runa | 58,1 % | 58,1 % | 59,0 % | 58,4 % |
| Veilleurs du seuil | 42,8 % | 37,6 % | 34,2 % | 38,2 % |
| Rien à signaler | 46,1 % | 42,6 % | 46,4 % | 45,0 % |
| Les Dormeurs | 58,1 % | 50,7 % | 59,9 % | 56,2 % |
| La Sève | 64,8 % | 65,1 % | 68,1 % | 66,0 % |

Trois scores sur neuf des starters et cinq listes de référence sur neuf rentrent dans leur cible. Xibalba ne bat plus les deux autres starters sur chaque graine. La Sève descend sous son ancien score mais reste au-dessus de la cible ; Portée des jaguars gagne peu et reste sous la cible. Les changements étant mesurés ensemble, on ne peut pas attribuer ces écarts à une carte ni un héros isolé.

## Historique : Familiers, durée et Grimoire

Le catalogue passe de 127 à 128 cartes hors héros. On conserve les identifiants et les collections existantes : Veille de la portée devient un soin de garde, Piste jumelle devient un soin conditionné par un Familier et Sève du revers garde un seul duel de poison. Déluge de signes, Trempe de guerre et Pluie de retour ouvrent un Enchaînement sans Ordre. Le simulateur valorise davantage la Régénération aux PV réellement manquants, les Familiers de Xibalba et la conversion en Esprit, et dévalue le poison.

Signatures modifiées : Brutal Mog gagne sa pleine puissance avec Chudus ou après deux pioches d’effet ; Nothing ever happens accélère cette réserve quand Chadus vit. Chez Xibalba, Le cousin gagne un Renvoi, Le jus prolonge la Régénération à bas PV, Regard du jaguar et Morsure du seuil convertissent le Familier en soin plutôt qu’en poison. Les Vannes du Cénote protègent Ek des cartes, renvoient une partie de la frappe et soignent la ligne. Les illustrations de B40, V19, V26, V29 et V31 restent à importer.

Premier contrôle : `tsx scripts/simulate-balance.ts --games=48 --card-stats --seed=<graine>`, trois graines, 2 160 parties sur les six listes du scénario de base. Un nul vaut un demi-point.

| Starters | 1729 | 2689 | 3613 |
| --- | ---: | ---: | ---: |
| Ophir contre Skald | 58,3 % | 54,2 % | 60,4 % |
| Ophir contre Xibalba | 39,6 % | 35,4 % | 35,4 % |
| Skald contre Xibalba | 43,8 % | 51,0 % | 35,4 % |

Deux scores sur neuf atteignent 45–55 %. Xibalba est devant les deux autres starters à chaque graine. Les trois références seules s’établissent à 30,7 % pour la Garde de l’archive, 65,5 % pour les Raideurs du fjord et 53,8 % pour Portée des jaguars contre les deux autres références. Ces résultats ne valident ni l’équilibrage de la refonte ni une attribution causale à une carte.

Contrôle des 12 listes : `tsx scripts/simulate-balance.ts --games=48 --mixed --signatures --card-stats --seed=<graine>`, mêmes graines, **9 504 parties**. Les scores des starters sont identiques au premier contrôle ; **12/66** paires sont dans la bande 45–55 % au cumul. Les Frères de la Tour jouent Hypergamy à la place de B15 ; Rien à signaler conserve B22 à cet emplacement. Les agrégats suivants excluent les starters, à raison de 1 152 parties par liste :

| Référence | Score contre les huit autres références |
| --- | ---: |
| Garde de l’archive | 36,1 % |
| Raideurs du fjord | 58,3 % |
| Portée des jaguars | 37,5 % |
| Frères de la Tour | 37,8 % |
| Équipage de Runa | 52,7 % |
| Veilleurs du seuil | 47,4 % |
| Rien à signaler | 43,1 % |
| Les Dormeurs | 63,2 % |
| La Sève | 74,0 % |

Quatre listes de référence sur neuf atteignent 40–60 %. Piste prioritaire à l’itération suivante : réduire l’écart entre le starter Xibalba / La Sève et Portée des jaguars, plutôt que réduire uniformément les soins de la faction. Les chiffres ne permettent pas encore d’isoler les cartes responsables.

Les sections ci-dessous décrivent les versions **antérieures** et leurs mesures historiques.

## Refonte des factions : contrôle des starters

- **Ophir** : Aegide et Page de réserve développent la pioche ; Ilyr et Miren la convertissent en Esprit. Dernière annotation et Déluge de signes convertissent l’Esprit en puissance de sort. Les bonus de pioche ne comptent que les cartes effectivement piochées par des effets.
- **Skald** : Fer encore chaud relie la Forge à une Arme en Enchaînement ; Serment du rempart prolonge les charges, et Morsure du gel protège les autres héros. Furie des cicatrices transforme des PV en Attaque ; Dernier rugissement exploite les PV manquants.
- **Xibalba** : Rappel des noms relie le soin hors duel à un Familier ; Piste jumelle transforme ce Familier en dégâts étalés. Sève sacrée renvoie une partie des dégâts de frappe, et Pluie de retour régénère sur les duels suivants.

Résultats de `scripts/simulate-balance.ts --starters-only --starter-games=80` sur 720 parties, scores du premier deck (un nul vaut un demi-point) :

| Paire | Graine 1729 | Graine 2689 | Graine 3613 | Cumul |
| --- | ---: | ---: | ---: | ---: |
| Ophir – Skald | 61,3 % | 70,0 % | 55,0 % | 62,1 % |
| Ophir – Xibalba | 33,8 % | 35,0 % | 47,5 % | 38,8 % |
| Skald – Xibalba | 51,9 % | 57,5 % | 56,9 % | 55,4 % |

L’écart dépend de l’adversaire : l’agrégat d’Ophir est proche de 50 %, mais masque deux confrontations hors cible. Ce premier réglage ne validait pas la bande de 45–55 %.

Un contrôle exploratoire des 12 listes avec `npx tsx scripts/simulate-balance.ts --starter-games=80 --games=24 --mixed --signatures --seed=1729` donne 6 confrontations sur 66 dans la cible (1 752 parties). La Garde de l’archive marque 5,8 % contre les références et les Raideurs du fjord 85,4 %. Portée des jaguars marque 16,7 % contre l’Équipage de Runa. Cette graine et les 24 parties par paire de référence servent à repérer les extrêmes, pas à estimer leurs scores définitifs ni à identifier une carte responsable.

### Recontrôle avec attribution par carte, avant ajustement des héros et des starters

`npx tsx scripts/simulate-balance.ts --starter-games=192 --games=24 --mixed --signatures --card-stats --seed=<graine>`, 2 088 parties par graine. Les agrégats de référence excluent les starters et incluent les huit autres références.

| Paire ou référence | Graine 1729 | Graine 2689 | Graine 3613 |
| --- | ---: | ---: | ---: |
| Ophir – Skald | 53,6 % | 54,7 % | 56,8 % |
| Ophir – Xibalba | 32,6 % | 26,6 % | 26,0 % |
| Skald – Xibalba | 47,1 % | 49,0 % | 47,7 % |
| Garde de l’archive | 24,5 % | 14,6 % | 18,8 % |
| Raideurs du fjord | 82,0 % | 83,6 % | 83,3 % |
| Portée des jaguars | 30,5 % | 36,2 % | 38,5 % |
| Frères de la Tour | 26,8 % | 32,3 % | 31,0 % |
| Équipage de Runa | 69,3 % | 69,3 % | 69,8 % |
| Veilleurs du seuil | 56,0 % | 53,4 % | 49,0 % |
| Rien à signaler | 24,0 % | 24,7 % | 22,4 % |
| Les Dormeurs | 67,2 % | 67,7 % | 66,7 % |
| La Sève | 69,8 % | 68,2 % | 70,6 % |

Les évaluations utilisent les dégâts effectivement renvoyés par le moteur et valorisent la pioche d’effet ainsi que l’Esprit permanent. La pioche ne rembourse plus le coût entier d’une carte dans l’évaluation : déplacer une carte de la pioche vers la main n’augmente pas la réserve totale. Le bot évite de défausser au-delà de la limite d’épuisement. Tous duels confondus, Aegide (B04) est résolue dans 76,8 % des parties où elle est vue, Page de réserve (B39) dans 83,9 %, Étude des hautes marges (B37) dans 71,7 %, et Déluge de signes (B38) dans 99,2 %. Le Renvoi de Sève sacrée (V05) est joué moins souvent (28,0 %) que Fauve à l’affût (V21, 93,2 %) : l’Enchaînement et les porteurs admissibles diffèrent, donc ces taux ne mesurent pas à eux seuls la force du Renvoi. Les cibles d’équilibrage ne sont pas atteintes.

### Ajustement retenu pour poursuite des essais

Ophir gagne 1 PV par héros mais conserve 0–1 Défense ; le starter remplace Marge rouge et un Dénouer par Glose d’acier et Coupe-papier. Skald garde sa pression par l’équipement : les valeurs d’Attaque des Raideurs baissent, tandis que Jarly et Yrsa gagnent 1 Esprit et que le starter reçoit Croc de lave. Xibalba gagne en Défense sur Balam et Kaan ; Vœu de jade et Pas entre les rives remplacent un Dénouer et une Dette du seuil dans son starter. Les decks déjà enregistrés ne sont pas réécrits.

Sur 384 parties par paire et par graine :

| Paire | 1729 | 2689 | 3613 |
| --- | ---: | ---: | ---: |
| Ophir – Skald | 51,8 % | 51,6 % | 56,3 % |
| Ophir – Xibalba | 47,1 % | 45,3 % | 43,5 % |
| Skald – Xibalba | 48,0 % | 46,4 % | 47,7 % |

Sept scores sur neuf entrent dans 45–55 %. Les deux écarts de la graine 3613 empêchent de valider la cible.

La commande `npx tsx scripts/simulate-balance.ts --starter-games=384 --games=32 --mixed --signatures --card-stats --seed=<graine>` couvre les 66 confrontations, soit 9 504 parties sur les trois graines. Les paires dans la bande 45–55 % sont au nombre de 10, 14 et 7 par graine, et 13 sur 66 au cumul. Agrégats des références face aux huit autres références :

| Référence | 1729 | 2689 | 3613 | Cumul |
| --- | ---: | ---: | ---: | ---: |
| Garde de l’archive | 27,7 % | 25,2 % | 26,8 % | 26,6 % |
| Raideurs du fjord | 52,3 % | 52,9 % | 57,2 % | 54,2 % |
| Portée des jaguars | 31,1 % | 33,0 % | 32,4 % | 32,2 % |
| Frères de la Tour | 48,6 % | 54,1 % | 45,7 % | 49,5 % |
| Équipage de Runa | 59,2 % | 57,4 % | 63,7 % | 60,1 % |
| Veilleurs du seuil | 50,6 % | 49,2 % | 49,8 % | 49,9 % |
| Rien à signaler | 35,9 % | 36,5 % | 33,4 % | 35,3 % |
| Les Dormeurs | 70,9 % | 71,7 % | 68,2 % | 70,2 % |
| La Sève | 73,6 % | 69,9 % | 72,9 % | 72,1 % |

Trois agrégats sur neuf se situent dans 40–60 %. Les essais qui redonnent de la pression aux starters Skald ou retirent 1 Défense à Ixïm améliorent certaines paires mais font sortir d'autres paires de la bande ; ils n'ont pas été intégrés. Ces résultats servent à orienter le prochain réglage, pas à autoriser la mise en production.

### Passe ciblée de prépublication

Cette passe modifie uniquement les listes de simulation. La Garde remplace Aster par Oris et renforce le lien entre pioche, Esprit permanent et puissance (Page de réserve, Étude des hautes marges, Dernier folio). La Portée ajoute Serpent-plume pour Kaan et un soin ciblé ; Rien à signaler gagne des options de pioche et de montée en Esprit ; l’Équipage échange un Dénouer contre Croc de lave. Les Dormeurs et La Sève remplacent un exemplaire de chaque carte V04, V06 et V08 par Veille de la portée, Épine du passage et Bone smashing, respectivement. Les starters et les règles jouables ne changent pas.

Même commande et mêmes graines : 9 504 parties. Les trois paires de starters retrouvent les mêmes scores ci-dessus, avec **7/9** dans la cible. Sur les 66 confrontations, **15, 13 et 13** scores se situent dans 45–55 % selon la graine, et **15/66** au cumul.

| Référence | 1729 | 2689 | 3613 | Cumul |
| --- | ---: | ---: | ---: | ---: |
| Garde de l’archive | 38,5 % | 38,7 % | 42,0 % | 39,7 % |
| Raideurs du fjord | 53,5 % | 49,6 % | 52,1 % | 51,8 % |
| Portée des jaguars | 37,9 % | 37,7 % | 39,1 % | 38,2 % |
| Frères de la Tour | 42,6 % | 41,0 % | 34,4 % | 39,3 % |
| Équipage de Runa | 49,2 % | 51,4 % | 53,7 % | 51,4 % |
| Veilleurs du seuil | 47,7 % | 49,0 % | 53,7 % | 50,1 % |
| Rien à signaler | 45,7 % | 40,0 % | 40,2 % | 42,0 % |
| Les Dormeurs | 65,4 % | 71,1 % | 67,8 % | 68,1 % |
| La Sève | 69,5 % | 71,5 % | 67,0 % | 69,3 % |

**4 références sur 9** atteignent 40–60 % au cumul, contre 3 auparavant. La Garde progresse de 26,6 % à 39,7 % ; avec la Portée et les Frères, elle reste sous 40 %. Les Dormeurs et La Sève restent au-dessus de 60 %. La passe améliore la Garde et Rien à signaler mais dégrade les Frères de la Tour ; elle ne valide pas l’équilibrage.

### Audit des 22 signatures

La signature ne peut jamais suivre un Enchaînement. Les 16 signatures qui affichent un Enchaînement peuvent l’ouvrir uniquement pour le type imprimé. Le tableau compare leur plafond dans le plan du héros, et non une supériorité dans tous les états de jeu.

| Signature | Comparateur | Atout décisif et limite |
| --- | --- | --- |
| B23 · Brutal Mog | B01 | Égale Sceau vif seul ; avec Chudus ou deux pioches, l’excède de 3 puissance, sans pouvoir enchaîner. |
| B24 · Nothing ever happens | B04 | Annule la première carte adverse et pioche trois cartes avec Chadus. Enchaîne une Action, pas un Sortilège. |
| B25 · Dernière annotation | B01, B04 | Réunit dégâts et pioche dans un même Enchaînement ; Sceau vif frappe plus fort seul et Aegide pioche plus sans préparation. |
| B26 · Couture de cuivre | B04, B39 | Deux pioches et de l’Esprit permanent si elles réussissent ; ouvre ensuite un Sortilège. |
| B27 · La porte veille | B37, B39 | Jusqu’à deux Esprit permanents avec deux pioches déjà réussies ; permet un Sortilège, mais ne pioche pas elle-même. |
| B28 · Orage en bouteille | B22 | Convertit la pioche en puissance et ouvre un Sortilège ; seule, reste moins forte hors Ordre. |
| B29 · La garde du détail | B05, B16 | Donne simultanément Esprit, pioche et accès à un Sortilège sans dépendre de l’Ordre ; Clair-signe a un meilleur bonus d’Esprit seul. |
| B30 · Mise au point | B01, B17 | Jusqu’à 7 puissance, une pioche et un Enchaînement Bijou ; un sort indexé sur l’Esprit garde un plafond brut plus haut. |
| R23 · Headshot | R34 | Défense et jusqu’à 4 dégâts directs sous Armure, avec Enchaînement Armure ; Ricochet blesse même à plein PV. |
| R24 · Dernier coup d’enclume | R13, R35 | Jusqu’à deux niveaux sur une Arme existante et Enchaînement Arme ; remplacer l’Arme renonce à ses niveaux. |
| R25 · Le corbeau d’abord | R21, R01 | Seule Bannière de ce groupe à donner de l’Attaque au banc et à ouvrir une Action. |
| R26 · Poigne de braise | R36, R22 | Jusqu’à 5 Attaque pour Styr blessé ; à plein PV, Furie des cicatrices reste plus efficace. |
| R27 · Charnière du monde | R15 | Recharge et 2 Défense sous Armure, puis possibilité de poser une Armure. Sans équipement, R15 protège davantage seul. |
| R28 · Pas de témoin | R37, R17 | Combine attaque, direct à bas PV et Enchaînement Arme ; les alternatives frappent mieux si Ulfr est intact. |
| V24 · Le cousin | V17, V21 | Deux duels de malus et un Renvoi de 3 dans une seule carte ; le malus peut réduire le Renvoi effectivement obtenu. |
| V25 · Le jus | N04, V20 | La Régénération atteint quatre duels à bas PV et nourrit le passif d’Arbre Zouza ; moins de soin immédiat que le baume. |
| V26 · Regard du jaguar | V13, V14 | Combine malus, soin et Régénération avec un Familier ; sans Familier, ne fournit que le malus. |
| V27 · Rendre le nom | V23, V03 | Jusqu’à 6 PV sur la ligne et un Enchaînement Familier ; V03 soigne mieux une cible unique et V23 protège mieux la frappe. |
| V28 · Sous la canopée | V05, V21 | Jusqu’à 3 de Renvoi plus un soin avec le même Enchaînement Familier que V21 ; suppose de subir la frappe. |
| V29 · Morsure du seuil | V13, V21 | Combine Renvoi de 3 et jusqu’à 6 PV de ligne sous Familier, avec Enchaînement Familier. |
| V30 · La pluie se souvient | V20, V03 | Jusqu’à 5 PV en plusieurs duels et Enchaînement Familier ; V03 reste le meilleur soin d’urgence d’un autre héros. |
| V31 · Les Vannes du Cénote | V38, V21 | Réunit Immunité, Renvoi de 4 et soin de ligne dans un seul engagement, sans Enchaînement. |
## Constats et corrections

| Priorité | ID | Problème | Décision |
| --- | --- | --- | --- |
| P1 | RP3 | Yrsa cumulait la même plage d’Attaque que Hald et un bonus constant contre les trois Mages du starter Ophir. | Attaque 3–5 au lieu de 4–6 ; garde +1 contre un Mage et son Ordre. |
| P1 | RP5 | Runa cumulait Défense de base 3 et Enchaînement d’Armure, avec des cartes jouables sur deux axes : Attaque et soin. | Défense de base 2 et PV 14 au lieu de 13 lors du deuxième essai ; garde le choix Armure → Action ou Théurgie → Théurgie. Dans l’Équipage de Runa, une Lame de forge remplace une Plume de corbeau. |
| P1 | V32, N05 | Deux réponses aux équipements dans le starter Xibalba occupaient des places qui pouvaient préparer son propre plan. Dénouer est injouable sans attache adverse. | Un Dénouer devient une Phalène du seuil ; garde un exemplaire de la réponse et donne au starter de base un Familier qui relie Balam et Sak. |
| P1 | B37, B38, B28 | La liste Garde de l’archive n’essayait pas réellement son payoff : l’ajout automatique de la signature écrasait Déluge de signes, en fin de liste. | Chaque liste d’essai nomme sa signature ; aucune insertion cachée. Garde contient bien Étude, Déluge, et Orage en bouteille. |
| P2 | R22, R17 | À arme égale, la rare unique égalait au mieux Rame brisée, avec le même malus de Défense. | Le prix du raid donne +1 Attaque, ou +3 avec une Arme, et +1 Défense avec une Armure ; Rame brisée garde son rôle offensif sans préparation. |
| P2 | R10, N03 | La courante restreinte aux Humains reproduisait Sang-froid en défense et était inférieure à l’initiative. | Chant de braise échange un point d’Esprit contre un point d’Attaque en défense. Sang-froid reste le choix de protection magique pure. |
| À tester entre humains | N03, N05, B37 | Rien ne prouve que les cartes rarement résolues sont sans utilité. Les bots évaluent leur coup face à une passe ; ils sous-estiment un bonus d’Esprit contre un sort probable ou une réponse à un équipement encore non posé. | Ne pas supprimer sur seul taux de jeu. Tester protection anticipée, pioche et durée réelle du ramp Esprit. |
| À tester entre humains | R36, R37, N21 | Le seuil à 5 PV crée un choix, mais perdre des PV est risqué face à des frappes et du soin adverse. Deux Actions libres ne s’enchaînent pas. | Aucune exception cachée : préparer le seuil sur un duel, exploiter le seuil sur le suivant ou ouvrir une Action avec un équipement chez le héros compétent. |

## Couverture du catalogue

| Cartes examinées | Rôle, différenciation et lisibilité |
| --- | --- |
| B01–B22, B31–B32, B36–B39 | Opposition soutien / sorts remplaçant la frappe ; B02 achète sa puissance au prix de l’Enchaînement, B07 sacrifie l’Enchaînement pour la Zone. B13–B14 associent Esprit défensif et payoff magique. B31 conserve la frappe ; B37/B38 constituent un plan distinct de B16/B39 et du duo Chudus/Chadus. |
| R01–R22, R29–R30, R34–R38 | Armes persistantes vs charges à impact immédiat ; R35 ne recharge ni ne remplace une Arme. R13/R15, R21/R22, R34 récompensent des axes distincts (frappe, défense magique, réduction de frappe adverse, double port d’équipement, dégâts directs). R04/R17/R36 diffèrent par initiative, Défense ou coût en PV. |
| V01–V23, V32–V33, V37–V38 | Chasse de flanc, endurance du duelliste, soin du banc et soin de ligne distincts. V04 ajoute des dégâts magiques sans remplacer la frappe ; V05 la remplace et prépare une baisse de Défense. V17 échange des PV contre la pression ; V22 soigne un allié ; V38 protège uniquement des cartes résolues après lui. |
| N01–N21 et courantes neutres préfixées B/R/V | Les dix courantes neutres ont au moins deux factions compatibles. Biffure, Lichen parlant et Nécessaire des lisières ont deux factions ; les sept autres en ont trois. Les restrictions croisent race et classe mais il n’existe pas de ciblage tribal ajouté ni de trio multifaction. |
| BP1–BP8, RP1–RP6, VP1–VP8 | Les Ordres poussent à choisir une paire au bon tour ; les accès aux cartes et Enchaînements distinguent soutien, équipement et chasse. Les bonus contre Mage/Prêtre de Yrsa/Ulfr sont les passifs de duel existants, pas des éligibilités de ciblage. |
| B23–B30, R23–R28, V24–V31 | 22 signatures avec porteur dédié. Brutal Mog et Nothing ever happens proposent deux rôles pour le duo ; Headshot vérifie les PV initiaux ; Le cousin endort seulement le prochain tour ; Le jus récompense la survie après les coups. Les autres signatures renforcent le plan du porteur et ne s’enchaînent pas. |

Les contrôles remontent zéro carte inutilisable sur l’intégralité du catalogue, sans supposer que chaque carte est optimale dans une liste donnée. Les termes « Rune », « Glyphe » et « Offrande » ne créent pas de jetons : l’Offrande est une perte immédiate de PV. Pas de secrets, de déclencheurs à la mort, de double maniement, de transformation ni de mode boss. Les 21 illustrations de la refonte et LA FRESQUE ont leur WebP final au format 744 × 600.

## Équilibrage

Métrique : victoire = 1, nul = 0,5, défaite = 0. `--card-stats` compte les parties où la carte a été vue en main, puis compare le score lorsqu’elle se résout au moins une fois et lorsqu’elle est vue sans se résoudre. Une annulation ne compte pas comme résolution. Ces résultats sont des corrélations : la possibilité de jouer dépend du héros vivant, de la paire, de la main et de l’état de partie.

Avant correction, face au starter Ophir, la Hache de scorie a été résolue dans 243 des 262 parties où elle était vue ; Skald a marqué 72,0 % dans ce groupe, contre 42,1 % dans le groupe de 19 parties où elle n’a pas été résolue. Le diptyque neutre présente une association analogue. Mais l’essai qui affaiblissait la Hache et Fer encore chaud n’a ramené Ophir qu’à 41,1 % sur 90 parties ; modifier le profil d’Yrsa sans toucher aux cartes a rapproché ce duel de 50 %. Cela soutient un ajustement du héros plutôt qu’une suppression du plan Forge et ne prouve pas que la Hache explique l’écart.

### Matrice complète de la première passe

Commande : `npx tsx scripts/simulate-balance.ts --starter-games=300 --games=120 --mixed --signatures --card-stats` (graine 1729, 8 460 parties). 300 parties par paire de starters, 120 pour chaque autre paire, sièges et politiques alternés. Les cellules sont des pourcentages du score de la liste en ligne contre celle en colonne ; le score inverse est le complément à 100 avant arrondi.

1 La Tour d’Ophir ; 2 Skald ; 3 Xibalba ; 4 Ophir · Garde de l’archive ; 5 Skald · Raideurs du fjord ; 6 Xibalba · Portée des jaguars ; 7 Ophir · Frères de la Tour ; 8 Skald · Équipage de Runa ; 9 Xibalba · Veilleurs du seuil ; 10 Ophir · Rien à signaler ; 11 Xibalba · Les Dormeurs ; 12 Xibalba · La Sève.

| Liste | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | — | 51,3 | 46,7 | 73,3 | 47,1 | 69,2 | 30,8 | 58,8 | 71,7 | 48,3 | 28,8 | 31,7 |
| 2 | — | — | 51,0 | 56,7 | 14,2 | 13,3 | 58,3 | 51,7 | 47,5 | 76,7 | 48,3 | 46,7 |
| 3 | — | — | — | 57,9 | 50,4 | 61,3 | 40,8 | 49,6 | 47,1 | 65,0 | 49,2 | 57,5 |
| 4 | — | — | — | — | 33,3 | 65,0 | 35,4 | 52,9 | 55,8 | 43,3 | 45,0 | 50,0 |
| 5 | — | — | — | — | — | 50,8 | 63,3 | 78,3 | 30,8 | 69,2 | 45,8 | 34,2 |
| 6 | — | — | — | — | — | — | 36,7 | 87,1 | 34,6 | 46,7 | 49,2 | 35,4 |
| 7 | — | — | — | — | — | — | — | 48,8 | 61,7 | 56,3 | 43,3 | 42,5 |
| 8 | — | — | — | — | — | — | — | — | 39,2 | 60,0 | 39,2 | 43,3 |
| 9 | — | — | — | — | — | — | — | — | — | 35,0 | 41,3 | 55,8 |
| 10 | — | — | — | — | — | — | — | — | — | — | 32,5 | 38,3 |
| 11 | — | — | — | — | — | — | — | — | — | — | — | 45,8 |
| 12 | — | — | — | — | — | — | — | — | — | — | — | — |

**Starters.** 51,3 % Ophir contre Skald ; 46,7 % Ophir contre Xibalba ; 51,0 % Skald contre Xibalba. En répétant sur la graine 2027 (`--starters-only --games=300 --seed=2027`), ces trois scores sont respectivement 44,3 %, 45,7 % et 49,0 %. La cible de 45–55 % n’est donc pas robuste au changement de graine.

**Références.** Contre les références, Garde de l’archive marque 42,1 %, Raideurs 61,2 %, Portée des jaguars 48,1 %. Les autres listes marquent 55,8 % (Frères de la Tour), 36,9 % (Équipage de Runa, contre 74,6 % avant les changements), 52,1 % (Veilleurs), 41,8 % (Rien à signaler), 55,6 % (Dormeurs) et 57,4 % (La Sève). Les références restent hors cible. Les statistiques de cartes de parties ne permettent pas d’imputer cette dispersion à une carte isolée. En particulier le modèle contre une passe n’évalue jamais directement la valeur d’une annulation en choisissant B24.

### Deuxième passe : les bots anticipent une riposte

Les bots construisent une main adverse hypothétique à partir de la faction, du duelliste, du nombre public de cartes en main, des attaches et de la dernière résolution révélée. Ils ne lisent ni les cartes de la vraie main, ni la pioche, ni les défausses privées. Le moteur sélectionne le meilleur coup légal de cette main hypothétique contre une passe ; le bot évalue ses propres coups contre cette riposte (65 %) et une passe (35 %). Pour choisir la paire, il compare les deux meilleurs candidats du classement statique avec le même modèle de duel. Une main hypothétique unique et le jet médian restent des approximations.

L’Équipage de Runa est une liste de test avec Hald, Runa et Yrsa, pas une faction, une carte ou un deck distribué. Runa elle-même est un héros ultra-rare de Skald, combattante et prêtresse ; elle peut enchaîner une Action après une Armure.

Commande : `npx tsx scripts/simulate-balance.ts --starter-games=160 --games=48 --mixed --signatures --card-stats --seed=1729` ; répéter avec `--seed=2027` et `--seed=31415`. **3 504 parties par graine, 10 512 au total.** Les sièges et les politiques alternent. L’option `--card-stats` détaille les résolutions et les scores par carte.

#### Matrice initiale sur les trois graines

Mêmes numéros de listes que dans la première matrice. Score de la ligne contre la colonne en pourcentage, cumulé sur trois graines ; le score inverse est le complément à 100 avant arrondi. Chaque cellule regroupe 480 parties entre starters, 144 sinon.

| Liste | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | — | 48,5 | 52,7 | 66,0 | 37,5 | 71,5 | 37,5 | 47,2 | 77,1 | 35,4 | 41,7 | 41,7 |
| 2 | — | — | 54,5 | 62,5 | 19,4 | 12,5 | 75,0 | 36,8 | 49,3 | 75,7 | 72,9 | 55,6 |
| 3 | — | — | — | 46,5 | 50,7 | 50,7 | 54,5 | 37,8 | 47,2 | 48,6 | 44,8 | 62,2 |
| 4 | — | — | — | — | 42,4 | 75,7 | 41,7 | 31,9 | 58,3 | 46,5 | 51,4 | 57,6 |
| 5 | — | — | — | — | — | 31,9 | 56,6 | 60,8 | 22,9 | 66,7 | 45,8 | 54,9 |
| 6 | — | — | — | — | — | — | 34,7 | 85,4 | 45,1 | 35,4 | 52,4 | 53,1 |
| 7 | — | — | — | — | — | — | — | 33,7 | 71,5 | 60,8 | 43,1 | 46,5 |
| 8 | — | — | — | — | — | — | — | — | 47,9 | 74,3 | 68,8 | 59,4 |
| 9 | — | — | — | — | — | — | — | — | — | 27,8 | 49,7 | 63,9 |
| 10 | — | — | — | — | — | — | — | — | — | — | 50,0 | 52,1 |
| 11 | — | — | — | — | — | — | — | — | — | — | — | 52,8 |
| 12 | — | — | — | — | — | — | — | — | — | — | — | — |

#### Robustesse par graine

| Duel entre starters | 1729 | 2027 | 31415 | Cumul |
| --- | ---: | ---: | ---: | ---: |
| Ophir – Skald | 58,8 | 38,1 | 48,8 | 48,5 |
| Ophir – Xibalba | 58,8 | 45,3 | 54,1 | 52,7 |
| Skald – Xibalba | 51,3 | 52,5 | 59,7 | 54,5 |

| Liste contre les références | 1729 | 2027 | 31415 | Cumul | Tous adversaires, cumul |
| --- | ---: | ---: | ---: | ---: | ---: |
| La Tour d’Ophir | 56,9 | 48,8 | 53,3 | 53,0 | 50,6 |
| Skald | 40,7 | 49,1 | 49,0 | 46,3 | 51,9 |
| Xibalba | 47,8 | 49,2 | 44,8 | 47,3 | 48,0 |
| Ophir · Garde de l’archive | 48,1 | 49,8 | 47,9 | 48,6 | 48,2 |
| Skald · Raideurs du fjord | 56,9 | 53,5 | 58,8 | 56,4 | 53,6 |
| Xibalba · Portée des jaguars | 53,8 | 52,1 | 48,8 | 51,5 | 51,3 |
| Ophir · Frères de la Tour | 47,7 | 54,3 | 47,9 | 50,0 | 50,5 |
| Skald · Équipage de Runa | 51,7 | 46,7 | 51,6 | 50,0 | 56,1 |
| Xibalba · Veilleurs du seuil | 49,1 | 51,7 | 49,1 | 50,0 | 47,4 |
| Ophir · Rien à signaler | 51,0 | 49,5 | 45,3 | 48,6 | 48,3 |
| Xibalba · Les Dormeurs | 46,5 | 49,5 | 49,5 | 48,5 | 48,4 |
| Xibalba · La Sève | 42,5 | 43,4 | 51,6 | 45,8 | 45,5 |

Les six listes de référence sont les trois starters et les trois variantes mono-faction (1 à 6) ; leur propre liste est exclue. Le cumul est pondéré par le nombre de parties ; entre starters, un matchup compte plus qu’un duel contre une variante. « Tous adversaires » inclut également les listes 7 à 12.

**Cible non validée pour chaque duel ou chaque graine.** 24/66 duels sont dans la bande sur le cumul, contre 13/66, 16/66, 19/66 selon la graine. Hors bande contre les références sur le cumul : Skald · Raideurs du fjord (56,4 %).

Agrégats de référence hors bande par graine : 1729 : La Tour d’Ophir 56,9 %, Skald 40,7 %, Skald · Raideurs du fjord 56,9 %, Xibalba · La Sève 42,5 % ; 2027 : Xibalba · La Sève 43,4 % ; 31415 : Xibalba 44,8 %, Skald · Raideurs du fjord 58,8 %.

**Équipage de Runa.** Avec 14 PV pour Runa et une Lame de forge à la place d’une Plume de corbeau, la liste était à 42,8 % contre les références. Remplacer la dernière Plume par Morsure du gel et un Serment du rempart par Ricochet de forge la rapproche de la cible : **50,0 % contre les références** (51,7 / 46,7 / 51,6 % par graine), 56,1 % contre l’ensemble des adversaires. Remplacer aussi le second Serment par Ricochet dépassait 55 % sur la graine 1729 (58,7 %). Ces comparaisons portent sur des listes complètes, pas sur l’effet isolé d’une carte. Le 36,9 % de la première passe reposait sur des bots différents.

Sur les onze adversaires, R21 (Morsure du gel) s’est résolue dans 962 des 1 312 parties où elle a été vue : 57,0 % de score lorsqu’elle se résout, contre 60,7 % lorsqu’elle ne se résout pas. R34 (Ricochet de forge) s’est résolue dans 1 246 des 1 312 parties où elle a été vue : 59,8 % contre 50,0 % dans les 66 autres. Cela indique que les bots utilisent régulièrement les deux cartes, pas qu’elles causent la hausse du score. L’agrégat de Runa masque des extrêmes, notamment 14,6 % contre Portée des jaguars et 74,3 % contre Rien à signaler.

**Suite recommandée.** Les sous-échantillons de 48 parties donnent une marge d’échantillonnage importante, les deux politiques restent des variantes d’un même bot et les trois graines ont servi à sélectionner la liste. Refaire le test avec de nouvelles graines ; regarder d’abord les starters hors bande et les références les plus éloignées, puis tester le choix des duellistes, le délai avant que les synergies paient et les réactions aux signatures en duel humain.

### Troisième passe : Équipage, Portée et Raideurs

Trois exécutions complètes avec `npx tsx scripts/simulate-balance.ts --starter-games=160 --games=48 --mixed --signatures --seed=1729`, puis les graines 2027 et 31415 : 66 duels par graine, 10 512 parties au total. Ajustements limités aux trois listes de simulation, sans changement de carte ni de starter : un exemplaire de R04 devient R08 chez les Raideurs ; Portée réduit V17 et N05 au profit de V38 et V06 ; l’Équipage remplace N07 et N08 par N19 et R08.

| Duel ou agrégat | Avant (cumul) | 1729 | 2027 | 31415 | Après (cumul) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Équipage contre Portée des jaguars | 14,6 % | 51,0 % | 33,3 % | 30,2 % | 38,2 % |
| Raideurs contre les listes de référence | 56,4 % | 55,6 % | 56,0 % | 55,8 % | 55,8 % |
| Équipage contre les listes de référence | 50,0 % | 54,3 % | 51,0 % | 50,3 % | 51,9 % |

**Cible de 50/66 non atteinte.** Les deux écarts prioritaires diminuent, mais **20/66** duels sont dans la bande 45–55 % au cumul, contre 24/66 avant cet ajustement. Par graine : 16/66, 16/66 et 17/66 ; 2/66 sont dans la bande sur chacune des trois graines. L’écart absolu moyen à 50 % descend de 11,3 à 10,5 points. Les starters restent inchangés. Les plus gros écarts restants comprennent Tour d’Ophir–Veilleurs (77,1 % côté Ophir), Équipage–La Sève (76,4 % côté Équipage) et Skald–Rien à signaler (75,7 % côté Skald). Ce résultat n’est pas une validation de l’équilibrage.

| Liste | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | — | 48,5 | 52,7 | 66,0 | 43,1 | 59,0 | 37,5 | 53,5 | 77,1 | 35,4 | 41,7 | 41,7 |
| 2 | — | — | 54,5 | 62,5 | 25,0 | 31,2 | 75,0 | 53,8 | 49,3 | 75,7 | 72,9 | 55,6 |
| 3 | — | — | — | 46,5 | 52,1 | 43,8 | 54,5 | 31,2 | 47,2 | 48,6 | 44,8 | 62,2 |
| 4 | — | — | — | — | 42,4 | 62,5 | 41,7 | 32,3 | 58,3 | 46,5 | 51,4 | 57,6 |
| 5 | — | — | — | — | — | 41,7 | 62,2 | 55,9 | 30,6 | 62,8 | 52,1 | 67,4 |
| 6 | — | — | — | — | — | — | 40,3 | 61,8 | 44,4 | 42,0 | 56,2 | 52,8 |
| 7 | — | — | — | — | — | — | — | 26,4 | 71,5 | 60,8 | 43,1 | 46,5 |
| 8 | — | — | — | — | — | — | — | — | 57,6 | 74,7 | 74,7 | 76,4 |
| 9 | — | — | — | — | — | — | — | — | — | 27,8 | 49,7 | 63,9 |
| 10 | — | — | — | — | — | — | — | — | — | — | 50,0 | 52,1 |
| 11 | — | — | — | — | — | — | — | — | — | — | — | 52,8 |
| 12 | — | — | — | — | — | — | — | — | — | — | — | — |
