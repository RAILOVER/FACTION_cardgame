export type Faction = "B" | "R" | "V";
export type Class = "Mage" | "Combattant" | "Maraudeur" | "Prêtre";
export type Race = "Humain" | "Nordique" | "Sylvain" | "Esprit" | "Jaguar" | "Serpentin";
export type Slot = "Arme" | "Armure" | "Bijou" | "Familier";
export type CardType = "Action" | "Objet" | "Familier" | "Sortilège" | "Théurgie";
export type Deck = { name: string; heroes: string[]; cards: string[] };
export type Hero = { name: string; faction: Faction; rarity: "base" | "ultra"; races: Race[]; classes: Class[]; amin: number; amax: number; def: number; spi: number; hp: number; ability?: string; order: string; orderTurns: [number, number]; flavor: string };
export type Effect = {
  kind: "attack" | "defense" | "spirit" | "foeAttack" | "foeDefense" | "foeSpirit" | "magic" | "direct" | "heal" | "healAlly" | "flank" | "strike" | "offering" | "draw" | "cancel" | "finishAttack" | "sleep" | "healLine" | "immunity" | "forge" | "lastingSpirit" | "healOnDraw";
  amount: number;
  when?: "initiative" | "defense" | "armed" | "armored" | "bonded" | "jeweled" | "foeEquipped" | "order" | "sequel" | "lowHP" | "highSpirit";
};
type Bonus = { attack?: number; defense?: number; spirit?: number };
export type Card = { name: string; faction: Faction | "N"; rarity: "base" | "common" | "rare" | "signature"; type: CardType; slot?: Slot; unique: boolean; zone: boolean; restriction?: Class; race?: Race; text: string; effects?: Effect[]; gear?: Bonus; sequel?: string; signature?: string;
  charges?: number; artisan?: boolean; attachAlly?: boolean; placeholder?: string };

export const factions: Record<Faction, { name: string; theme: string }> = {
  B: { name: "La Tour d’Ophir", theme: "Mages des livres vivants et des glyphes interdits." },
  R: { name: "Skald", theme: "Les clans des fjords de cendre forgent leurs serments dans le fer." },
  V: { name: "Xibalba", theme: "Les gardiens-jaguars veillent sur les passages du monde des esprits." },
};

type CardTraits = Partial<Omit<Card, "name" | "faction" | "rarity" | "type" | "text" | "effects">>;
const entry = (faction: Card["faction"], rarity: Card["rarity"], type: CardType, name: string, text: string, effects: Effect[], traits: CardTraits = {}): Card =>
  ({ name, faction, rarity, type, text, effects, unique: false, zone: false, ...traits });
const e = (kind: Effect["kind"], amount: number, when?: Effect["when"]): Effect => ({ kind, amount, when });
const signature = (hero: string, faction: Faction, type: CardType, name: string, text: string, effects: Effect[]) =>
  entry(faction, "signature", type, name, text, effects, { signature: hero, unique: true });
const headshotName = "Headshot";
export const maxForgeLevel = 3;
const base = (faction: Card["faction"], type: CardType, name: string, text: string, effects: Effect[], traits: CardTraits) =>
  entry(faction, "base", type, name, text, effects, traits);

