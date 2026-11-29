# FACTION | Étude d’Eredan iTCG et conception de la bêta

**Statut :** proposition de règles et de cartes, pas une spécification d’Eredan ni une bêta déjà testée. Les valeurs FACTION sont un point de départ pour des parties de test. Les noms, textes et illustrations de production de FACTION seront originaux.

### Règles de FACTION : durée, Grimoire et stratégies

- Les bonus et malus d’Attaque, de Défense et d’Esprit expirent à la fin du **duel en cours**, sauf effet indiqué comme durable. L’Esprit explicitement permanent dure jusqu’à la fin de la partie. Les équipements et familiers restent attachés sans usure automatique, jusqu’à leur retrait, leur remplacement ou l’élimination du porteur. Les effets à durée indiquée ont un marqueur sous le héros : la Régénération et le Poison comptent ses prochains **duels**, Hypergamy compte les **tours de la partie**.
- Xibalba gagne du temps par le soin et les Familiers, puis rentabilise les coups adverses avec le Renvoi. Le Poison reste une option secondaire. Miloudi appelle un Familier s’il ne subit pas de dégâts de frappe ; la Régénération d’Arbre Zouza soigne également les alliés accompagnés. Ek dévie la crue du cénote pour protéger puis soigner sa ligne.
- Tant que Chadus vit, les cartes adverses ne peuvent pas cibler Chudus hors du duel. Chadus réserve 1 Esprit pour son prochain duel par carte piochée par Chudus (max. 3). Brutal Mog exige que Chudus vive ; Seethe est jouable par Chudus après la mort de Chadus. Hypergamy s’attache à Chadus jusqu’à la fin du tour suivant : la première carte de chaque héroïne adverse est annulée, Chadus gagne 1 Esprit permanent et Chudus pioche une carte après les coups s’il vit.
- Le Grimoire ouvre un deck existant ou demande une faction. À gauche, les marque-pages à emblème ouvrent les sections de la collection : huit cartes par double page, pagination et filtres. À droite : trois portraits, nom, répartition par type et Enchaînements, compteur, manques et liste compacte cliquable. FACTION n’a pas de coût en mana à afficher : le type occupe cette colonne. Le serveur continue de contrôler les restrictions, la possession et la composition.

### Lore de jeu

| Héros | Ce que raconte sa mécanique |
| --- | --- |
| Ilyr | Le greffier renouvelle son stock de feuillets à mesure que son procès s’épaissit. |
| Miren | La relieuse garde des pages en réserve ; chaque paire de feuillets récupérés lui apprend à stabiliser une nouvelle formule. |
| Oris | Le veilleur confie son lanternon à l’artisan Aster et devient redoutable sous sa lumière quand la garde s’éternise. |
| Sygil | Son orage en bouteille grossit à force d’accumuler des essais de laboratoire. |
| Veyra | Son carnet de vigie l’aide à rester concentrée face à l’assaut et à tirer les leçons du duel. |
| Aster | Le lunetier assemble ses talismans sur place, puis profite de l’ouverture pour agir. |
| Chudus | Il travaille dans l’ombre de Chadus, qui détourne l’attention. Quand son frère tombe, sa colère devient un savoir qui ne s’efface pas. |
| Chadus | L’improvisateur attire les regards et transforme les trouvailles de son frère en Esprit. Son Brutal Mog ne se joue pas sans lui. |
| Hald | Le maître de hache forge et attaque dans le même geste, avant que le fer ne refroidisse. |
| Jarly Kyrk | Le capitaine abrite son équipage derrière son écu cabossé, puis donne le signal de l’action. |
| Yrsa | La guetteuse au corbeau attend le mauvais appui pour frapper, surtout quand l’adversaire a l’initiative. |
| Styr | Son bras de fer sert d’étau : il peut retremper une lame sans interrompre sa manœuvre. |
| Runa | La graveuse donne d’abord une protection au clan, puis transforme la tenue du bouclier en occasion d’agir. |
| Ulfr | L’éclaireur de fumée choisit le premier angle d’approche avant de refermer la distance. |
| Balam | Le jaguar et son compagnon gardent la piste ensemble : l’un arrête la charge du regard, l’autre referme les plaies. |
| Sak | Le passeur garde le compte des absents ; ses rites ramènent des forces à ceux qui n’étaient pas dans le duel. |
| Ixïm | Il façonne des abris vivants et leur confie la sève qui ralentit les poursuivants. |
| Kaan | Il défend la porte avec sa bête : le rideau d’eau restitue les coups et couvre les blessés. |
| Chaak | La passeuse des pluies possède un rite pour empêcher les blessures avant de ramener ses compagnons à bon port. |
| Ek | L’astronome du cénote mesure remous et pressions avec sa règle d’obsidienne ; sa vanne renvoie la crue sans abandonner les siens. |
| Miloudi | Le gardien feint de s’assoupir pendant l’assaut ; dans le silence qui suit, les petits esprits répondent à son appel. |
| Arbre Zouza | Son jus cicatrise lentement ; les familiers transportent la sève de branche en branche jusqu’aux autres blessés. |

## 1. Eredan iTCG : comment le jeu fonctionne

### 1.1 Tour de jeu, de la ligne à la défausse

Le point déterminant : **le joueur à l’initiative choisit les deux personnages qui s’affrontent, mais les deux joueurs jouent des cartes et peuvent infliger des dégâts**. L’inclinaison empêche d’exploiter la même faiblesse à chaque tour. Le deck n’est pas un ensemble de personnages à invoquer : ils sont déjà visibles, trois par joueur, sur leur **ligne**. [R1–R3]

