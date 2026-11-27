# Revue game design de FACTION

Relecture critique du catalogue bêta (22 héros, 105 cartes hors signatures, 22 signatures). Cette revue est une analyse de conception et de simulations, pas un avis de testeur humain externe.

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

Les contrôles remontent zéro carte inutilisable sur l’intégralité du catalogue, sans supposer que chaque carte est optimale dans une liste donnée. Les termes « Rune », « Glyphe » et « Offrande » ne créent pas de jetons : l’Offrande est une perte immédiate de PV. Pas de secrets, de déclencheurs à la mort, de double maniement, de transformation ni de mode boss. Les 21 illustrations encore en attente gardent leurs briefs et visuels provisoires.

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