export const heroes: Record<string, Hero> = {

  BP1: {"name":"Ilyr","faction":"B","rarity":"base","races":["Humain"],"classes":["Mage"],"amin":3,"amax":5,"def":2,"spi":2,"hp":13,"order":"Tours 1 et 4 : gagne 1 en Esprit.","orderTurns":[1,4],"flavor":"Chaque page qu’il tourne fait cliqueter une serrure de la Tour."},
  BP2: {"name":"Miren","faction":"B","rarity":"base","races":["Humain","Nordique"],"classes":["Mage","Combattant"],"amin":4,"amax":6,"def":2,"spi":2,"hp":13,"order":"Tours 2 et 5 : gagne 2 en Attaque.","orderTurns":[2,5],"flavor":"Elle restaure les grimoires que l’encre a commencé à dévorer."},
  BP3: {"name":"Oris","faction":"B","rarity":"base","races":["Sylvain"],"classes":["Mage","Prêtre"],"amin":3,"amax":5,"def":2,"spi":3,"hp":12,"ability":"En défense, gagne 1 en Défense au début du combat.","order":"Tours 3 et 6 : gagne 1 en Attaque.","orderTurns":[3,6],"flavor":"Il escorte les lecteurs jusque dans les étages qui n’existent pas encore."},
  BP4: {"name":"Sygil","faction":"B","rarity":"ultra","races":["Esprit"],"classes":["Mage"],"amin":4,"amax":5,"def":2,"spi":3,"hp":13,"order":"Tours 2 et 5 : son premier Sortilège offensif inflige 1 dégât magique de plus à l’adversaire du duel.","orderTurns":[2,5],"flavor":"Il écrit les signes à la pointe d’un orage enfermé dans une fiole."},
  BP5: {"name":"Veyra","faction":"B","rarity":"ultra","races":["Humain","Esprit"],"classes":["Mage","Combattant"],"amin":4,"amax":6,"def":3,"spi":1,"hp":13,"ability":"En défense, gagne 1 en Esprit au début du combat.","order":"Tours 3 et 6 : gagne 1 en Défense.","orderTurns":[3,6],"flavor":"Elle garde le livre qui prédit la mort de son lecteur."},
  BP6: {"name":"Aster","faction":"B","rarity":"ultra","races":["Sylvain","Esprit"],"classes":["Mage"],"amin":4,"amax":5,"def":2,"spi":2,"hp":13,"ability":"Peut enchaîner une Action après un Objet Artisan.","order":"Tours 1 et 4 : après les coups, se soigne de 2 PV si aucun de ses Sortilèges à dégâts magiques immédiats ne s’est résolu ce combat.","orderTurns":[1,4],"flavor":"Il écoute les livres rêver dans le silence des combles."},
  BP7: {"name":"Chudus","faction":"B","rarity":"ultra","races":["Humain"],"classes":["Mage"],"amin":3,"amax":4,"def":2,"spi":3,"hp":13,"ability":"Si Chadus est vivant au début du duel et que Chudus y enchaîne deux Sortilèges, piochez une carte après les coups.","order":"Tours 2 et 5 : gagne 1 en Esprit.","orderTurns":[2,5],"flavor":"Il a annoté le règlement des annotations. Deux fois."},
  BP8: {"name":"Chadus","faction":"B","rarity":"ultra","races":["Humain"],"classes":["Mage","Combattant"],"amin":4,"amax":6,"def":2,"spi":2,"hp":13,"order":"Tours 1 et 4 : gagne 1 en Attaque, ou 2 si Chudus est vivant au début du duel.","orderTurns":[1,4],"flavor":"Il appelle « improviser » le fait de suivre les notes de son frère sans les regarder."},
  RP1: {"name":"Hald","faction":"R","rarity":"base","races":["Humain","Nordique"],"classes":["Combattant"],"amin":4,"amax":6,"def":2,"spi":1,"hp":13,"ability":"Peut jouer une Action en Enchaînement après une Arme.","order":"Tours 1 et 4 : gagne 1 en Attaque.","orderTurns":[1,4],"flavor":"Il forge ses haches au-dessus du fjord où la montagne saigne."},
  RP2: {"name":"Jarly Kyrk","faction":"R","rarity":"base","races":["Nordique"],"classes":["Combattant"],"amin":4,"amax":6,"def":2,"spi":1,"hp":14,"ability":"Peut jouer une Action en Enchaînement après une Armure.","order":"Tours 2 et 5 : gagne 1 en Défense.","orderTurns":[2,5],"flavor":"Il promet de tenir le rempart. Pour le reste, il demande du café."},
  RP3: {"name":"Yrsa","faction":"R","rarity":"base","races":["Nordique"],"classes":["Maraudeur","Mage"],"amin":3,"amax":5,"def":2,"spi":1,"hp":13,"ability":"Gagne 1 en Attaque au début du combat contre un Mage.","order":"Tours 3 et 6 : gagne 1 en Esprit.","orderTurns":[3,6],"flavor":"Elle lit les chemins ouverts dans la cendre comme un corbeau lit le vent."},
  RP4: {"name":"Styr","faction":"R","rarity":"ultra","races":["Nordique","Esprit"],"classes":["Combattant"],"amin":5,"amax":7,"def":1,"spi":0,"hp":13,"ability":"Peut jouer une Action en Enchaînement après une Arme ou un Objet Artisan.","order":"Tours 3 et 6 : gagne 2 en Défense.","orderTurns":[3,6],"flavor":"On l’entend rire quand une rune de fureur mord sa peau."},
  RP5: {"name":"Runa","faction":"R","rarity":"ultra","races":["Humain","Nordique"],"classes":["Combattant","Prêtre"],"amin":4,"amax":5,"def":2,"spi":2,"hp":14,"ability":"Peut jouer une Action en Enchaînement après une Armure.","order":"Tours 1 et 4 : gagne 2 en Attaque.","orderTurns":[1,4],"flavor":"Elle sait graver la rune qui permet aux portes de tenir contre la mer."},
  RP6: {"name":"Ulfr","faction":"R","rarity":"ultra","races":["Nordique","Esprit"],"classes":["Maraudeur"],"amin":4,"amax":6,"def":2,"spi":2,"hp":12,"ability":"Gagne 1 en Attaque au début du combat contre un Prêtre.","order":"Tours 2 et 5 : gagne 1 en Défense.","orderTurns":[2,5],"flavor":"Aucun guetteur ne l’a vu entrer ; tous ont entendu son corbeau."},
  VP1: {"name":"Balam","faction":"V","rarity":"base","races":["Humain","Jaguar"],"classes":["Combattant","Maraudeur"],"amin":4,"amax":7,"def":2,"spi":1,"hp":13,"ability":"Peut jouer une Action en Enchaînement après un Familier.","order":"Tours 1 et 4 : gagne 1 en Défense.","orderTurns":[1,4],"flavor":"Un jaguar lui a prêté son regard pour une seule saison qui ne finit pas."},
  VP2: {"name":"Sak","faction":"V","rarity":"base","races":["Humain"],"classes":["Prêtre"],"amin":3,"amax":5,"def":2,"spi":2,"hp":13,"order":"Tours 2 et 5 : gagne 1 en Esprit.","orderTurns":[2,5],"flavor":"Il rend chaque nom offert au cénote à la famille qui l’a perdu."},
  VP3: {"name":"Ixïm","faction":"V","rarity":"base","races":["Sylvain"],"classes":["Mage"],"amin":4,"amax":5,"def":1,"spi":3,"hp":12,"order":"Tours 3 et 6 : gagne 2 en Défense.","orderTurns":[3,6],"flavor":"Il parle à la forêt par les graines qu’il sème au bord des portes."},
  VP4: {"name":"Kaan","faction":"V","rarity":"ultra","races":["Jaguar","Serpentin"],"classes":["Combattant"],"amin":5,"amax":7,"def":3,"spi":0,"hp":13,"ability":"Peut jouer une Action en Enchaînement après un Familier.","order":"Tours 2 et 5 : si sa frappe inflige au moins 1 dégât, inflige 1 dégât direct supplémentaire à sa cible.","orderTurns":[2,5],"flavor":"Les racines du kapok se replient à son passage comme devant un ancien."},
  VP5: {"name":"Chaak","faction":"V","rarity":"ultra","races":["Serpentin","Esprit"],"classes":["Prêtre"],"amin":3,"amax":4,"def":2,"spi":3,"hp":12,"order":"Tours 1 et 4 : sa première Théurgie de soin rend 1 PV de plus à la même cible.","orderTurns":[1,4],"flavor":"Elle appelle la pluie pour que les morts retrouvent l’odeur de la terre."},
  VP6: {"name":"Ek","faction":"V","rarity":"ultra","races":["Serpentin"],"classes":["Mage","Prêtre"],"amin":4,"amax":6,"def":2,"spi":1,"hp":13,"order":"Tours 3 et 6 : gagne 2 en Esprit.","orderTurns":[3,6],"flavor":"Il compte les étoiles qu’on ne voit que depuis le fond du cénote."},
  VP7: {"name":"Miloudi","faction":"V","rarity":"ultra","races":["Humain","Sylvain"],"classes":["Maraudeur","Prêtre"],"amin":4,"amax":5,"def":2,"spi":2,"hp":10,"order":"Tours 2 et 5 : l’adversaire du duel perd 1 en Attaque.","orderTurns":[2,5],"flavor":"Les esprits tendaient l’oreille. Il leur a tiré la langue."},
  VP8: {"name":"Arbre Zouza","faction":"V","rarity":"ultra","races":["Sylvain"],"classes":["Combattant","Prêtre"],"amin":4,"amax":5,"def":1,"spi":1,"hp":10,"order":"Tours 3 et 6 : regagne 1 PV après les coups.","orderTurns":[3,6],"flavor":"Il a du répondant, trois branches et toujours du jus frais."},
};