| Moment | Règle observée | Conséquence stratégique |
| --- | --- | --- |
| Préparation | Trois personnages et 20 à 50 autres cartes. Une guilde par deck en règle générale, avec exceptions Mercenaires, Courtisans et restrictions particulières. Trois exemplaires max d’une carte, versions évoluées comprises ; une seule si Unique. Chaque main commence à 5. | On construit d’abord un trio, puis on vérifie qui peut jouer chaque carte ; plus de cartes = moins de régularité mais plus d’endurance. |
| Initiative | Au départ, tirage entre cinq tickets par joueur, plus bonus éventuels. Ensuite alternance stricte ; le joueur actif est l’attaquant au sens des textes, le passif est le défenseur. | Une carte « Défenseur » ne veut pas dire que le personnage renonce à frapper. |
| Début de tour | Chaque côté dont tous les survivants sont inclinés les redresse. Chaque joueur pioche jusqu’à sa taille de main (5 par défaut, plafond documenté de 8 si modifiée). | Laisser un survivant implique qu’il pourra se redresser à chaque tour ; réduire le nombre de survivants change la rotation. |
| Appariement | L’actif sélectionne un survivant redressé de chaque ligne. Les bonus d’**Ordre** s’appliquent aux deux combattants si le numéro du tour correspond, puis les capacités pertinentes sont prises en compte. Le Codex distingue les capacités du personnage des déclencheurs des cartes déjà attachées, qui attendent la validation des choix. | L’actif peut déclencher son propre Ordre ou éviter celui d’en face ; l’adversaire peut forcer un mauvais duel. |
| Engagement | Chacun sélectionne normalement jusqu’à une carte, plus une seconde si la première ou la classe/capacité autorise cet **Enchaînement**. Il peut viser un type, une carte nommée ou ne pas restreindre le choix additionnel. Les deux validations précèdent la résolution ; le [Lexique](http://wiki.eredan.com/index.php?title=FR%3AITCG%3ALexique) précise que seul le premier Enchaînement compte. Une carte peut accorder un jeu supplémentaire par un effet distinct, comme [Sensoriality](https://blogus.eredan.com/index.php/en/Itcg/2015/09). | On engage une combinaison avant de connaître celle de l’autre. Ne pas dépenser une deuxième carte est parfois optimal. |
| Résolution en N | Déclencheurs « début du combat » des cartes déjà attachées (actif puis passif, ordre de pose selon le Codex), puis **A1 → B1 → A2 → B2** ; sauter les emplacements vides. Vérification des restrictions à la résolution selon le Codex. Une carte peut produire un effet immédiat, s’attacher dès ce moment ou différer l’activation. | Une protection B1 ne réduit pas rétroactivement A1, mais peut amortir A2. On peut enlever un objet déjà attaché ce tour avant son activation de fin. |
| Coups et fin du combat | Jet d’Attaque dans l’intervalle imprimé/modifié, puis soustraction de la Défense adverse. Le Codex décrit le coup de l’actif avant celui du passif et le contrôle des morts après les effets « fin de combat ». Les combattants reviennent inclinés sur leur ligne ; les inclinés vivants restent ciblables par les effets. | Un soin de fin de combat peut sauver un personnage ; les deux peuvent mourir au même combat. Le détail de l’ordre de tous les déclencheurs de fin est signalé comme incertain dans le Codex. |
| Défausse et fin de tour | Défausse volontaire d’autant de cartes que souhaité, obligatoire pour revenir à la taille prescrite si elle est dépassée. Le Codex distingue aussi « fin du tour », après défausse, avec un nouveau contrôle de mort/victoire si nécessaire. Le passif devient actif. | Défausser accélère l’accès aux réponses, mais épuise la pioche. « Fin de combat » n’est pas forcément « fin du tour ». |

**Victoire.** Éliminer les trois adversaires tout en gardant au moins un survivant. Si les deux lignes meurent, le score départage : dégâts infligés à l’adversaire + soins effectivement reçus par ses alliés selon le wiki ; les pertes de PV distinctes des dégâts n’entrent pas dans cette formule. Score identique : nul selon le Codex. Si on ne peut pas compléter sa main au début du tour, la défaite au deck attend la résolution de ce tour : il reste une chance d’éliminer l’adversaire. Abandon = forfait. Le document de règles ne tranche pas tous les cas d’attribution de dégâts ou de priorité des fins simultanées ; FACTION les fixe ci-dessous. Les textes de cartes priment sur la règle générale dans Eredan. [R1–R3]

### 1.2 Lire un personnage : stats, classes, races

- **PV** : réserve individuelle ; pas de barre de vie commune. **Attaque min/max** : 4–6 donne un jet parmi 4, 5, 6 ; contre Défense 3, un jet de 5 laisse 2 dégâts physiques. Un bonus d’Attaque +1 déplace les deux bornes ; des effets peuvent modifier une seule borne. **Esprit** : résistance magique à la place de la Défense ; un sort de 5 contre Esprit 2 fait 3 dégâts. Certains textes utilisent aussi l’Esprit du lanceur, mais ce n’est pas un bonus universel aux dégâts du sort. [R1, R4]
- **Ordre** : bonus imprimé associé à un ou plusieurs tours de la partie, non au nombre de sorties du personnage. « T2 et T5 : Attaque +1 » ne donne rien à T3. Une carte qui active expressément l’Ordre peut appliquer plusieurs effets imprimés selon le wiki. **Capacité spéciale** : texte indépendant de l’Ordre, par exemple une synergie avec un allié nommé vivant, une aura ou un déclencheur à la mort.
- **Guilde** = affiliation de deck et de jeu ; **caste** = sous-groupe ouvrant d’autres cartes ; **classe** = métier et permissions de jeu ; **race** = nature du personnage, autre filtre. Une restriction « Kotoba et Combattant » cumule les conditions ; « Combattant ou Maraudeur » autorise l’un ou l’autre. Les versions bi-classes ont des permissions multiples, sans cumuler automatiquement tous les bonus. [R1, R4]

| Classe | Ce qu’elle change dans le jeu historique |
| --- | --- |
| Combattant | Solide physiquement ; l’Enchaînement dépend souvent du sous-type d’objet indiqué sur sa carte, par exemple épée à une main ou lance. Ce n’est pas « tous les équipements » pour tous les guerriers. |
| Mage | Lance les Sortilèges et peut enchaîner deux sorts hors Zone ; un Mage pur qui lance un sort à dégâts magiques immédiats renonce à sa frappe normale. Un sort de soutien ne la supprime pas. Les variantes multiclassées peuvent frapper et lancer un sort offensif mais perdent souvent l’Enchaînement de Mage. La documentation Mage/Prêtre est datée et diverge sur certains détails ; ne pas lire cela comme une règle générique. |
| Maraudeur | Bonus d’Attaque +1 contre la classe indiquée sur le personnage ; accès à certaines Actions/armes. C’est une prime d’appariement plutôt qu’un bonus constant. |
| Prêtre | Accès aux Théurgies, peut enchaîner des Théurgies selon l’exemple de classe et conserve sa frappe physique même avec une Théurgie offensive. |
| Artisan | Peut choisir sur quel personnage attacher un objet lorsqu’il combat. La valeur est dans la préparation du prochain duel, pas seulement celui du porteur. |
| Berserker | La **Rage** est activée par des cartes et débloque un bonus propre au personnage ou à ses synergies, pas un +X générique. Exemple officiel : Yulven modifie l’accès à l’Enchaînement des Elfes de glace quand sa Rage est active. |
| Courtisan / classe inconnue | « Courtisan » est traité à part, surtout pour la multi-affiliation des personnages ; les trois doivent partager une guilde dans le cas décrit par la règle. « Inconnue » ne justifie pas d’inventer un effet de classe. |

**Races attestées :** Humain, Bête, Daïs, Démon, Elfe de glace, Elfine, Golem, Guémélite, Hom’Chaï, Non-mort, Solarian et race inconnue. Les races ne sont généralement pas des classes bis : elles conditionnent les cartes. Deux exceptions de base documentées : le Golem ignore certaines restrictions pour les Objets ; un Guémélite peut lancer les sorts de son élément sans pour autant gagner l’Enchaînement du Mage. [R1, R4, R5]

### 1.3 Familles de cartes, vocabulaire et maquette

| Famille | Usage et restrictions historiques |
| --- | --- |
| Personnage | Sur la ligne dès le départ, jamais pioché. Stats, restrictions, Ordre, passifs ; des versions évoluées historiques ont d’autres stats/effets. |
| Action | Technique, réaction ou soutien : dégâts, soins, protection, modificateurs, etc. Les Actions ne sont pas toutes universelles (p. ex. affiliation ou classe imposée) et peuvent avoir un effet différé ou attaché selon le texte. |
| Sortilège | Mage ou Guémélite compatible ; écoles notamment air, eau, feu, foudre, nature, terre, temps, mental, lumière, ombre, draconique, guerre et Néhant. Une carte **Zone** peut affecter plusieurs cibles et ne peut ni ouvrir ni suivre un Enchaînement. Les dégâts magiques passent par l’Esprit. |
| Objet | Arme à une ou deux mains, armure/bouclier, bijou, potion, parchemin, etc. Une arme et une armure normalement ; une seconde arme à une main peut être permise par l’**Ambidextrie** et le texte exact. Remplacer enlève l’ancien bonus. Beaucoup d’armes/armures durent et s’activent après le combat ; par défaut l’effet est immédiat, souvent le cas des bijoux. Potions/parchemins sont typiquement consommés. |
| Familier | Compagnon attaché ; un seul par porteur, le suivant remplace le précédent. Conditions d’accès selon la carte. |
| Théurgie | Réservée aux Prêtres ; sous-types Foi, Colère divine, Destin. Dégâts magiques contre Esprit, sans remplacer la frappe du Prêtre. |
| Extensions et cas historiques | Les Runes Cor/Nox/Yr de la Légion Runique sont des **ressources** gagnées et utilisées par certaines cartes ; l’annonce distingue aussi des cartes Rune liées à une mécanique historique d’évolution. La base cite des cartes d’Aventure et la maquette du wiki montre des cartes Destinée liées à l’XP. Je n’ai pas trouvé de preuve suffisante que « Lieu » soit une famille standard du duel, ni que les règles spéciales de tournoi (ex. Charge) soient des règles de base. |

**Mots déterminants :** *joué/non joué* peut désigner l’état incliné/redressé d’un personnage ; *attacher* crée un état sur le porteur et *permanent* n’est pas synonyme d’indestructible ; *temporaire* a une durée et *éphémère* se résout sans rester par défaut. *Immunité* ignore un type d’effet, y compris une carte bénéfique si elle tombe dans ce type. *Dégât direct* est distinct de *sort à dégâts directs* (ce dernier peut être magique et réduit par l’Esprit) et de *perte de PV* (hors score). *Unique* limite la construction ; *Enragé* active la Rage si elle n’est pas déjà active. Les cartes appelées/rappelées peuvent résoudre hors des deux emplacements habituels selon leur texte ; ne pas supposer qu’elles sont jouées de la main. [R1, R3–R5]

**Ce qu’on voit sur les scans.** Bandeau nom/couleur de guilde ; badges d’affiliation et de restrictions à gauche (classe/race, à compléter par le texte), numéro d’évolution en haut à droite quand applicable ; illustration centrale, texte d’effet et parfois narration en italique sous l’image. Les personnages affichent à droite, de haut en bas sur les références : Esprit (bleu), Attaque min/max (violet), Défense (bouclier), PV (cœur). Les objets remplacent ces stats par un sous-type et leurs restrictions/effets. Le symbole de série/rareté est en bas à gauche : blanc = commune, gris = peu commune, or = rare ; or sur maquette argent pour légendaire selon la FAQ, code rouge pour collector/exploit/mythique avec variantes de symbole et maquette. **Foil** n’est pas un taux de rareté distinct. Ne pas confondre couleur d’affiliation du bandeau et type de carte/rareté. [R4, R6]

### 1.4 Trois guildes, trois manières de gagner

Stats vérifiées sur les scans cités, de **cette version historique** uniquement ; notation **Attaque / Défense / Esprit / PV**. Les listes de deck des joueurs illustrent un archétype, elles ne prouvent pas la composition d’un produit officiel. [R6–R9]

| Guilde | Personnages et implications |
| --- | --- |
| **Envoyés de Noz’Dingard** (bleu) | **Pilkim v1** : 3–6 / 2 / 2 / 11 ; Esprit +1 T1, T5. Défend mieux contre la magie aux tours fixes mais son physique est secondaire. **Moîra la sorcelame v2** : 4–8 / 2 / 2 / 13, Combattant–Mage, caste Sorcelame ; Défense +2 si Églantyne est dans le trio et vivante, Défense +1 T3, T5. Peut servir de pivot physique contrairement au Mage pur. **Anryéna v2** : 4–6 / 2 / 2 / 12 ; bonus de Défense pour les autres Noz, Esprit +2 T3, T6. Ce trio d’exemples montre le rôle du blast, du duelliste hybride et du soutien d’équipe, pas une guilde avec trois copies du même Mage. |
| **Kotoba** (rouge) | **Iro le duelliste v4** : 7–9 / 3 / 1 / 13 ; ouvre un Enchaînement avec épée à une main, Attaque +1 si Gakyusha est vivant, Attaque et Défense +1 T1/T3/T5. **Seigneur impérial Gakyusha v4** : 6–10 / 4 / 1 / 13 ; même ouverture à l’épée, améliore l’Attaque des alliés Kotoba ; Attaque +1 T1/T5. **Asajiro** : le Codex décrit ses bonus d’Attaque/Défense pour les autres du trio impérial ; la liste du joueur utilise v4, sans établir laquelle des variantes v4 du catalogue est utilisée. La synergie peut donc commencer avant de poser le premier équipement. |
| **Cœur de Sève** (vert) | **Parlesprit v4** : 2–5 / 2 / 2 / 14 ; Esprit +2 T2/T4 ; sa mort inflige 1 dégât direct à chacun des adversaires. **Ancien Maïlandar v3** : 6–9 / 3 / 0 / 14 ; ouvre avec une lance, Attaque +1 T2/T5, ses alliés de guilde gagnent +2 Attaque quand il est mort. Le vert n’est pas qu’une guilde de soigneurs : sacrifier une pièce modifie les prochains duels. Le lore relie le groupe à l’Arbre-Monde, aux tribus Eltarites, aux chasseurs Elfines et à plusieurs peuples, pas à une troisième armée humaine en vert. |

- **Bleu : gagner en changeant l’axe de défense.** *Flèche incandescente* (5 dégâts magiques bruts dans l’exemple des règles), *Boule de feu*, *Éclairs* et *Reflets illusoires* apparaissent dans le starter d’inscription publié par un joueur en 2010. Sa liste est **Aez, Pilkim, Moîra + 20 cartes** : 11 Actions, un Fléau et huit Sortilèges (dont deux Flèches et deux Reflets). Le joueur bleu veut forcer le Kotoba à Esprit faible à encaisser des sorts, mais ne peut pas simplement enchaîner du blast contre un adversaire à fort Esprit. Les spécialisations draconiques et les profils de soutien du guide tactique évitent le mono-plan.
- **Rouge : investir pour mieux frapper au prochain passage du porteur.** Le *Katana v1* est permanent, actif après le combat, donne Attaque +2 et Défense +1, et permet d’enchaîner exactement *Wakizashi*. Ce dernier donne Attaque +2 et permet l’Ambidextrie avec certaines épées nommées. *Flammefer* fait croître l’Attaque avec les objets équipés. Une liste communautaire aligne Asajiro, Gakyusha et Iro avec Wakizashi/Flammefer, Randori et armes ; ce n’est pas le starter Kotoba. L’adversaire peut prendre de l’avance avant activation, choisir un autre porteur ou attaquer son Esprit.
- **Vert : tirer avantage de la composition et de toute la ligne.** *Bouclier Totémique* donne Esprit +2 après combat, immédiatement pour un Hom’Chaï. *Arc elfine v1* redistribue les dégâts physiques entre les adversaires en fin de combat. Le sort Unique *Nature vivante* varie par race : Attaque pour Hom’Chaï/Bête, magie liée à l’Esprit et à la diversité du trio pour Daïs, Défense liée à l’Esprit pour Guémélite. Le deck communautaire Mylad/Keï’zan/Parlesprit emploie notamment *Nature vivante*, *Poison* et *Esprit des bois* ; c’est une variante Mage/Courtisan, non le starter officiel. Le vert n’est donc pas simplement le bleu avec des feuilles : il combine chasse, totems, diversité du vivant, soutien et dégâts répartis/différés.

**Limite sur les starters.** La base du wiki liste Noz et Kotoba parmi les anciens starters, puis les trois guildes parmi les nouveaux starters du 16 août 2012. L’annonce officielle confirme le remplacement (3 → 8 produits, achat unique par deck). La composition intégrale de la gamme 2012, et celle du starter historique Kotoba, ne sont pas vérifiées ; on ne les remplace pas par des listes communautaires présentées comme officielles. [R6, R8, R9]

### 1.5 Direction artistique observée

1. **Illustration 2D fantasy stylisée, pas photoréaliste.** Contours dessinés, aplats saturés et ombres peintes par grandes masses, gestes théâtraux, mains/armures/accessoires légèrement exagérés. Un regard, un objet tenu ou un geste donne à lire le rôle. Maïlandar et Gakyusha sont identifiables de loin sans lire un chiffre.
2. **Figure en couleur séparée d’un fond peu contrasté.** Les portraits de référence utilisent un décor traité comme une vignette grisée ; les objets sont isolés sur texture parchemin et orientés en diagonale. Des scènes de sort sont plus saturées et dynamiques (par exemple les courbes de *Nature vivante*). La magie dessine des rubans ou des volumes translucides, pas des effets photoréalistes.
3. **Langage des factions.** Bleu : cobalt, violet et or, cristaux, plaques écailleuses et VFX lumineux ; rouge : laque vermillon, noir, or, banderoles et silhouettes martiales ; vert : bois et fibres, ocres et verts saturés, totems sculptés, feuilles et esprits. L’affiliation reste visible dans le bandeau et le badge, pas seulement dans le costume. Les références montrent plusieurs illustrateurs ; on transpose ces choix généraux sans reproduire leurs personnages, leurs compositions ou leurs emblèmes. [R6, R10]

### 1.6 Sources et niveau de preuve

- **R1** : [Règles FR](http://wiki.eredan.com/index.php?title=FR%3AITCG%3ARegles), [règles EN](http://wiki.eredan.com/index.php?title=The_Rules) (redressement explicite), [site officiel FR](https://itcg.eredan.com/fr) (page publique ; pas de partie jouée pour l’étude).
- **R2** : *Codex Atlanticus*, guide communautaire par étapes [début/paires](https://codexatlanticus-eredan.blogspot.com/2011/09/deroulement-du-tour-avance-partie-1.html), [engagement/résolution](https://codexatlanticus-eredan.blogspot.com/2011/09/deroulement-du-tour-avance-partie-2.html), [fin/score](https://codexatlanticus-eredan.blogspot.com/2011/09/deroulement-du-tour-avance-partie-3.html). Guide historique, non arbitre officiel.
- **R3** : [Lexique](http://wiki.eredan.com/index.php?title=FR%3AITCG%3ALexique), [effets permanents, temporaires et éphémères](https://codexatlanticus-eredan.blogspot.com/2011/09/permanent-temporaire-et-ephemere.html).
- **R4** : wiki [Personnage](http://wiki.eredan.com/index.php?title=FR%3AITCG%3ACartes%3APersonnage), [Attaque](http://wiki.eredan.com/index.php?title=FR%3AITCG%3ACartes%3AAttaque), [Classe](http://wiki.eredan.com/index.php?title=FR%3AITCG%3AClasse), [Sort](http://wiki.eredan.com/index.php?title=FR%3AITCG%3ACartes%3ASort), [Objet](http://wiki.eredan.com/index.php?title=FR%3AITCG%3ACartes%3AObjet), [FAQ](http://wiki.eredan.com/index.php?title=FR%3AITCG%3AFAQ).
- **R5** : annonces Feerik [Elfes de glace/Berserkers, 28/12/2011](https://blogus.eredan.com/index.php/2011/12), [Légion Runique, 18/04/2012](https://blogus.eredan.com/index.php/2012/04/18/469-the-runic-legion).
- **R6** : [Base FR](http://wiki.eredan.com/index.php?title=FR%3AITCG%3ABase_de_donn%C3%A9es_des_cartes), [visuels wiki](http://wiki.eredan.com/index.php?title=FR%3AITCG%3ACartes) ; inventaires et liens directs vers les scans Feerik pour [Noz](https://eredan-database.blogspot.com/2011/01/les-envoyes-de-nozdingard-toutes-les.html), [Kotoba](https://eredan-database.blogspot.com/2010/12/kotoba-toutes-les-cartes.html), [Cœur de Sève](https://eredan-database.blogspot.com/2010/12/coeur-de-seve-actions.html). Voir inventaire des six planches locales en note de recherche.
- **R7** : [Guide tactique communautaire](http://wiki.eredan.com/index.php?title=The_Tactical_Guide), wiki [catalogue Cœur de Sève](http://wiki.eredan.com/index.php?title=FR%3AITCG%3ALa_Coeur_de_S%C3%A8ve), [lore Cœur de Sève](http://wiki.eredan.com/index.php?title=FR%3AUnivers%3ACoeur_de_S%C3%A8ve).
- **R8** : listes de joueurs [Noz initial](https://eredan.forumactif.org/t300-deck-noz-initial), [Kotoba/Combattant](https://eredan.forumactif.org/t381-deck-kotoba-combattant), [Cœur de Sève Mage](https://eredan-database.blogspot.com/2011/08/presentation-dun-deck-coeur-de-seve_02.html).
- **R9** : [annonce officielle des nouveaux starters](https://blogus.eredan.com/index.php/2012/08/16/607-new-starters).
- **R10** : [aperçu de l’artbook Eredan](https://static.eredan.com/artbook/artworks_from_eredan_itcg-preview.pdf) et [portfolio Action d’Emmanuel Bouley](https://kahouetmb.myportfolio.com/eredan-itcg-action-cards). L’analyse visuelle ci-dessus se fonde sur les scans inspectés (13 cartes). Le wiki a été consulté via index web (accès HTTP direct 401), et la requête d’archive a expiré ; ses annexes non récupérées ne sont pas des sources vérifiées.

## 2. FACTION : proposition de bêta

### 2.1 Le périmètre jouable

| Faction | Identité et plan A | Faille et plan B |
| --- | --- | --- |
| **La Tour d’Ophir** · bleu | Mages gardiens du savoir. Cibler les adversaires à faible Esprit avec deux Sortilèges et exploiter les ouvertures de l’initiative. | Fragile en physique. Sorts de protection et bijoux pour tenir avant la frappe. |
| **Skald** · rouge | Clans nordiques des fjords volcaniques. Équiper une arme, l’enchaîner avec une Action, puis faire revenir le porteur prêt au bon moment. | Moins d’Esprit ; les armes aident dès leur pose, mais une cible à forte Défense ou un retrait d’équipement peut casser cette pression. |
| **Xibalba** · vert | Gardiens du seuil, liés aux esprits et aux bêtes de la jungle. Soutenir la ligne, menacer les bancs et choisir entre Armure, Familier et Théurgie. | Dégâts explosifs plus faibles ; multiplier les soins sans pression fait perdre au deck. Le Mage ou la Combattante forcent le duel pendant que le Prêtre tient la ligne. |

**La Tour d’Ophir.** La première salle est une bibliothèque ordinaire. Les suivantes poussent à chaque découverte, jusqu’à former une tour dont personne n’a vu le dernier étage. Les livres vivants qui y sont conservés déposent des glyphes sur les mains de leurs gardiens : ces signes sont à la fois des sorts et des clefs. Les mages patrouillent pour qu’aucun savoir ne sorte sans témoin, même quand le livre veut s’enfuir.

**Skald.** Sur les fjords de cendre, les clans parviennent à se reconnaître grâce aux chants que leurs skalds composent pour les vivants et les disparus. Les forges volcaniques trempent des haches runiques ; les corbeaux portent les serments d’un rivage à l’autre. Les berserkers du lore gravent leurs colères dans le fer pour ne pas les ramener au foyer (pas de classe Rage dans le catalogue bêta).

**Xibalba.** Une jungle de kapoks et d’avens cache des passages vers le monde des esprits. Au bord des cénotes, les chamans-jaguars marchent entre les deux rives ; les totems serpent-plume indiquent le chemin du retour. Les offrandes ne paient pas un péage : elles rappellent aux vivants les noms de ceux qui leur ont ouvert la voie. Le nom Xibalba vient du monde souterrain de la tradition maya k’iche’ ; la faction FACTION est une fiction et ses motifs mésoaméricains ne prétendent pas décrire une culture unique.

**132 cartes actives** : 15 héros (9 de base et 6 ultra-rares), 73 autres cartes de base, 29 cartes tirées en booster (17 courantes et 12 rares), et 15 signatures. Chudus et Chadus, Styr et Runa, Miloudi et Arbre Zouza sont les héros à débloquer. Les comptes reçoivent les 9 signatures des héros de base avec le socle ; chacune des 6 autres suit le déblocage de son héros. Les signatures ne font pas partie du tirage. Un deck personnalisé antérieur de 20 cartes sans signature remplace sa dernière carte par celle du premier héros.

**Construction.** Un deck = exactement trois personnages distincts de la même faction, plus exactement 20 cartes de pioche de cette faction ou neutres. 3 exemplaires maximum par ID et pas plus que le nombre détenu ; 1 pour une carte marquée Unique. Les 20 cartes comprennent exactement une signature, unique et jouable uniquement par son héros. Elle ne peut ouvrir que l’Enchaînement imprimé sur sa carte et ne peut jamais être jouée en deuxième carte. Chaque autre carte doit avoir au moins un utilisateur compatible parmi les trois. Pas de Mercenaires, de caste ni de multi-affiliation. Trois decks prêts à jouer sont fournis, un par faction. Pas de système de mana : l’appariement, les restrictions, l’Enchaînement et la fatigue font office de budget.

**Archives.** Sygil, Veyra, Aster, Ulfr, Kaan, Chaak, Ek et leurs signatures ne font plus partie du roster actif. Contrepas (N06), Écu de voyage (N12) et Serment d’hospitalité (N16) restent retirés. Les rôles de Monocle (B06), Furie (R04) et Eau du cénote (V03) sont repris par d’autres cartes ; eux aussi sont archivés. Les exemplaires acquis sont consultables dans « Archives possédées », mais ne peuvent plus être tirés ni ajoutés au Grimoire. Un deck touché par le changement de roster ou l’une des trois fusions conserve ses héros actifs et cartes compatibles ; le jeu le complète avec le starter de sa faction lorsque le résultat est valide. Les identifiants sont conservés pour les parties enregistrées.

**Nature, origine, faction et classe.** Un héros a une ou deux natures et une ou deux classes ; aucune n’est principale. La nature est indépendante de la faction. Nordique désigne l’origine des peuples des fjords de cendre et de leurs descendants, chez Skald ou à Ophir :

- **Humain** : mortels, présents dans les trois factions.
- **Sylvain** : êtres liés aux forêts et au bois vivant, à Ophir et Xibalba.
- **Esprit** : êtres du seuil ou incarnations de forces anciennes, dans les trois factions.
- **Jaguar** : lignées félines de Xibalba.
- **Serpentin** : descendants des serpents sacrés de Xibalba.

Les restrictions de race et de classe se cumulent sur **le même héros** : Lichen parlant est neutre et demande d’être à la fois Sylvain et Mage. Le second trait compte autant que le premier. Une carte neutre ignore l’affiliation, pas ses restrictions ; Chant de braise s’ouvre aux Humains des trois factions. Les Sortilèges exigent toujours Mage et les Théurgies toujours Prêtre. Le deck vérifie qu’au moins un héros remplit toutes les conditions ; au combat, c’est le héros engagé qui doit les remplir.

### 2.2 Règles de combat bêta

**Réglage du rythme.** Attaque minimale et maximale relevées de 1 ou 2 points selon le héros. Les passifs courts ou absents reçoivent généralement +2 ; les passifs cumulés ou conditionnels +1. Sak reçoit +2 pour compenser sa faible pression et son passif qui dépend de la perte d’un allié. Les tactiques des six héros de booster sont affichées dans le Passif ; celles qui dépendaient de leurs tours d’Ordre conservent ce déclenchement.

**Simulation des starters.** `npx --no-install tsx scripts/simulate-balance.ts --starters-only --starter-games=100`, graine 1729, 600 parties avant et après. Un tour résout un duel. Moyenne : **15,5 → 11,0 tours**, soit environ 29 % de moins. Taux de victoire : Ophir **51,0 → 48,3 %**, Skald **48,5 → 48,8 %**, Xibalba **50,5 → 53,0 %**. L’écart entre la première et la dernière faction passe de **2,5 à 4,7 points** ; ces chiffres ne valident pas les decks personnalisés ni le rythme ressenti par des joueurs.

**Collection de test.** Le serveur prête toutes les cartes et tous les héros jouables à hauteur de leur limite de deck. Les cartes archivées restent hors jeu. Les gains et exemplaires acquis restent stockés séparément ; `FACTION_UNLOCK_ALL_CARDS=0` retire le prêt sans migration Supabase.

1. **Préparer.** Les six personnages commencent vivants, à leurs PV max et redressés. Le serveur mélange les deux pioches indépendamment, tire l’initiative à 50/50 et démarre T1. L’initiative alterne ensuite ; aucune carte bêta ne modifie le tirage ou l’alternance.
2. **Début du tour.** Chaque côté redresse tous ses survivants si et seulement si aucun survivant de ce côté n’est redressé. Chacun complète sa main à 5 (y compris la main initiale de T1). Une pioche insuffisante marque la fatigue **pour ce tour**, les cartes restantes sont quand même piochées. Une pioche à zéro avec déjà 5 cartes en main ne déclenche rien.
3. **Choisir la paire.** L’actif choisit un personnage redressé vivant de chaque ligne ; pas de riposte par changement de cible. L’Ordre des deux personnages et les effets « début du combat » de leur fiche s’appliquent dans l’ordre actif puis passif. L’Ordre est public et n’agit que pour ce combat.
4. **Engager.** Chacun verrouille en secret 0 ou 1 carte plus éventuellement une seconde autorisée par la première. Le choix est définitif au verrouillage ; on ne voit ni les cartes ni leurs cibles ni leur nombre avant la révélation. Les cibles explicites sont choisies à l’engagement parmi les cibles légales, sauf choix automatique indiqué. Si plusieurs motifs d’Enchaînement s’appliquent, un seul emplacement bonus, avec une carte autorisée par au moins un motif. Une carte de Zone ne peut jamais être la seconde carte ; elle n’ouvre un Enchaînement que si elle imprime une condition dédiée. Classe, faction, possession en main et cibles sont contrôlées côté serveur. L’emplacement d’équipement peut être remplacé : il n’est pas une condition de légalité.
5. **Résoudre.** Une fois les deux choix verrouillés, déclencheurs de Familier/Objets déjà attachés « au début du combat », actif puis passif, plus anciens d’abord. Révélation, puis **A1 → B1 → A2 → B2** en ignorant les vides. Une carte ciblée sans cible légale à la résolution est défaussée sans effet, sans annuler la seconde carte déjà engagée. La plupart des effets sont immédiats et durent ce combat ; seuls les permanents et durées explicitement indiquées persistent. Les Objets et Familiers s’appliquent dès leur pose ; remplacer ou retirer une attache retire ses bonus immédiatement.
6. **Frapper.** Tirer l’Attaque physique entière uniforme entre ses deux bornes incluses, puis appliquer `max(0, jet − Défense adverse)`. Appliquer d’abord le coup du joueur actif, puis celui du passif, même si ce dernier n’a déjà plus de PV. Un sort offensif ne remplace pas la frappe de base. Un duelliste endormi ne frappe pas. La magie fait `max(0, puissance − Esprit de la cible)` ; les dégâts directs ne passent ni par la Défense ni par l’Esprit. Défense et Esprit minimum 0 ; un modificateur d’Attaque change les deux bornes, chacune bornée à 0. Les dégâts et les soins sont appliqués dans l’ordre du journal, pas rétroactivement.
7. **Clore le combat.** Appliquer les effets de fin de combat, actif puis passif : pour chaque joueur, d’abord l’effet de sa fiche de personnage, s’il existe, puis les effets des attaches et cartes jouées dans leur ordre de pose/résolution. Ne déclarer les morts qu’après ces effets : les PV peuvent devenir négatifs pendant la résolution, un soin peut les faire remonter au-dessus de 0 avant ce contrôle, sans jamais dépasser les PV max. À 0 ou moins le personnage meurt, ses attaches vont en défausse ; les morts sont hors cible. Incliner les combattants survivants. Les attaches des autres personnages restent en place.
8. **Victoire ou défausse.** Une seule ligne vivante gagne ; si les deux lignes sont éliminées, le score les départage. À la clôture du duel, la fatigue inflige au duelliste 1 dégât par carte manquante pour rejoindre 5 cartes lors de la pioche du début de tour. Sinon, chacun peut défausser autant de cartes qu’il veut (main max 5) et on passe au tour suivant, sans plafond de tours. Score = dégâts réellement retirés aux **PV positifs** adverses + PV positifs effectivement restaurés à ses alliés (de −2 à +1, le soin compte pour 1 ; pas de PV au-delà du maximum) ; égalité = nul. Abandon = victoire adverse. Pas de déclencheurs « fin de tour » séparés dans ce catalogue.

**Classes.** Un Mage peut enchaîner deux Sortilèges hors Zone, sauf si le texte du premier retire ce droit. Un Prêtre peut enchaîner deux Théurgies. Un Combattant n’enchaîne une Action après un équipement ou un Familier que si sa fiche le prévoit. Un Maraudeur gagne un bonus contre une classe adverse si sa fiche le prévoit ; une cible multiclasse compte si elle possède cette classe. Les permissions d’Enchaînement s’additionnent sans donner de troisième carte. Les permissions propres à la carte ou à la classe figurent sur la carte.

**Équipement.** Quatre emplacements indépendants par personnage : Arme, Armure, Bijou, Familier. Une nouvelle carte du même emplacement défausse et remplace l’ancienne. Les objets consommables n’occupent aucun emplacement. Les attaches s’activent dès la pose et ne s’usent pas. Une carte qui le précise peut être attachée à n’importe quel allié vivant, duelliste compris. Styr peut enchaîner une Action après un Objet Artisan. Sous le héros, les mini-cartes montrent les attaches et leur niveau de Forge ; au-delà de trois attaches, la pile « + » ouvre la liste complète. La carte funéraire remplace un héros éliminé.

**Exemple du N et du score.** À T2, le Mage bleu actif joue B01 puis B03 face à Hald, qui joue N03. B01, avec 3 Esprit chez le lanceur, inflige 6 contre Hald (1 Esprit) avant la protection. N03 donne Esprit +2 : B03 (puissance 3) inflige ensuite 0 et baisse l’Attaque rouge de 1. Ils frappent tous les deux ; Hald frappe avec son Attaque réduite. Chacun incline son survivant. Si la cible n’avait plus que 3 PV avant B01, le score bleu ne gagne que 3 points sur cette carte et elle peut encore jouer N03 ou être sauvée avant le contrôle de mort.

### 2.3 Catalogue historique : 22 personnages

**Lecture :** Attaque / Défense / Esprit / PV ; Ordre et capacités ne valent que pendant le combat sauf indication contraire. B = Tour d’Ophir, R = Skald, V = Xibalba. Les ultra rares ont une distribution de stats et un rôle différents, sans ligne complète de stats supérieure à leur équivalent de base.

| ID | Personnage | Acquisition | Nature (origine) | Classes | A / D / E / PV | Capacité et Ordre |
| --- | --- | --- | --- | --- | --- | --- |
| BP1 | Ilyr | Base | Humain | Mage | 3–5 / 2 / 2 / 13 | Tours 1 et 4 : gagne 1 en Esprit. *Chaque page qu’il tourne fait cliqueter une serrure de la Tour.* |
| BP2 | Miren | Base | Humain (Nordique) | Mage + Combattant | 4–6 / 2 / 2 / 13 | Tours 2 et 5 : gagne 2 en Attaque. *Elle restaure les grimoires que l’encre a commencé à dévorer.* |
| BP3 | Oris | Base | Sylvain | Mage + Prêtre | 3–5 / 2 / 3 / 12 | En défense, gagne 1 en Défense au début du combat. Tours 3 et 6 : gagne 1 en Attaque. *Il escorte les lecteurs jusque dans les étages qui n’existent pas encore.* |
| BP4 | Sygil | Booster | Esprit | Mage | 4–5 / 2 / 3 / 13 | Tours 2 et 5 : son premier Sortilège offensif inflige 1 dégât magique de plus à l’adversaire du duel. *Il écrit les signes à la pointe d’un orage enfermé dans une fiole.* |
| BP5 | Veyra | Booster | Humain + Esprit | Mage + Combattant | 4–6 / 3 / 1 / 13 | En défense, gagne 1 en Esprit au début du combat. Tours 3 et 6 : gagne 1 en Défense. *Elle garde le livre qui prédit la mort de son lecteur.* |
| BP6 | Aster | Booster | Sylvain + Esprit | Mage | 4–5 / 2 / 2 / 13 | Tours 1 et 4 : après les coups, se soigne de 2 PV si aucun de ses Sortilèges à dégâts magiques immédiats ne s’est résolu ce combat. *Il écoute les livres rêver dans le silence des combles.* |
| BP7 | Chudus | Booster | Humain | Mage | 3–4 / 0 / 4 / 13 | Ignoré : tant que Chadus vit, les cartes adverses ne peuvent pas cibler Chudus hors du duel. Tours 2 et 5 : gagne 1 en Esprit. *Il a annoté le règlement des annotations. Deux fois.* |
| BP8 | Chadus | Booster | Humain | Mage + Combattant | 4–5 / 1 / 3 / 13 | Il prend tout : chaque carte piochée par Chudus réserve 1 Esprit au prochain duel de Chadus (max. +3). Tours 1 et 4 : gagne 1 en Esprit. *Il appelle « improviser » le fait de suivre les notes de son frère sans les regarder.* |
| RP1 | Hald | Base | Humain (Nordique) | Combattant | 4–6 / 2 / 1 / 13 | Peut jouer une Action en Enchaînement après une Arme. Tours 1 et 4 : gagne 1 en Attaque. *Il forge ses haches au-dessus du fjord où la montagne saigne.* |
| RP2 | Jarly Kyrk | Base | Humain (Nordique) | Combattant | 4–6 / 2 / 1 / 14 | Peut jouer une Action en Enchaînement après une Armure. Tours 2 et 5 : gagne 1 en Défense. *Il promet de tenir le rempart. Pour le reste, il demande du café.* |
| RP3 | Yrsa | Base | Humain (Nordique) | Maraudeur + Mage | 3–5 / 2 / 1 / 13 | Gagne 1 en Attaque au début du combat contre un Mage. Tours 3 et 6 : gagne 1 en Esprit. *Elle lit les chemins ouverts dans la cendre comme un corbeau lit le vent.* |
| RP4 | Styr | Booster | Esprit (Nordique) | Combattant | 5–7 / 1 / 0 / 13 | Peut jouer une Action en Enchaînement après une Arme. Tours 3 et 6 : gagne 2 en Défense. *On l’entend rire quand une rune de fureur mord sa peau.* |
| RP5 | Runa | Booster | Humain (Nordique) | Combattant + Prêtre | 4–5 / 2 / 2 / 14 | Peut jouer une Action en Enchaînement après une Armure. Tours 1 et 4 : gagne 2 en Attaque. *Elle sait graver la rune qui permet aux portes de tenir contre la mer.* |
| RP6 | Ulfr | Booster | Esprit (Nordique) | Maraudeur | 4–6 / 2 / 2 / 12 | Gagne 1 en Attaque au début du combat contre un Prêtre. Tours 2 et 5 : gagne 1 en Défense. *Aucun guetteur ne l’a vu entrer ; tous ont entendu son corbeau.* |
| VP1 | Balam | Base | Humain + Jaguar | Combattant + Maraudeur | 4–7 / 2 / 1 / 13 | Peut jouer une Action en Enchaînement après un Familier. Tours 1 et 4 : gagne 1 en Défense. *Un jaguar lui a prêté son regard pour une seule saison qui ne finit pas.* |
| VP2 | Sak | Base | Humain | Prêtre | 2–4 / 4 / 2 / 15 | Tours 2 et 5 : gagne 1 en Esprit. *Il rend chaque nom offert au cénote à la famille qui l’a perdu.* |
| VP3 | Ixïm | Base | Sylvain | Mage | 4–5 / 1 / 3 / 12 | Tours 3 et 6 : gagne 2 en Défense. *Il parle à la forêt par les graines qu’il sème au bord des portes.* |
| VP4 | Kaan | Booster | Jaguar + Serpentin | Combattant | 5–7 / 3 / 0 / 13 | Peut jouer une Action en Enchaînement après un Familier. Tours 2 et 5 : si sa frappe inflige au moins 1 dégât, inflige 1 dégât direct supplémentaire à sa cible. *Les racines du kapok se replient à son passage comme devant un ancien.* |
| VP5 | Chaak | Booster | Serpentin + Esprit | Prêtre | 3–4 / 2 / 3 / 12 | Tours 1 et 4 : sa première Théurgie de soin rend 1 PV de plus à la même cible. *Elle appelle la pluie pour que les morts retrouvent l’odeur de la terre.* |
| VP6 | Ek | Booster | Serpentin | Mage + Prêtre | 4–6 / 2 / 1 / 13 | Tours 3 et 6 : gagne 2 en Esprit. *Il compte les étoiles qu’on ne voit que depuis le fond du cénote.* |
| VP7 | Miloudi | Booster | Humain + Sylvain | Maraudeur + Prêtre | 4–5 / 2 / 2 / 10 | Tours 2 et 5 : l’adversaire du duel perd 1 en Attaque. |
| VP8 | Arbre Zouza | Booster | Sylvain | Combattant + Prêtre | 4–5 / 1 / 1 / 10 | Tours 3 et 6 : regagne 1 PV après les coups. |

**Immunité et Soin.** L’Immunité bloque les dégâts des cartes adverses, directs ou magiques, à partir de sa résolution et jusqu’à la fin du duel. Elle ne bloque ni les frappes, ni la perte de PV volontaire, ni les malus statistiques. Le Soin est borné aux PV maximum du héros ; un héros déjà déclaré mort ne peut pas être soigné.

**Forge et Berserker.** La Forge améliore l’Arme déjà portée, ou celle engagée en première carte. Chaque niveau ajoute +1 Attaque, jusqu’à trois niveaux. Remplacer ou perdre l’Arme supprime ses niveaux. Un Berserker peut sacrifier ses propres PV sans donner de score à l’adversaire. Les cartes à seuil vérifient les PV au moment où elles se résolvent.

### 2.4 Catalogue de conception historique : 127 cartes de pioche

Les tableaux de conception ci-dessous sont conservés pour l’historique. Les listes de départ, les textes jouables et le statut actif ou archivé font foi dans [le catalogue](../src/lib/catalog.ts).

**Plans de jeu du socle.** Le starter Xibalba remplace un Dénouer par une Phalène du seuil. Le constructeur permet de mêler les autres nouvelles cartes du socle sans passer par les boosters.

| Faction · plan | Cartes qui préparent | Cartes qui en profitent |
| --- | --- | --- |
| Ophir · Esprit et grands sorts | B37 Étude des hautes marges améliore définitivement l’Esprit du duelliste ; B32 Lentille à facettes le renforce tant qu’elle reste équipée | B38 Déluge de signes passe de 4 à 7 de puissance à 4 Esprit ; B31 Trait sans marge profite du Bijou sans remplacer une frappe |
| Ophir · Pioche et tempo | B16 Paragraphe clos pioche en défense ; B39 Page de réserve augmente l’Esprit et pioche | B39 rend 1 PV si une carte a réellement été piochée ; Chudus avec Chadus récompense deux Sortilèges par une pioche supplémentaire |
| Skald · Atelier de forge | R29 Hache de revers dure deux duels ; R30 Lame de forge frappe fort dès sa pose | R35 Trempe de guerre récompense une Arme déjà forgée ou ouvre une Armure ; R34 Ricochet de forge passe à 2 dégâts directs sous Arme |
| Skald · Berserkers | R36 Furie des cicatrices échange 2 PV contre 3 Attaque ; R38 Cuirasse de la houle permet de tenir un duel de plus | R37 Dernier rugissement inflige 2 dégâts directs à 5 PV ou moins ; N21 Dernière veille protège alors des dégâts de cartes |
| Xibalba · Chasse liée | V32 Phalène du seuil ou V15 Jaguar d’argile avec Balam ou Kaan | V13 Piste jumelle blesse le duelliste et soigne le porteur ; V33 Épine du passage fait 2 dégâts directs avec un Familier |
| Xibalba · Rites de soin | V38 Voile de sève réduit le premier dégât de carte avant de soigner ; V16 Rappel des noms soigne le banc | V20 Pluie de retour bénéficie deux fois de l’Ordre de Chaak : l’une via son texte, l’autre via le premier soin de Chaak ; V23 LA FRESQUE soigne toute la ligne |

**Ponts neutres.** N19 ouvre une Action chez Aster ou Styr, par exemple N18 Poussière de verre pour ajouter un dégât direct et renforcer son Esprit. N20 Nécessaire des lisières, un Objet Artisan consommable avec pioche, est réservé aux Sylvains, dont Aster, Oris et Arbre Zouza. N21 Dernière veille s’ouvre à tous les héros, mais ne donne Immunité qu’à 5 PV ou moins. Les deux diptyques narratifs et les signatures conservent leurs conditions d’Enchaînement.

**Nouvelles cartes ordinaires.** N17 **Bone smashing** (Action neutre rare et unique) : Harca et son instrument comique représentent +2 en Attaque, puis 1 dégât direct si la frappe blesse. V23 **LA FRESQUE** (Théurgie Xibalba courante) reprend les poses du groupe pour symboliser une défense collective : +1 Défense au duelliste et +1 PV après les coups à chaque héros vivant.

**Syntaxe.** « Votre personnage » désigne votre combattant. Un allié hors combat est choisi à l’engagement, vivant et redressé ou incliné. « Après les coups » désigne la clôture du combat avant le contrôle des morts. Les modificateurs temporaires s’additionnent. La puissance magique est indiquée avant réduction. La colonne « Réservé à » indique les restrictions explicites en plus des règles du type de carte. Le préfixe d’un ID indique sa série d’origine, pas la faction d’une carte convertie en neutre.

Les 42 anciennes cartes conservent leurs IDs. Les chiffres des héros et les listes de départ sont rééquilibrés ; une carte garde ses restrictions de classe et de race même si elle est neutre.

| ID | Neutres de base (6) | Type | Réservé à | Effet |
| --- | --- | --- | --- | --- |
| N01 | Heurt | Action | — | Votre personnage gagne 2 en Attaque. |
| N02 | Parade | Action | — | Votre personnage gagne 2 en Défense. |
| N03 | Sang-froid | Action | — | Votre personnage gagne 2 en Esprit. |
| N04 | Baume gris | Objet consommable | — | Après les coups, votre personnage se soigne de 3 PV. |
| N05 | Dénouer | Action | — | À l’engagement, choisissez un Objet ou un Familier attaché à l’adversaire du duel. Défaussez-le s’il est toujours attaché à la résolution. |
| N06 | Contrepas | Action | Humain | Votre personnage gagne 1 en Attaque. En défense, il gagne aussi 1 en Défense. |

| ID | Série Ophir | Accès · type | Réservé à | Effet |
| --- | --- | --- | --- | --- |
| B01 | Sceau vif | Base · Sortilège | — | Inflige 5 dégâts magiques à l’adversaire du duel. |
| B02 | Folio brisé | Base · Sortilège | — | Inflige 6 dégâts magiques à l’adversaire du duel. Ne peut pas ouvrir un Enchaînement. |
| B03 | Encre froide | Base · Sortilège | — | Inflige 3 dégâts magiques à l’adversaire du duel, ou 6 s’il porte un Familier. Il perd 1 Attaque. |
| B04 | Aegide | Base · Sortilège | — | Votre personnage gagne 2 en Défense et, en défense, 1 en Esprit. |
| B05 | Clair-signe | Base · Sortilège | — | Votre personnage gagne 2 en Esprit et 1 en Défense sous Bijou. |
| B06 | Monocle | Base · Objet Bijou | — | Le porteur gagne 1 en Esprit dès la pose et le conserve tant qu’il porte ce Bijou. |
| B07 | Pluie d’encre | Base · Sortilège Zone · Unique | — | Inflige 3 dégâts magiques à chaque adversaire vivant, y compris hors combat. |
| B08 | Compas d’or | Base · Action | — | Votre personnage gagne 3 en Attaque si l’adversaire du duel a au moins 2 en Esprit à la résolution. Sinon, il gagne 1 en Attaque. |
| B09 | Glyphe pâle | Booster courant · Sortilège · Neutre | Mage | L’adversaire du duel perd 1 en Esprit et votre personnage gagne 1 en Esprit. |
| B10 | Biffure | Booster courant · Action · Neutre | Maraudeur | L’adversaire du duel perd 2 en Attaque s’il porte un Objet ou un Familier à la résolution. Sinon, il perd 1 en Attaque. |
| B11 | Page d’aube | Booster rare · Sortilège · Unique | Mage d’Ophir | À l’initiative, inflige 5 dégâts magiques à l’adversaire du duel. En défense, inflige 3 dégâts magiques à la place. |
| B12 | Lentille d’Ophir | Booster rare · Objet Bijou · Unique | Sylvain | Après les coups, ce Bijou s’active et donne 1 en Défense à son porteur tant qu’il le porte. En défense, il lui donne aussi 1 en Esprit. |

| ID | Série Skald | Accès · type | Réservé à | Effet |
| --- | --- | --- | --- | --- |
| R01 | Hache de scorie | Base · Objet Arme | — | Après les coups, cette Arme s’active et donne 2 en Attaque à son porteur tant qu’il la porte. |
| R02 | Broigne | Base · Objet Armure | Combattant | À la pose, votre personnage gagne 1 en Esprit pour ce combat, même si l’Armure est retirée. Après les coups, cette Armure s’active et donne 1 en Défense à son porteur tant qu’il la porte. |
| R03 | Marteau noir | Base · Objet Arme | Combattant | Après les coups, cette Arme s’active et donne 1 en Attaque et 1 en Défense à son porteur tant qu’il la porte. |
| R04 | Furie | Base · Action | — | À l’initiative, votre personnage gagne 3 en Attaque et perd 1 en Défense. En défense, il gagne 1 en Attaque. |
| R05 | Retour du fer | Base · Action | — | Votre personnage gagne 1 en Défense. En défense, il gagne aussi 2 en Attaque. |
| R06 | Plume de corbeau | Base · Objet Bijou | — | Dès la pose, le porteur gagne 1 en Attaque en défense tant qu’il porte ce Bijou. |
| R07 | Entaille | Base · Action | — | Votre personnage gagne 1 en Attaque. Après les coups, il inflige 1 dégât direct à l’adversaire du duel si sa frappe lui a infligé au moins 3 dégâts physiques. |
| R08 | Nœud de guerre | Base · Action | — | Votre personnage gagne 2 en Esprit s’il porte une Armure à la résolution. Sinon, il gagne 2 en Défense. |
| R09 | Crochet de forge | Booster courant · Objet Arme · Neutre | Combattant | Après les coups, cette Arme s’active et donne 1 en Attaque à son porteur tant qu’il la porte. Lorsqu’il a l’initiative, elle lui donne aussi 1 en Défense. |
| R10 | Chant de braise | Booster courant · Action · Neutre | Humain | Votre personnage gagne 1 en Esprit. En défense, il gagne aussi 1 en Attaque. |
| R11 | Pas du fjord | Booster rare · Action · Unique | Nordique | Votre personnage gagne 2 en Attaque s’il porte une Arme à la résolution, même si elle n’est pas encore active. Sinon, il gagne 2 en Défense. Après les coups, il se soigne de 1 PV. |
| R12 | Heaume runique | Booster rare · Objet Armure · Unique · Neutre | Combattant | Après les coups, cette Armure s’active et donne 2 en Esprit à son porteur tant qu’il la porte. |

| ID | Série Xibalba | Accès · type | Réservé à | Effet |
| --- | --- | --- | --- | --- |
| V01 | Coati gardien | Base · Familier | — | Après les coups, ce Familier s’active et donne 1 en Défense à son porteur tant qu’il lui est attaché. |
| V02 | Hibou du seuil | Base · Familier | — | Après les coups, ce Familier s’active et donne 1 en Esprit à son porteur tant qu’il lui est attaché. |
| V03 | Eau du cénote | Base · Théurgie | — | À l’engagement, choisissez votre personnage ou un allié vivant hors du duel. Après les coups, rendez 3 PV au personnage choisi. |
| V04 | Voix d’obsidienne | Base · Théurgie | — | Inflige 3 dégâts magiques à l’adversaire du duel. |
| V05 | Sève sacrée | Base · Sortilège | — | L’adversaire perd 1 Attaque. Avec un Familier, renvoyez jusqu’à 2 dégâts de sa frappe et pouvez enchaîner une Théurgie. |
| V06 | Peau de kapok | Base · Sortilège | — | Votre personnage gagne 1 en Défense. Après les coups, il se soigne de 1 PV. |
| V07 | Lianes | Base · Action | — | Votre personnage gagne 1 en Attaque. Infligez aussi 1 dégât direct à un adversaire vivant hors du duel, choisi à l’engagement. S’il n’y en a pas, appliquez seulement le bonus d’Attaque. |
| V08 | Vœu de jade | Base · Action | — | Votre personnage gagne 1 en Défense. Après les coups, il se soigne de 2 PV s’il porte toujours un Familier. |
| V09 | Souffle du dieu | Booster courant · Théurgie · Neutre | Prêtre | L’adversaire du duel perd 1 en Attaque et votre personnage gagne 1 en Esprit. |
| V10 | Lichen parlant | Booster courant · Sortilège · Neutre | Sylvain + Mage | Inflige 3 dégâts magiques à l’adversaire du duel. S’il est le seul adversaire vivant à la résolution, inflige 4 dégâts magiques à la place. |
| V11 | Serpent-plume | Booster rare · Familier · Unique | Jaguar | En défense, son porteur gagne 3 Défense ce duel. 1 charge (−1 par duel du porteur). |
| V12 | Veille du jaguar | Booster rare · Action · Unique | Jaguar | À l’initiative, gagnez 1 Attaque. En défense, gagnez 1 Défense. Protégez un allié hors du duel portant un Familier : il subit jusqu’à 2 dégâts de moins du prochain effet de carte ce duel. |

**Extension — 40 nouvelles cartes de pioche**

| ID | Carte | Accès · type | Réservé à | Effet |
| --- | --- | --- | --- | --- |
| N07 | Qui sème le vent… | Base · Action | — | Votre personnage gagne 1 en Attaque. Vous pouvez enchaîner avec « …récolte la tempête ». |
| N08 | …récolte la tempête | Base · Action | — | Votre personnage gagne 1 en Défense. Si vous avez joué « Qui sème le vent… » en première carte et que votre frappe blesse l’adversaire du duel, infligez-lui 3 dégâts directs après les coups. |
| N09 | Rempart de fortune | Base · Action | — | Votre personnage gagne 1 en Défense et 1 en Esprit. |
| N10 | Relève | Base · Action | Humain | Votre personnage gagne 1 en Défense. Après les coups, soignez de 2 PV un allié hors du duel, choisi à l’engagement. |
| N11 | Défi loyal | Base · Action | Combattant | Votre personnage gagne 1 en Attaque, ou 3 si son Ordre est actif. |
| N12 | Écu de voyage | Base · Objet / Armure | — | Après les coups, cette Armure s’active. Son porteur gagne 1 en Défense tant qu’il la porte. |
| N13 | Angle mort | Base · Action | Maraudeur | Votre personnage gagne 1 en Attaque. Si son adversaire porte un Objet ou un Familier, celui-ci perd 1 en Défense. |
| N14 | Nom retrouvé | Courante · Théurgie | — | Votre personnage gagne 1 en Esprit. Après les coups, il se soigne de 1 PV. |
| N15 | Fil d’argent | Courante · Objet / Bijou | Esprit | Après les coups, ce Bijou s’active. Son porteur gagne 1 en Esprit tant qu’il le porte. |
| N16 | Serment d’hospitalité | Rare · Action · Unique | Nordique | Votre personnage gagne 1 en Défense. Si son Ordre est actif, il gagne aussi 2 en Esprit. |
| B13 | Il ne faut pas juger un livre… | Base · Action | Mage | Votre personnage gagne 1 en Esprit. Vous pouvez enchaîner avec « …à sa couverture ». |
| B14 | …à sa couverture | Base · Sortilège | — | Inflige 4 dégâts magiques à l’adversaire du duel, ou 6 si vous avez enchaîné ce sort après « Il ne faut pas juger un livre… ». |
| B15 | Marge rouge | Base · Sortilège | — | L’adversaire du duel perd 1 en Esprit. Votre personnage gagne 1 en Défense. |
| B16 | Paragraphe clos | Base · Sortilège | — | Votre personnage gagne 1 en Esprit. En défense, il gagne aussi 1 en Défense et vous piochez une carte après les coups. |
| B17 | Glose d’acier | Base · Sortilège | — | Votre personnage gagne 1 en Attaque. S’il porte une Arme, il gagne aussi 1 en Défense. |
| B18 | Coupe-papier | Base · Objet / Arme | Combattant | Après les coups, cette Arme s’active. Son porteur gagne 1 en Attaque et 1 en Esprit tant qu’il la porte. |
| B19 | Garde de l’index | Base · Action | — | Votre personnage gagne 1 en Défense. Si son Ordre est actif, il gagne aussi 1 en Esprit. |
| B20 | Lecture à rebours | Courante · Sortilège | — | L’adversaire du duel perd 1 en Attaque. Votre personnage gagne 1 en Esprit. |
| B21 | Table des sceaux | Courante · Action | — | Votre personnage gagne 1 en Esprit. S’il porte une Armure, il gagne aussi 1 en Défense. |
| B22 | Dernier folio | Rare · Sortilège · Unique | — | Inflige 4 dégâts magiques à l’adversaire du duel, ou 5 si l’Ordre de votre personnage est actif. |
| B23 | Brutal Mog | Signature · Sortilège | Chadus | L’adversaire du duel perd 2 en Esprit. Chadus gagne 3 en Attaque. |
| R13 | Fer encore chaud | Base · Action | — | Votre personnage gagne 1 en Attaque. S’il porte une Arme, il gagne 1 en Attaque supplémentaire. |
| R14 | Brèche du fjord | Base · Action | — | Votre personnage gagne 1 en Attaque. À l’initiative, l’adversaire du duel perd aussi 1 en Défense. |
| R15 | Serment du rempart | Base · Action | — | Votre personnage gagne 1 en Défense. S’il porte une Armure, il gagne aussi 1 en Esprit. |
| R16 | Targe de basalte | Base · Objet / Armure | — | À la pose, votre personnage gagne 1 en Attaque s’il a l’initiative. Après les coups, l’Armure s’active et donne 1 en Défense à son porteur tant qu’il la porte. |
| R17 | Rame brisée | Base · Action | — | Votre personnage gagne 3 en Attaque et perd 1 en Défense. |
| R18 | Croc de lave | Base · Objet / Arme | — | Après les coups, cette Arme s’active. Son porteur gagne 1 en Esprit tant qu’il la porte. |
| R19 | Dettes de sel | Base · Action | — | L’adversaire du duel perd 1 en Attaque. Si l’Ordre de votre personnage est actif, il perd aussi 1 en Défense. |
| R20 | Fracas des rames | Courante · Action | — | Votre personnage gagne 1 en Attaque. Si l’adversaire porte un Objet ou un Familier, il perd 1 en Esprit. |
| R21 | Morsure du gel | Courante · Action | — | Votre personnage gagne 1 en Défense. S’il porte une Arme, l’adversaire du duel perd aussi 1 en Attaque. |
| R22 | Le prix du raid | Rare · Action · Unique | — | Votre personnage gagne 1 en Attaque, ou 3 s’il porte une Arme. S’il porte une Armure, il gagne aussi 1 en Défense. |
| V13 | Piste jumelle | Base · Action | — | Infligez 1 dégât direct. Avec un Familier, récupérez 1 PV après les coups. Enchaînement : Familier si vous en portez déjà un. |
| V14 | Veille de la portée | Base · Action | — | Votre personnage gagne 1 en Défense. S’il porte un Familier, il gagne aussi 1 en Esprit. |
| V15 | Jaguar d’argile | Base · Familier / Familier | — | Après les coups, ce Familier s’active. Son porteur gagne 1 en Attaque tant qu’il lui est attaché. |
| V16 | Rappel des noms | Base · Théurgie | — | Votre personnage gagne 1 en Esprit. Après les coups, soignez de 2 PV un allié hors du duel, choisi à l’engagement. |
| V17 | Dette du seuil | Base · Théurgie | — | Votre personnage perd 2 PV sans donner de points à l’adversaire. Infligez 3 dégâts directs à l’adversaire du duel. |
| V18 | Pas entre les rives | Base · Action | — | Votre personnage gagne 1 en Défense. En défense, après les coups, il se soigne de 1 PV. |
| V19 | Sève du revers | Base · Sortilège | — | Si vous portez un Familier à la fin du duel, gagnez 2 Attaque au début de votre prochain duel. Enchaînement : Familier. |
| V20 | Pluie de retour | Courante · Théurgie | — | Votre personnage gagne 1 en Défense. Après les coups, il se soigne de 1 PV, ou de 2 si son Ordre est actif. |
| V21 | Fauve à l’affût | Courante · Action | — | Renvoi : jusqu’à 2 dégâts. Si ce Renvoi blesse l’adversaire du duel, votre personnage récupère 1 PV. Enchaînement : Familier. |
| V22 | Rançon d’obsidienne | Rare · Théurgie · Unique | — | Votre personnage perd 2 PV sans donner de points à l’adversaire. Il gagne 1 en Défense. Après les coups, soignez de 4 PV un allié hors du duel, choisi à l’engagement. |

**Starters FACTION** : les trois héros de base de la faction et deux exemplaires de chacun des 10 IDs ci-dessous, sauf échanges indiqués.

| Starter | IDs affiliés | IDs neutres | Échanges |
| --- | --- | --- | --- |
| Ophir | B01, B03, B08, B13, B14, B15 | N01, N04, N05, N09 | N09 → B25 |
| Skald | R01, R02, R06, R13, R15 | N03, N04, N05, N07, N08 | R06 → R23 |
| Xibalba | V03, V04, V05, V06, V13, V15, V16 | N01, N04, N05 | N01 → V26 ; un N05 → V32 |

**Archétypes jouables.** Les starters incarnent un plan ; les trois variantes testées ne sont pas distribuées au compte. Les IDs de leurs 20 cartes figurent dans [la simulation](../scripts/simulate-balance.ts).

| Faction | Starter | Variante avec personnages de booster |
| --- | --- | --- |
| Ophir | **Grimoires vivants** : B13 protège l’Esprit, B14 mord ; Marge rouge ouvre une brèche, Encre froide réfrène les coups. | **Garde de l’archive** : Sygil accumule de l’Esprit avec Étude des hautes marges, puis lance Déluge de signes. Aster protège ses ressources avec la Lentille ; Veyra relie Coupe-papier et Glose d’acier. |
| Skald | **Serments de forge** : Hald investit dans la hache, Jarly Kyrk dans la broigne ; Fer encore chaud et Serment du rempart valorisent la relève, le diptyque de la tempête récompense une frappe. | **Raideurs du fjord** : Styr pose la Hache de revers puis l’améliore avec Trempe de guerre ; Runa et Ulfr protègent le porteur ou reprennent la ligne. **L’Équipage de Runa** est une liste de simulation (Hald, Runa et Yrsa), pas une nouvelle faction ni une carte. Elle teste les Berserkers et la Cuirasse de la houle. |
| Xibalba | **Passeurs du seuil** : Sak soigne la ligne, Ixïm protège sa sève, Balam ouvre Piste jumelle avec le Jaguar d’argile. | **Portée des jaguars** : Kaan ouvre ses Actions avec la Phalène du seuil ; Chaak renforce le Rappel des noms et Ek récupère après Dette du seuil avec Pluie de retour. Les Veilleurs du seuil ajoutent Voile de sève au plan de soins. |

**Passerelles neutres.** Les Humains de chaque faction peuvent jouer Relève. Les Combattants des trois factions exploitent Défi loyal sur leur Ordre ; les Maraudeurs de Skald et Xibalba visent les porteurs d’équipement avec Angle mort. Les Nordiques Miren et le trio Skald ont accès à Serment d’hospitalité ; Fil d’argent rapproche les héros Esprit des trois factions ; Lichen parlant reste un pont Sylvain + Mage entre Ophir et Xibalba. Ces plans n’autorisent pas un trio multifaction.

**Frères de la Tour.** Chudus n’est pas une cible adverse hors duel tant que Chadus vit. Sa pioche d’effet réserve à Chadus jusqu’à 3 Esprit pour son prochain duel. Brutal Mog exige Chudus en vie ; après la chute de Chadus, Seethe donne à Chudus 3 Esprit permanents. Hypergamy annule la première carte de chaque héroïne adverse dans sa fenêtre et transfère le bénéfice au duo.

**Mots-clés et logique du lore.** Les règles expriment les traditions de chaque faction : voir [la bible de lore](LORE_BIBLE.md). Les Enchaînements conditionnels vérifient leurs conditions avant l’engagement du duel. En cas de pioche épuisée, le duelliste subit 1 dégât par carte qui manque pour compléter sa main de cinq, après les soins. La partie ne s’arrête plus immédiatement à la fatigue.

**Signatures.** Chaque héros exprime le plan de sa faction : pioche et Esprit à Ophir, équipement et Berserker à Skald, soin et Familiers à Xibalba. Les [22 signatures sont comparées aux cartes ordinaires dans la revue](GAME_DESIGN_REVIEW.md#audit-des-22-signatures) ; les textes jouables sont dans le [catalogue](../src/lib/catalog.ts). Les animations se déclenchent sur la résolution serveur, pas sur la sélection ; une carte annulée ne lance ni animation ni son.

**Audio.** Les signatures B23 (Brutal Mog), B24 (Nothing ever happens), R23 (Headshot) et V25 (Le jus) utilisent des extraits de cinq secondes des fichiers fournis. Pour ajouter un autre son, placer le MP3 dans `public/sfx/<ID>.mp3` (par exemple `V24.mp3` pour « Le cousin »). Sans fichier ou si le navigateur bloque la lecture, l’animation reste muette.

**Séries.** Six séries de faction ont un bonus quand le premier volet est résolu ; chaque volet se joue aussi seul. Ophir : B13/B14 et B15/B16 ; Skald : R05/R36 et R14/R15 ; Xibalba : V08/V18 et V14/V20. Le diptyque neutre N07/N08 reste disponible.

**Barème de départ (repères, pas formule de victoire).** Un point vaut environ un PV évité/infligé, ou 1 point d’Attaque/Défense effectivement converti ; l’Esprit est contextuel, souvent nul contre un deck physique mais vaut jusqu’à 1 PV par sort intercepté. Action libre : environ 2 points instantanés ; plafond de 3 avec fenêtre d’Ordre, exposition ou coût d’une seconde carte. Soin : jusqu’à 3 PV sur cible blessée, plus étroit qu’un dégât direct ; les Offrandes retranchent le coût avant de compter le gain. Un Sortilège offensif typique a 4–5 de puissance avant Esprit et s’ajoute à la frappe ; une Théurgie offensive part plutôt à 3 de puissance. Un permanent donne usuellement 1–2 de stat mais paie l’exclusivité de l’emplacement et le risque de Dénouer ; la défense de banc demande de distribuer les ressources entre trois héros. Les diptyques coûtent deux cartes et un tirage précis, ou ne donnent qu’une moitié modeste. La rareté ne paie pas un avantage de puissance : les restrictions et les fenêtres le paient. Un deck vidant deux cartes par tour sans défausse est marqué fatigué à T9 ; à une carte par tour, T17.

**Fil narratif.** Les réserves d’Ophir sont attaquées par un clan à la recherche d’un registre de serments. Le raid tourne court, mais provoque l’incident de la tempête à un gué partagé avec Xibalba. Après la trêve, Runa et Veyra comparent leurs protections (B21), Sak soigne Jarly Kyrk (N04), et Ixïm transmet à Oris l’usage du lichen (V10). Chaque faction garde ses propres rites ; les cartes neutres montrent les gestes et objets que leurs voyageurs se transmettent. À la Tour, la scène de Chudus pris en flagrant délit de lecture légère montre aussi le quotidien des mages hors des raids. Les [149 briefs](art_briefs.json) distinguent casting, épisode et raccord éventuel.

**Simulation reproductible.** Voir la [revue et sa matrice sur trois graines](GAME_DESIGN_REVIEW.md#deuxième-passe--les-bots-anticipent-une-riposte). Les bots jouent avec le moteur réel, en tenant compte d’une riposte légale plausible sans connaître la main adverse. Un nul compte pour une demi-victoire. La cible de 45–55 % n’est pas encore robuste. Les listes de référence et les variantes mixtes servent aux simulations ; elles ne sont pas distribuées comme starters. Les résultats ne remplacent pas des duels humains.

### 2.5 Boosters : exactement une carte

| Tirage sur 10 000 | Probabilité par ouverture | Lot |
| --- | ---: | --- |
| 0–7 899 | 79 % | Une des 17 cartes courantes : B09/B10/B20/B21, R09/R10/R20/R21, V09/V10/V20/V21/V23, N14/N15/N20/N21. |
| 7 900–9 899 | 20 % | Une des 11 cartes rares : B11/B12/B22, R11/R12/R22, V11/V12/V22, N16/N17. |
| 9 900–9 999 | **1 %** | **Un personnage ultra rare** parmi les treize BP4–8, RP4–6, VP4–8. |

**Tirage :** 1 % pour obtenir *un* personnage ultra rare, toutes factions confondues, pas 1 % pour chacun. Après le tirage de catégorie, choisir uniformément dans ses IDs non complets s’il en reste : un ultra est obtenu une seule fois avant d’épuiser son lot, une autre carte jusqu’à sa limite en deck (3 ou 1 si Unique). Lot complet : tirer uniformément dans ce lot, ajouter une copie de collection excédentaire sans augmenter la limite de deck ; aucun reclassement du tirage, pas de craft de personnages ni de garantie cachée. Chaque ouverture donne toujours **une carte**. Tous les boosters bêta sont généraux et n’offrent pas les cartes de base.

**Ce que ce taux implique :** en moyenne 100 ouvertures pour le premier personnage ; à 100 ouvertures, environ 63,4 % de chances d’en avoir au moins un, et médiane de 69 ouvertures. Avant complétion, chaque ultra obtenu est nouveau : moyenne de 1 300 ouvertures pour les treize. La cadence est indépendante du taux.

**Économie.** Le premier match terminé de la journée donne 1 booster gratuit, victoire, nul ou défaite, en privé ou en « Combat ». Journée UTC pour la bêta. Chaque victoire, même privée, rapporte 5 épées. Une victoire **Perfect**, avec les trois héros encore en vie, en rapporte 10, sauf en cas d’abandon adverse : la victoire rapporte alors 5 épées, sans badge. Un booster coûte 20 épées. Une victoire au premier match donne les deux récompenses. Un match qui n’a jamais démarré ne compte pas ; un forfait après démarrage est un résultat. Chaque résultat et chaque ouverture sont traités une seule fois côté serveur. Aucun achat d’argent réel.

**Bilan.** Le plateau rejoue les cartes dans l’ordre de résolution, puis les frappes. La page de bilan montre côte à côte les deux duellistes, avec leur photo, leur pseudo, leur résultat et leur score animé (dégâts adverses et soins effectifs, calculés par le moteur). Elle fait également monter le compteur d’épées du joueur local, sans tableau de détail.

**Photo de profil.** Dans l’onglet Profil, un joueur peut choisir une photo JPEG, PNG ou WebP. Elle est recadrée au carré et affichée dans le hub, l’arène et le bilan. Sans photo personnelle, le portrait du premier héros du deck sert d’avatar.

### 2.6 Jeu en ligne : privé, « Combat », classement

- **Joueur.** Connexion Supabase Auth, profil avec pseudo public, collection, decks et historique. À la première création du profil, livraison du lot de base exactement une fois. Aucune donnée d’identification n’apparaît au classement.
- **Partie privée.** Créer un salon et copier un code ; un ami rejoint avec le code, chacun choisit et valide son deck. Démarrage à deux prêts ; un code pointe vers un seul salon actif et expire s’il n’est pas utilisé. La partie utilise exactement les mêmes règles de combat que la file.
- **Bouton « Combat ».** Entrer en file avec un deck valide, avec annulation tant que non apparié. Deux joueurs distincts compatibles suffisent : appariement du plus ancien avec le prochain disponible, sans MMR ni attente d’un troisième joueur. Le serveur crée un seul match et verrouille les deux listes pour ce match, pas le deck d’édition du joueur.
- **Partie à distance.** Site FACTION sur Vercel ; état durable et événements de synchronisation sur Supabase. Le serveur fait autorité pour légalité, mélange, jets et résultat. Les clients n’obtiennent que leur propre main, leurs propres choix verrouillés, les informations publiques et le journal révélé. Un rafraîchissement restaure cet état ; les délais serveur continuent. Proposition : 45 s pour choisir la paire (première paire légale selon ordre de la ligne à défaut), 45 s pour engager (passe), 20 s pour défausser (garde la main), puis forfait après trois phases expirées consécutives pour un joueur ; choix validé remet son compteur à zéro. Un n° de tour et de phase empêchent une commande rejouée ou tardive de changer le résultat. Aucun combat ne vit uniquement dans un processus web en mémoire.
- **Classement.** Toutes les victoires comptent : en « Combat », en partie privée ou par forfait après démarrage. Tri par victoires ; ex æquo partagent le rang. Un nul ou une défaite ne rapporte aucune victoire. Un résultat final ne peut incrémenter le total qu’une fois.

### 2.7 Brief des artworks IA

**Générateur.** Utiliser le même générateur d’images que pour les vidéos Ismatech, comme demandé, après identification/confirmation du workflow. Ne pas prétendre l’avoir utilisé à ce stade. Générer uniquement l’illustration, pas les textes, chiffres, icônes ou bordures ; la maquette FACTION est une couche UI séparée, avec un picto et un libellé par faction et type (pas seulement la couleur). En portrait, les stats, le type et l’Ordre restent lisibles à taille de jeu. Pas de badge de niveau.

**Briefs de production.** Dans [art_briefs.json](art_briefs.json), lire `brief` (anglais), `type`, `tone`, `size` et `safe_zone` ; `brief_fr` conserve le texte antérieur. Résoudre d’abord les héros de `cast` avec leur fiche `character_designs`, puis utiliser le même portrait FACTION approuvé dans les scènes. Garder visage, tenue, proportions et accessoires ; un changement de plan ne redessine pas le personnage.

**Cadrage.** Héros : master portrait 1024 × 1536, avec un fond peint désaturé, exporté en WebP 640 × 960. Laisser libres le bandeau du nom en haut, les races/classes et les règles en bas, et les gemmes à droite. Les deux grands duellistes reprennent la même image que leur carte, recadrée avec un masque progressif. Autres cartes : master paysage 1536 × 1024, action et réactions dans les 78 % centraux en largeur ; export WebP 744 × 600 (1,24:1) après retrait de 133 px de chaque côté.

- **Ophir, Ilyr** : bleu pétrole et cyan, silhouette à col haut, grimoire animé par un glyphe triangulaire ; étagères courbes perdues dans la brume de la Tour.
- **Skald, Jarly Kyrk** : vermillon, cuivre noirci et laine sombre, bouclier rond à bord martelé, corbeau sur un fjord volcanique ; armement et ornements originaux.
- **Xibalba, Balam** : verts froids, jade et obsidienne, masque stylisé de jaguar et cordons tressés ; végétation en contre-jour autour d’un cénote.
- **QA** : à 120 px, un héros se reconnaît à sa silhouette ; une autre carte se reconnaît à ce qui s’y passe. Seules des illustrations provenant de cartes Eredan iTCG attestées servent de références, jamais des visuels Arena, des portfolios ou l’artbook. Ne pas intégrer de référence ni reprendre ses costumes ou sa composition dans le jeu.

### 2.8 Décisions ouvertes avant production

1. **Feu vert combat** : garder 20 cartes fixes pour la bêta ou élargir après le premier test de fatigue ? Vérifier les délais via une soirée test.
2. **Économie** : surveiller l’inflation et les victoires arrangées en bêta ; toutes les parties continuent à compter. Confirmer le traitement des doublons, sans changer le taux personnage.
3. **Production artistique** : valider la palette et confirmer le générateur du workflow Ismatech avant la première planche de cohérence.

### Backlog post-bêta

Pistes à réévaluer quand de nouvelles factions arrivent : effets secrets, déclencheurs à la mort, double maniement, Rage à jetons et transformation, Aura auto-attachée au départ, fenêtres d’Enchaînement d’équipe, bonus proportionnel au nombre de cartes enchaînées, ciblage ou nouveaux bonus de classe/race, effets de défausse de la main, marques et corruptions, runes, glyphes et offrandes comme jetons de faction. Les restrictions de jeu et les passifs de classe déjà présents restent en place. Pas de mode boss.

### Note de recherche : scans locaux, ne pas publier

Les fichiers ci-dessous sont enregistrés sous `docs/research/refs/` sur la machine de travail pour comparer les cartes et leurs maquettes. Droits des ayants droit d’Eredan ; ne pas les ajouter à Git, les intégrer à la génération ni les inclure dans un déploiement (y compris un upload Vercel du répertoire de travail).

| Fichier local | Scan source Feerik |
| --- | --- |
| `eredan-pilkim.png` | [Pilkim v1](https://static.eredan.com/cards/web_big/fr/ZEOvG2pk.png) |
| `eredan-moira.png` | [Moîra v2](https://static.eredan.com/cards/web_big/fr/21COi6Ra.png) |
| `eredan-iro.png` | [Iro v4](https://static.eredan.com/cards/web_big/fr/cs19A84r.png) |
| `eredan-wakizashi.png` | [Wakizashi](https://static.eredan.com/cards/web_big/fr/62J7qYCU.png) |
| `eredan-parlesprit.png` | [Parlesprit v4](https://static.eredan.com/cards/web_big/fr/PKASEq3c.png) |
| `eredan-bouclier-totemique.png` | [Bouclier Totémique](https://static.eredan.com/cards/web_big/fr/Pt22Yoib.png) |