export const cards: Record<string, Card> = {
  N01: {"name":"Heurt","faction":"N","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Votre personnage gagne 2 en Attaque."},
  N02: {"name":"Parade","faction":"N","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Votre personnage gagne 2 en Défense."},
  N03: {"name":"Sang-froid","faction":"N","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Votre personnage gagne 2 en Esprit."},
  N04: {"name":"Baume gris","faction":"N","rarity":"base","type":"Objet","unique":false,"zone":false,"text":"Après les coups, votre personnage se soigne de 3 PV."},
  N05: {"name":"Dénouer","faction":"N","rarity":"base","type":"Action","unique":false,"zone":false,"text":"À l’engagement, choisissez un Objet ou un Familier attaché à l’adversaire du duel. Défaussez-le s’il est toujours attaché à la résolution."},
  N06: {"name":"Contrepas","faction":"N","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Votre personnage gagne 1 en Attaque. En défense, il gagne aussi 1 en Défense.","race":"Humain"},
  B01: {"name":"Sceau vif","faction":"B","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Inflige 5 dégâts magiques à l’adversaire du duel."},
  B02: {"name":"Folio brisé","faction":"B","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Inflige 6 dégâts magiques à l’adversaire du duel. Ne peut pas ouvrir un Enchaînement."},
  B03: {"name":"Encre froide","faction":"B","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Inflige 3 dégâts magiques à l’adversaire du duel, puis réduit son Attaque de 1."},
  B04: entry("B", "base", "Sortilège", "Aegide", "Votre personnage gagne 2 en Défense. En défense, il gagne aussi 1 en Esprit.", [e("defense", 2), e("spirit", 1, "defense")]),
  B05: entry("B", "base", "Sortilège", "Clair-signe", "Votre personnage gagne 2 en Esprit. S’il porte un Bijou, il gagne aussi 1 en Défense.", [e("spirit", 2), e("defense", 1, "jeweled")]),
  B06: {"name":"Monocle","faction":"B","rarity":"base","type":"Objet","slot":"Bijou","unique":false,"zone":false,"text":"Le porteur gagne 1 en Esprit dès la pose et le conserve tant qu’il porte ce Bijou."},
  B07: {"name":"Pluie d’encre","faction":"B","rarity":"base","type":"Sortilège","unique":true,"zone":true,"text":"Inflige 3 dégâts magiques à chaque adversaire vivant, y compris hors combat."},
  B08: {"name":"Compas d’or","faction":"B","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Votre personnage gagne 3 en Attaque si l’adversaire du duel a au moins 2 en Esprit à la résolution. Sinon, il gagne 1 en Attaque."},
  B09: {"name":"Glyphe pâle","faction":"N","rarity":"common","type":"Sortilège","unique":false,"zone":false,"text":"L’adversaire du duel perd 1 en Esprit et votre personnage gagne 1 en Esprit.","restriction":"Mage"},
  B10: {"name":"Biffure","faction":"N","rarity":"common","type":"Action","unique":false,"zone":false,"text":"L’adversaire du duel perd 2 en Attaque s’il porte un Objet ou un Familier à la résolution. Sinon, il perd 1 en Attaque.","restriction":"Maraudeur"},
  B11: {"name":"Page d’aube","faction":"B","rarity":"rare","type":"Sortilège","unique":true,"zone":false,"text":"À l’initiative, inflige 5 dégâts magiques à l’adversaire du duel. En défense, inflige 3 dégâts magiques à la place et donne 1 en Défense à votre personnage.","restriction":"Mage","race":"Esprit"},
  B12: {"name":"Lentille d’Ophir","faction":"B","rarity":"rare","type":"Objet","slot":"Bijou","unique":true,"zone":false,"text":"Après les coups, ce Bijou s’active et donne 1 en Défense à son porteur tant qu’il le porte. En défense, il lui donne aussi 1 en Esprit.","race":"Sylvain"},
  R01: {"name":"Hache de scorie","faction":"R","rarity":"base","type":"Objet","slot":"Arme","unique":false,"zone":false,"text":"Après les coups, cette Arme s’active et donne 2 en Attaque à son porteur tant qu’il la porte."},
  R02: {"name":"Broigne","faction":"R","rarity":"base","type":"Objet","slot":"Armure","unique":false,"zone":false,"restriction":"Combattant","text":"À la pose, votre personnage gagne 1 en Esprit pour ce combat, même si l’Armure est retirée. Après les coups, cette Armure s’active et donne 1 en Défense à son porteur tant qu’il la porte."},
  R03: {"name":"Marteau noir","faction":"R","rarity":"base","type":"Objet","slot":"Arme","unique":false,"zone":false,"restriction":"Combattant","text":"Après les coups, cette Arme s’active et donne 1 en Attaque et 1 en Défense à son porteur tant qu’il la porte."},
  R04: {"name":"Furie","faction":"R","rarity":"base","type":"Action","unique":false,"zone":false,"text":"À l’initiative, votre personnage gagne 3 en Attaque et perd 1 en Défense. En défense, il gagne 1 en Attaque."},
  R05: {"name":"Retour du fer","faction":"R","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Votre personnage gagne 1 en Défense. En défense, il gagne aussi 2 en Attaque."},
  R06: {"name":"Plume de corbeau","faction":"R","rarity":"base","type":"Objet","slot":"Bijou","unique":false,"zone":false,"text":"Dès la pose, le porteur gagne 1 en Attaque quand il défend, tant qu’il porte ce Bijou."},
  R07: {"name":"Entaille","faction":"R","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Votre personnage gagne 1 en Attaque. Après les coups, il inflige 1 dégât direct à l’adversaire du duel si sa frappe lui a infligé au moins 3 dégâts physiques."},
  R08: {"name":"Nœud de guerre","faction":"R","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Votre personnage gagne 2 en Esprit s’il porte une Armure à la résolution. Sinon, il gagne 2 en Défense."},
  R09: {"name":"Crochet de forge","faction":"N","rarity":"common","type":"Objet","slot":"Arme","unique":false,"zone":false,"text":"Après les coups, cette Arme s’active et donne 1 en Attaque à son porteur tant qu’il la porte. Lorsqu’il a l’initiative, elle lui donne aussi 1 en Défense.","restriction":"Combattant"},
  R10: entry("N", "common", "Action", "Chant de braise", "Votre personnage gagne 1 en Esprit. En défense, il gagne aussi 1 en Attaque.", [e("spirit", 1), e("attack", 1, "defense")], { race: "Humain" }),
  R11: {"name":"Pas du fjord","faction":"R","rarity":"rare","type":"Action","unique":true,"zone":false,"text":"Votre personnage gagne 2 en Attaque s’il porte une Arme à la résolution, même si elle n’est pas encore active. Sinon, il gagne 2 en Défense. Après les coups, il se soigne de 1 PV.","race":"Nordique"},
  R12: {"name":"Heaume runique","faction":"N","rarity":"rare","type":"Objet","slot":"Armure","unique":true,"zone":false,"text":"Après les coups, cette Armure s’active et donne 2 en Esprit à son porteur tant qu’il la porte.","restriction":"Combattant"},
  V01: {"name":"Coati gardien","faction":"V","rarity":"base","type":"Familier","slot":"Familier","unique":false,"zone":false,"text":"Après les coups, ce Familier s’active et donne 1 en Défense à son porteur tant qu’il lui est attaché."},
  V02: {"name":"Hibou du seuil","faction":"V","rarity":"base","type":"Familier","slot":"Familier","unique":false,"zone":false,"text":"Après les coups, ce Familier s’active et donne 1 en Esprit à son porteur tant qu’il lui est attaché."},
  V03: {"name":"Eau du cénote","faction":"V","rarity":"base","type":"Théurgie","unique":false,"zone":false,"text":"À l’engagement, choisissez votre personnage ou un allié vivant hors du duel. Après les coups, rendez 3 PV au personnage choisi."},
  V04: {"name":"Voix d’obsidienne","faction":"V","rarity":"base","type":"Théurgie","unique":false,"zone":false,"text":"Inflige 3 dégâts magiques à l’adversaire du duel."},
  V05: {"name":"Sève sacrée","faction":"V","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Inflige 4 dégâts magiques à l’adversaire du duel, puis réduit sa Défense de 1."},
  V06: {"name":"Peau de kapok","faction":"V","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Votre personnage gagne 2 en Défense. Après les coups, il se soigne de 1 PV."},
  V07: {"name":"Lianes","faction":"V","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Votre personnage gagne 1 en Attaque. Infligez aussi 1 dégât direct à un adversaire vivant hors du duel, choisi à l’engagement. S’il n’y en a pas, appliquez seulement le bonus d’Attaque."},
  V08: {"name":"Vœu de jade","faction":"V","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Votre personnage gagne 1 en Défense. Après les coups, il se soigne de 2 PV s’il porte toujours un Familier."},
  V09: {"name":"Souffle du dieu","faction":"N","rarity":"common","type":"Théurgie","unique":false,"zone":false,"text":"L’adversaire du duel perd 1 en Attaque et votre personnage gagne 1 en Esprit.","restriction":"Prêtre"},
  V10: {"name":"Lichen parlant","faction":"N","rarity":"common","type":"Sortilège","unique":false,"zone":false,"text":"Inflige 3 dégâts magiques à l’adversaire du duel. S’il est le seul adversaire vivant à la résolution, inflige 4 dégâts magiques à la place.","restriction":"Mage","race":"Sylvain"},
  V11: {"name":"Serpent-plume","faction":"V","rarity":"rare","type":"Familier","slot":"Familier","unique":true,"zone":false,"text":"Le Familier s’active après les coups. Au début de chaque combat suivant où il est toujours attaché et où son porteur est en défense, celui-ci gagne 1 en Défense et se soigne de 1 PV.","race":"Jaguar"},
  V12: {"name":"Veille du jaguar","faction":"V","rarity":"rare","type":"Action","unique":true,"zone":false,"text":"À l’initiative, votre personnage gagne 1 en Attaque. En défense, il gagne 1 en Défense. Après les coups, un allié vivant hors du duel choisi à l’engagement récupère 2 PV. S’il n’y en a pas, appliquez seulement le bonus.","race":"Jaguar"},

  N07: entry("N", "base", "Action", "Qui sème le vent…", "Votre personnage gagne 1 en Attaque. Vous pouvez enchaîner avec « …récolte la tempête ».", [e("attack", 1)], { sequel: "N08" }),
  N08: entry("N", "base", "Action", "…récolte la tempête", "Votre personnage gagne 1 en Défense. Si vous avez joué « Qui sème le vent… » en première carte et que votre frappe blesse l’adversaire du duel, infligez-lui 3 dégâts directs après les coups.", [e("defense", 1), e("strike", 3, "sequel")]),
  N09: entry("N", "base", "Action", "Rempart de fortune", "Votre personnage gagne 1 en Défense et 1 en Esprit.", [e("defense", 1), e("spirit", 1)]),
  N10: entry("N", "base", "Action", "Relève", "Votre personnage gagne 1 en Défense. Après les coups, soignez de 2 PV un allié hors du duel, choisi à l’engagement.", [e("defense", 1), e("healAlly", 2)], { race: "Humain" }),
  N11: entry("N", "base", "Action", "Défi loyal", "Votre personnage gagne 1 en Attaque, ou 3 si son Ordre est actif.", [e("attack", 1), e("attack", 2, "order")], { restriction: "Combattant" }),
  N12: entry("N", "base", "Objet", "Écu de voyage", "Après les coups, cette Armure s’active. Son porteur gagne 1 en Défense tant qu’il la porte.", [], { slot: "Armure", gear: { defense: 1 } }),
  N13: entry("N", "base", "Action", "Angle mort", "Votre personnage gagne 1 en Attaque. Si son adversaire porte un Objet ou un Familier, celui-ci perd 1 en Défense.", [e("attack", 1), e("foeDefense", -1, "foeEquipped")], { restriction: "Maraudeur" }),
  N14: entry("N", "common", "Théurgie", "Nom retrouvé", "Votre personnage gagne 1 en Esprit. Après les coups, il se soigne de 1 PV.", [e("spirit", 1), e("heal", 1)]),
  N15: entry("N", "common", "Objet", "Fil d’argent", "Après les coups, ce Bijou s’active. Son porteur gagne 1 en Esprit tant qu’il le porte.", [], { slot: "Bijou", gear: { spirit: 1 }, race: "Esprit" }),
  N16: entry("N", "rare", "Action", "Serment d’hospitalité", "Votre personnage gagne 1 en Défense. Si son Ordre est actif, il gagne aussi 2 en Esprit.", [e("defense", 1), e("spirit", 2, "order")], { race: "Nordique", unique: true }),

  B13: entry("B", "base", "Action", "Il ne faut pas juger un livre…", "Votre personnage gagne 1 en Esprit. Vous pouvez enchaîner avec « …à sa couverture ».", [e("spirit", 1)], { restriction: "Mage", sequel: "B14" }),
  B14: entry("B", "base", "Sortilège", "…à sa couverture", "Inflige 4 dégâts magiques à l’adversaire du duel, ou 6 si vous avez enchaîné ce sort après « Il ne faut pas juger un livre… ».", [e("magic", 4), e("magic", 2, "sequel")]),
  B15: entry("B", "base", "Sortilège", "Marge rouge", "L’adversaire du duel perd 1 en Esprit. Votre personnage gagne 1 en Défense.", [e("foeSpirit", -1), e("defense", 1)]),
  B16: entry("B", "base", "Sortilège", "Paragraphe clos", "Votre personnage gagne 1 en Esprit. En défense, il gagne aussi 1 en Défense et vous piochez une carte après les coups.", [e("spirit", 1), e("defense", 1, "defense"), e("draw", 1, "defense")]),
  B17: entry("B", "base", "Sortilège", "Glose d’acier", "Votre personnage gagne 1 en Attaque. S’il porte une Arme, il gagne aussi 1 en Défense.", [e("attack", 1), e("defense", 1, "armed")]),
  B18: entry("B", "base", "Objet", "Coupe-papier", "Après les coups, cette Arme s’active. Son porteur gagne 1 en Attaque et 1 en Esprit tant qu’il la porte.", [], { slot: "Arme", gear: { attack: 1, spirit: 1 }, restriction: "Combattant" }),
  B19: entry("B", "base", "Action", "Garde de l’index", "Votre personnage gagne 1 en Défense. Si son Ordre est actif, il gagne aussi 1 en Esprit.", [e("defense", 1), e("spirit", 1, "order")]),
  B20: entry("B", "common", "Sortilège", "Lecture à rebours", "L’adversaire du duel perd 1 en Attaque. Votre personnage gagne 1 en Esprit.", [e("foeAttack", -1), e("spirit", 1)]),
  B21: entry("B", "common", "Action", "Table des sceaux", "Votre personnage gagne 1 en Esprit. S’il porte une Armure, il gagne aussi 1 en Défense.", [e("spirit", 1), e("defense", 1, "armored")]),
  B22: entry("B", "rare", "Sortilège", "Dernier folio", "Inflige 4 dégâts magiques à l’adversaire du duel, ou 5 si l’Ordre de votre personnage est actif.", [e("magic", 4), e("magic", 1, "order")], { unique: true }),
  B23: signature("BP8", "B", "Sortilège", "Brutal Mog", "L’adversaire du duel perd 2 en Esprit. Chadus gagne 3 en Attaque.", [e("foeSpirit", -2), e("attack", 3)]),
  B24: signature("BP7", "B", "Sortilège", "Nothing ever happens", "Annule la première carte adverse de ce duel. Chudus gagne 1 en Défense.", [e("cancel", 1), e("defense", 1)]),

  R13: entry("R", "base", "Action", "Fer encore chaud", "Votre personnage gagne 1 en Attaque. S’il porte une Arme, il gagne 1 en Attaque supplémentaire.", [e("attack", 1), e("attack", 1, "armed")]),
  R14: entry("R", "base", "Action", "Brèche du fjord", "Votre personnage gagne 1 en Attaque. À l’initiative, l’adversaire du duel perd aussi 1 en Défense.", [e("attack", 1), e("foeDefense", -1, "initiative")]),
  R15: entry("R", "base", "Action", "Serment du rempart", "Votre personnage gagne 1 en Défense. S’il porte une Armure, il gagne aussi 1 en Esprit.", [e("defense", 1), e("spirit", 1, "armored")]),
  R16: entry("R", "base", "Objet", "Targe de basalte", "À la pose, votre personnage gagne 1 en Attaque s’il a l’initiative. Après les coups, l’Armure s’active et donne 1 en Défense à son porteur tant qu’il la porte.", [e("attack", 1, "initiative")], { slot: "Armure", gear: { defense: 1 } }),
  R17: entry("R", "base", "Action", "Rame brisée", "Votre personnage gagne 3 en Attaque et perd 1 en Défense.", [e("attack", 3), e("defense", -1)]),
  R18: entry("R", "base", "Objet", "Croc de lave", "Après les coups, cette Arme s’active. Son porteur gagne 1 en Esprit tant qu’il la porte.", [], { slot: "Arme", gear: { spirit: 1 } }),
  R19: entry("R", "base", "Action", "Dettes de sel", "L’adversaire du duel perd 1 en Attaque. Si l’Ordre de votre personnage est actif, il perd aussi 1 en Défense.", [e("foeAttack", -1), e("foeDefense", -1, "order")]),
  R20: entry("R", "common", "Action", "Fracas des rames", "Votre personnage gagne 1 en Attaque. Si l’adversaire porte un Objet ou un Familier, il perd 1 en Esprit.", [e("attack", 1), e("foeSpirit", -1, "foeEquipped")]),
  R21: entry("R", "common", "Action", "Morsure du gel", "Votre personnage gagne 1 en Défense. S’il porte une Arme, l’adversaire du duel perd aussi 1 en Attaque.", [e("defense", 1), e("foeAttack", -1, "armed")]),
  R22: entry("R", "rare", "Action", "Le prix du raid", "Votre personnage gagne 1 en Attaque, ou 3 s’il porte une Arme. S’il porte une Armure, il gagne aussi 1 en Défense.", [e("attack", 1), e("attack", 2, "armed"), e("defense", 1, "armored")], { unique: true }),

  V13: entry("V", "base", "Action", "Piste jumelle", "Votre personnage gagne 1 en Attaque. S’il porte un Familier, infligez aussi 2 dégâts directs à un adversaire hors du duel, choisi à l’engagement.", [e("attack", 1), e("flank", 2, "bonded")]),
  V14: entry("V", "base", "Action", "Veille de la portée", "Votre personnage gagne 1 en Défense. S’il porte un Familier, il gagne aussi 1 en Esprit.", [e("defense", 1), e("spirit", 1, "bonded")]),
  V15: entry("V", "base", "Familier", "Jaguar d’argile", "Après les coups, ce Familier s’active. Son porteur gagne 1 en Attaque tant qu’il lui est attaché.", [], { slot: "Familier", gear: { attack: 1 } }),
  V16: entry("V", "base", "Théurgie", "Rappel des noms", "Votre personnage gagne 1 en Esprit. Après les coups, soignez de 2 PV un allié hors du duel, choisi à l’engagement.", [e("spirit", 1), e("healAlly", 2)]),
  V17: entry("V", "base", "Théurgie", "Dette du seuil", "Votre personnage perd 2 PV sans donner de points à l’adversaire. Infligez 3 dégâts directs à l’adversaire du duel.", [e("offering", 2), e("direct", 3)]),
  V18: entry("V", "base", "Action", "Pas entre les rives", "Votre personnage gagne 1 en Défense. En défense, après les coups, il se soigne de 1 PV.", [e("defense", 1), e("heal", 1, "defense")]),
  V19: entry("V", "base", "Sortilège", "Sève du revers", "L’adversaire du duel perd 1 en Défense. Si votre personnage porte un Familier, il gagne aussi 1 en Esprit.", [e("foeDefense", -1), e("spirit", 1, "bonded")]),
  V20: entry("V", "common", "Théurgie", "Pluie de retour", "Votre personnage gagne 1 en Défense. Après les coups, il se soigne de 1 PV, ou de 2 si son Ordre est actif.", [e("defense", 1), e("heal", 1), e("heal", 1, "order")]),
  V21: entry("V", "common", "Action", "Fauve à l’affût", "Votre personnage gagne 1 en Attaque. S’il porte un Familier, l’adversaire du duel perd aussi 1 en Défense.", [e("attack", 1), e("foeDefense", -1, "bonded")]),
  V22: entry("V", "rare", "Théurgie", "Rançon d’obsidienne", "Votre personnage perd 2 PV sans donner de points à l’adversaire. Il gagne 1 en Défense. Après les coups, soignez de 4 PV un allié hors du duel, choisi à l’engagement.", [e("offering", 2), e("defense", 1), e("healAlly", 4)], { unique: true }),
  N17: entry("N", "rare", "Action", "Bone smashing", "Votre personnage gagne 2 en Attaque. Si sa frappe blesse, infligez aussi 1 dégât direct à l’adversaire du duel.", [e("attack", 2), e("strike", 1)], { unique: true }),
  R23: signature("RP2", "R", "Action", headshotName, "Jarly Kyrk gagne 2 en Attaque, ou 5 si l’adversaire a 4 PV ou moins au début du duel.", [e("finishAttack", 4)]),
  V23: entry("V", "common", "Théurgie", "LA FRESQUE", "Votre personnage gagne 1 en Défense. Après les coups, chacun de vos héros vivants récupère 1 PV.", [e("defense", 1), e("healLine", 1)]),
  V24: signature("VP7", "V", "Théurgie", "Le cousin", "Miloudi gagne 2 en Défense. Au prochain tour, l’adversaire du duel dort : s’il est choisi, il ne peut ni jouer de cartes ni frapper.", [e("defense", 2), e("sleep", 1)]),
  V25: signature("VP8", "V", "Théurgie", "Le jus", "Le jus d’orangeee donne 2 en Attaque à Arbre Zouza. Après les coups, il récupère 4 PV.", [e("attack", 2), e("heal", 4)]),
  B25: signature("BP1", "B", "Sortilège", "Dernière annotation", "Inflige 4 dégâts magiques à l’adversaire. Ilyr gagne 1 en Défense.", [e("magic", 4), e("defense", 1)]),
  B26: signature("BP2", "B", "Action", "Couture de cuivre", "Miren gagne 2 en Défense. Après les coups, elle récupère 2 PV.", [e("defense", 2), e("heal", 2)]),
  B27: signature("BP3", "B", "Sortilège", "La porte veille", "Oris gagne 2 en Défense et 1 en Esprit.", [e("defense", 2), e("spirit", 1)]),
  B28: signature("BP4", "B", "Sortilège", "Orage en bouteille", "Inflige 5 dégâts magiques à l’adversaire. Sygil gagne 1 en Esprit.", [e("magic", 5), e("spirit", 1)]),
  B29: signature("BP5", "B", "Action", "La garde du détail", "Veyra gagne 2 en Attaque et 1 en Défense.", [e("attack", 2), e("defense", 1)]),
  B30: signature("BP6", "B", "Sortilège", "Mise au point", "L’adversaire perd 1 en Défense. Aster gagne 2 en Attaque.", [e("foeDefense", -1), e("attack", 2)]),
  R24: signature("RP1", "R", "Action", "Dernier coup d’enclume", "Hald gagne 2 en Attaque, ou 3 s’il porte une Arme.", [e("attack", 2), e("attack", 1, "armed")]),
  R25: signature("RP3", "R", "Action", "Le corbeau d’abord", "Yrsa gagne 2 en Défense et 1 en Attaque.", [e("defense", 2), e("attack", 1)]),
  R26: signature("RP4", "R", "Action", "Poigne de braise", "Styr gagne 2 en Défense. L’adversaire perd 1 en Attaque.", [e("defense", 2), e("foeAttack", -1)]),
  R27: signature("RP5", "R", "Théurgie", "Charnière du monde", "Runa gagne 2 en Défense. Après les coups, elle récupère 1 PV, ou 3 si elle porte une Armure à la résolution.", [e("defense", 2), e("heal", 1), e("heal", 2, "armored")]),
  R28: signature("RP6", "R", "Action", "Pas de témoin", "Ulfr gagne 2 en Attaque. Au prochain tour, l’adversaire du duel ne peut ni jouer de cartes ni frapper s’il est choisi.", [e("attack", 2), e("sleep", 1)]),
  V26: signature("VP1", "V", "Action", "Regard du jaguar", "Balam gagne 3 en Attaque.", [e("attack", 3)]),
  V27: signature("VP2", "V", "Théurgie", "Rendre le nom", "Sak gagne 1 en Esprit. Après les coups, chacun de vos héros vivants récupère 1 PV.", [e("spirit", 1), e("healLine", 1)]),
  V28: signature("VP3", "V", "Sortilège", "Sous la canopée", "Ixïm gagne 2 en Esprit et récupère 2 PV après les coups.", [e("spirit", 2), e("heal", 2)]),
  V29: signature("VP4", "V", "Action", "Morsure du seuil", "Kaan gagne 2 en Attaque, ou 3 s’il porte un Familier.", [e("attack", 2), e("attack", 1, "bonded")]),
  V30: signature("VP5", "V", "Théurgie", "La pluie se souvient", "Chaak gagne 1 en Défense et récupère 3 PV après les coups.", [e("defense", 1), e("heal", 3)]),
  V31: signature("VP6", "V", "Théurgie", "La dernière étoile", "Inflige 4 dégâts magiques à l’adversaire. Ek gagne 1 en Attaque.", [e("magic", 4), e("attack", 1)]),
  B31: base("B", "Action", "Trait sans marge", "Dégâts directs : 1 à l’adversaire du duel, ou 2 si vous portez un Bijou.", [e("direct", 1), e("direct", 1, "jeweled")], { placeholder: "B03" }),
  B32: base("B", "Objet", "Lentille à facettes", "Bijou Artisan · +1 Esprit. 2 charges (−1 par duel du porteur). Aster peut ensuite jouer une Action.", [], { slot: "Bijou", artisan: true, gear: { spirit: 1 }, charges: 2, placeholder: "B12" }),
  B36: base("B", "Familier", "Lueur d’inventaire", "Attachez à un allié au choix : +1 Attaque, +1 Esprit. 1 charge : expire après le premier duel du porteur. Si Oris le porte et qu’Aster est vivant, Oris gagne aussi +1 Défense tant que le Familier est attaché.", [], { slot: "Familier", attachAlly: true, gear: { attack: 1, spirit: 1 }, charges: 1, placeholder: "B27" }),
  B37: base("B", "Sortilège", "Étude des hautes marges", "Votre personnage gagne +1 Esprit jusqu’à la fin de la partie.", [e("lastingSpirit", 1)], { restriction: "Mage", placeholder: "B15" }),
  B38: base("B", "Sortilège", "Déluge de signes", "Puissance magique : 4. Si votre personnage a au moins 4 Esprit, la puissance passe à 7.", [e("magic", 4), e("magic", 3, "highSpirit")], { restriction: "Mage", placeholder: "B28" }),
  B39: base("B", "Sortilège", "Page de réserve", "Votre personnage gagne +1 Esprit ce duel. Après les coups, piochez 1 carte. Si vous piochez au moins une carte à ce moment, il récupère 1 PV.", [e("spirit", 1), e("draw", 1), e("healOnDraw", 1)], { placeholder: "B20" }),
  R29: base("R", "Objet", "Hache de revers", "Arme · +1 Attaque. 2 charges : en perd une après chaque duel du porteur.", [], { slot: "Arme", gear: { attack: 1 }, charges: 2, placeholder: "R01" }),
  R30: base("R", "Objet", "Lame de forge", "Arme · +2 Attaque, +1 Défense. 1 charge : expire après le premier duel du porteur.", [], { slot: "Arme", gear: { attack: 2, defense: 1 }, charges: 1, placeholder: "R03" }),
  R34: base("R", "Action", "Ricochet de forge", "Dégâts directs : 1 à l’adversaire du duel, ou 2 avec une Arme. +1 Défense ce duel.", [e("direct", 1), e("direct", 1, "armed"), e("defense", 1)], { placeholder: "R16" }),
  R35: base("R", "Action", "Trempe de guerre", "Forge : l’Arme de votre personnage gagne un niveau (maximum 3), soit +1 Attaque par niveau tant qu’il la porte.", [e("forge", 1)], { placeholder: "R01" }),
  R36: base("R", "Action", "Furie des cicatrices", "Berserker : votre personnage perd 2 PV, puis gagne +3 Attaque ce duel.", [e("offering", 2), e("attack", 3)], { placeholder: "R04" }),
  R37: base("R", "Action", "Dernier rugissement", "Votre personnage gagne +1 Attaque. S’il a 5 PV ou moins à la résolution, infligez aussi 2 dégâts directs à l’adversaire du duel.", [e("attack", 1), e("direct", 2, "lowHP")], { placeholder: "R05" }),
  R38: base("R", "Objet", "Cuirasse de la houle", "Armure · +2 Défense, +1 Esprit. 1 charge : expire après le premier duel du porteur.", [], { slot: "Armure", gear: { defense: 2, spirit: 1 }, charges: 1, placeholder: "R02" }),
  V32: base("V", "Familier", "Phalène du seuil", "Familier · +1 Esprit. 2 charges : en perd une après chaque duel du porteur. Si Balam la porte et que Sak est vivant, Balam gagne aussi +1 Attaque tant que le Familier est attaché.", [], { slot: "Familier", gear: { spirit: 1 }, charges: 2, placeholder: "V11" }),
  V33: base("V", "Action", "Épine du passage", "Dégâts directs : 1 à l’adversaire du duel, ou 2 avec un Familier.", [e("direct", 1), e("direct", 1, "bonded")], { placeholder: "V07" }),
  V37: base("V", "Objet", "Croc de rive", "Arme · +1 Attaque, +1 Esprit. 1 charge : expire après le premier duel du porteur.", [], { slot: "Arme", gear: { attack: 1, spirit: 1 }, charges: 1, placeholder: "V29" }),
  V38: base("V", "Théurgie", "Voile de sève", "Immunité : jusqu’à la fin du duel, votre personnage ne subit plus de dégâts des cartes adverses. Après les coups, il récupère 1 PV.", [e("immunity", 1), e("heal", 1)], { placeholder: "V06" }),
  N18: base("N", "Action", "Poussière de verre", "Dégâts directs : 1 à l’adversaire du duel. +1 Esprit ce duel.", [e("direct", 1), e("spirit", 1)], { placeholder: "N03" }),
  N19: base("N", "Objet", "Cape de route", "Armure Artisan · +1 Défense, 2 charges (−1 par duel du porteur). Aster et Styr peuvent ensuite jouer une Action.", [], { slot: "Armure", artisan: true, gear: { defense: 1 }, charges: 2, placeholder: "N09" }),
  N20: entry("N", "common", "Objet", "Nécessaire des lisières", "Objet Artisan consommable. Votre personnage gagne 1 en Défense. Après les coups, piochez une carte.", [e("defense", 1), e("draw", 1)], { race: "Sylvain", artisan: true, placeholder: "B12" }),
  N21: entry("N", "common", "Action", "Dernière veille", "Votre personnage gagne 1 en Esprit. S’il a 5 PV ou moins à la résolution, il gagne aussi Immunité pour ce duel.", [e("spirit", 1), e("immunity", 1, "lowHP")], { placeholder: "N16" }),
};

export const deckLimit = (id: string) => heroes[id] || cards[id]?.unique ? 1 : 3;
export function cardTarget(id: string) {
  if (id === "N05") return "attachment";
  if (id === "V07" || cards[id].effects?.some(e => e.kind === "flank")) return "enemy";
  if (id === "V03" || id === "V12" || cards[id].attachAlly || cards[id].effects?.some(e => e.kind === "healAlly")) return "ally";
}
export const baseCollection: Record<string, number> = Object.fromEntries(
  Object.entries({ ...heroes, ...cards }).filter(([id, card]) => card.rarity === "base" || heroes[cards[id]?.signature ?? ""]?.rarity === "base")
    .map(([id]) => [id, deckLimit(id)]),
);

export function withBaseCollection(owned: Record<string, number>) {
  const collection = { ...owned, ...Object.fromEntries(Object.entries(baseCollection).map(([id, count]) => [id, Math.max(count, owned[id] ?? 0)])) };
  for (const [id, card] of Object.entries(cards)) if (card.signature) {
    if (collection[card.signature] > 0) collection[id] = 1;
    else delete collection[id];
  }
  return collection;
}
const starters = {
  B: ["B01", "B03", "B08", "B13", "B14", "B15", "N01", "N04", "N05", "N09"],
  R: ["R01", "R02", "R06", "R13", "R15", "N03", "N04", "N05", "N07", "N08"],
  V: ["V03", "V04", "V05", "V06", "V13", "V15", "V16", "N01", "N04", "N05"],
};
const starterSignatures = { B: ["B25", "N09"], R: ["R23", "R06"], V: ["V26", "N01"] };
export const starterDecks = (Object.keys(starters) as Faction[]).map((f) => {
  const [signature, replaces] = starterSignatures[f];
  return {
    name: factions[f].name, heroes: [1, 2, 3].map((n) => f + "P" + n),
    cards: starters[f].flatMap(id => [f === "V" && id === "N05" ? "V32" : id, id === replaces ? signature : id]),
  };
});

export function withDeckSignature(deck: Deck): Deck {
  if (deck.cards.length !== 20) return deck;
  const legacy = deck.cards.findIndex(id => cards[id]?.signature);
  if (legacy !== -1 && deck.heroes.includes(cards[deck.cards[legacy]].signature!)) return deck;
  const id = Object.keys(cards).find(id => cards[id].signature === deck.heroes[0]);
  if (!id) return deck;
  const list = [...deck.cards];
  list[legacy === -1 ? list.length - 1 : legacy] = id;
  return { ...deck, cards: list };
}

export function canUse(hero: Hero, card: Card) {
  return (card.faction === "N" || card.faction === hero.faction) &&
    (!card.signature || hero === heroes[card.signature]) &&
    (!card.restriction || hero.classes.includes(card.restriction)) &&
    (!card.race || hero.races.includes(card.race)) &&
    (card.type !== "Sortilège" || hero.classes.includes("Mage")) &&
    (card.type !== "Théurgie" || hero.classes.includes("Prêtre"));
}

export function validDeck(deck: unknown, owned: Record<string, number>): deck is Deck {
  if (!deck || typeof deck !== "object") return false;
  const { name, heroes: ids, cards: list } = deck as Partial<Deck>;
  if (typeof name !== "string" || !name.trim() || name.length > 40 ||
      !Array.isArray(ids) || ids.length !== 3 || new Set(ids).size !== 3 ||
      !Array.isArray(list) || list.length !== 20 ||
      !ids.every((id) => typeof id === "string" && Object.hasOwn(heroes, id) && owned[id] >= 1)) return false;
  const faction = heroes[ids[0]].faction;
  if (!ids.every((id) => heroes[id].faction === faction)) return false;
  const counts: Record<string, number> = {};
  let signatures = 0;
  return list.every((id) => {
    if (typeof id !== "string" || !Object.hasOwn(cards, id)) return false;
    if (cards[id].signature && ++signatures > 1) return false;
    counts[id] = (counts[id] ?? 0) + 1;
    return counts[id] <= deckLimit(id) && owned[id] >= counts[id] &&
      ids.some((heroId) => canUse(heroes[heroId], cards[id]));
  }) && signatures === 1;
}

export const boosterHeroPercent = 1;

export function drawBooster(owned: Record<string, number>, randomInt: (max: number) => number) {
  const roll = randomInt(10000);
  const ultraThreshold = 10000 - boosterHeroPercent * 100;
  const tier = roll < ultraThreshold - 2000 ? "common" : roll < ultraThreshold ? "rare" : "ultra";
  const pool = Object.entries({ ...heroes, ...cards }).filter(([, item]) => item.rarity === tier).map(([id]) => id);
  const missing = pool.filter((id) => (owned[id] ?? 0) < deckLimit(id));
  const choices = missing.length ? missing : pool;
  return choices[randomInt(choices.length)];
}
