export type Faction = "B" | "R" | "V";
export type Class = "Mage" | "Combattant" | "Maraudeur" | "Prêtre";
export type Race = "Humain" | "Sylvain" | "Esprit" | "Jaguar" | "Serpentin";
export type Slot = "Arme" | "Armure" | "Bijou" | "Familier";
export type CardType = "Action" | "Objet" | "Familier" | "Sortilège" | "Théurgie";
export type Deck = { name: string; heroes: string[]; cards: string[] };
export type Hero = { name: string; woman?: boolean; faction: Faction; rarity: "base" | "ultra"; races: Race[]; origin?: "Nordique"; classes: Class[]; amin: number; amax: number; def: number; spi: number; hp: number; ability?: string; order: string; orderTurns: number[]; flavor: string };
export type Effect = {
  kind: "attack" | "defense" | "spirit" | "foeAttack" | "foeDefense" | "foeSpirit" | "magic" | "direct" | "heal" | "healAlly" | "flank" | "strike" | "offering" | "draw" | "cancel" | "finishAttack" | "sleep" | "healLine" | "immunity" | "forge" | "lastingSpirit" | "healOnDraw" | "spiritOnDraw" | "spiritMagic" | "magicPerDraw" | "bloodDamage" | "bloodAttack" | "rally" | "regenerate" | "wither" | "poison" | "reflect" | "hypergamy" | "guardHeal" | "disarm" | "woundedLine" | "delayedDamage" | "healingFinish" | "tutorFamiliar" | "linkedRegen" | "prepareFamiliar" | "reflectHeal" | "shelter" | "shelterFamiliar" | "recoverFamiliar";
  amount: number;
  when?: "initiative" | "defense" | "armed" | "armored" | "fullyEquipped" | "bonded" | "jeweled" | "foeEquipped" | "foeBonded" | "order" | "sequel" | "lowHP" | "highSpirit" | "rehearsed" | "rehearsedHighSpirit" | "wounded" | "duo" | "unarmed" | "unarmored" | "loneFoe" | "solidStrike" | "bondedAtClosing" | "forged";
};
type Bonus = { attack?: number; defense?: number; spirit?: number };
export type Card = { name: string; faction: Faction | "N"; rarity: "base" | "common" | "rare" | "signature"; type: CardType; slot?: Slot; unique: boolean; zone: boolean; restriction?: Class; race?: Race; origin?: Hero["origin"]; text: string; effects?: Effect[]; gear?: Bonus; sequel?: string; signature?: string;
  artisan?: boolean; attachAlly?: boolean; chainTo?: (CardType | Slot)[]; standalone?: boolean; noChainStart?: boolean; banner?: Bonus; wielders?: string[]
  chainWhen?: "readTwo" | "readThree" | "jeweled" | "spiritFour" | "forgedTwo" | "lostFour" | "armed" | "lowHP" | "bonded" | "wounded";
  target?: "attachment"; targetSelf?: boolean; requiresTarget?: boolean;
  gearWhen?: Partial<Record<"initiative" | "defense" | "forged", Bonus & { heal?: number }>> };

export const factions: Record<Faction, { name: string; theme: string }> = {
  B: { name: "La Tour d’Ophir", theme: "Mages des livres vivants et des glyphes interdits." },
  R: { name: "Skald", theme: "Les clans des fjords de cendre forgent leurs serments dans le fer." },
  V: { name: "Xibalba", theme: "Les gardiens-jaguars veillent sur les passages du monde des esprits." },
};

type CardTraits = Partial<Omit<Card, "name" | "faction" | "rarity" | "type" | "text" | "effects">>;
const entry = (faction: Card["faction"], rarity: Card["rarity"], type: CardType, name: string, text: string, effects: Effect[], traits: CardTraits = {}): Card => {
  const canOpen = !traits.standalone && !traits.noChainStart && (!traits.zone || !!traits.chainWhen);
  const rules = canOpen ? [
    traits.chainTo?.length && !/enchaînement/i.test(text) && `Enchaînement : ${traits.chainTo.join(" ou ")}.`,
    !traits.chainWhen && traits.banner && !traits.chainTo?.includes("Action") && "Enchaînement : Action avec Yrsa.",
    !traits.chainWhen && !traits.signature && traits.artisan && "Enchaînement : Action avec Aster ou Styr.",
    !traits.chainWhen && !traits.signature && traits.slot && !traits.chainTo?.includes("Action") && {
      Arme: "Enchaînement : Action avec Hald ou Styr.", Armure: "Enchaînement : Action avec Jarly Kyrk ou Runa.",
      Familier: "Enchaînement : Action avec Balam ou Kaan.", Bijou: "",
    }[traits.slot],
    !traits.chainWhen && !traits.signature && type === "Sortilège" && !traits.chainTo?.includes(type) && "Enchaînement : Sortilège avec un Mage.",
    !traits.chainWhen && !traits.signature && type === "Théurgie" && !traits.chainTo?.includes(type) && "Enchaînement : Théurgie avec un Prêtre.",
  ].filter(Boolean) : [];
  return { name, faction, rarity, type, text: [text, ...rules].join(" "), effects, unique: false, zone: false, ...traits };
};
const e = (kind: Effect["kind"], amount: number, when?: Effect["when"]): Effect => ({ kind, amount, when });
const signature = (hero: string, faction: Faction, type: CardType, name: string, text: string, effects: Effect[], traits: CardTraits = {}) =>
  entry(faction, "signature", type, name, text, effects, { ...traits, signature: hero, unique: true });
const headshotName = "Headshot";
export const maxForgeLevel = 3;
const base = (faction: Card["faction"], type: CardType, name: string, text: string, effects: Effect[], traits: CardTraits = {}) =>
  entry(faction, "base", type, name, text, effects, traits);

export const heroes: Record<string, Hero> = {

  BP1: {"name":"Ilyr","faction":"B","rarity":"base","races":["Humain"],"classes":["Mage"],"amin":4,"amax":6,"def":1,"spi":3,"hp":13,"order":"Tours 1 et 4 : gagne 1 en Esprit.","orderTurns":[1,4],"flavor":"Chaque page qu’il tourne fait cliqueter une serrure de la Tour.","ability":"Dès que vous avez pioché au moins 2 cartes d’effet, Ilyr a 1 Esprit de plus. Ne se cumule pas avec son Ordre."},
  BP2: {"woman":true,"name":"Miren","faction":"B","rarity":"base","races":["Humain"],"origin":"Nordique","classes":["Mage","Combattant"],"amin":5,"amax":6,"def":1,"spi":3,"hp":12,"order":"Tours 2 et 5 : piochez 1 carte après les coups.","orderTurns":[2,5],"flavor":"Elle restaure les grimoires que l’encre a commencé à dévorer.","ability":"Quand Miren est en duel, chaque deuxième carte d’effet piochée lui donne 1 Esprit jusqu’à la fin de la partie."},
  BP3: {"name":"Oris","faction":"B","rarity":"base","races":["Sylvain"],"classes":["Mage","Prêtre"],"amin":5,"amax":6,"def":1,"spi":4,"hp":13,"ability":"À partir du tour 3, piochez 1 carte après les coups quand Oris défend.","order":"Tours 3 et 6 : gagne 1 Esprit.","orderTurns":[3,6],"flavor":"Il escorte les lecteurs jusque dans les étages qui n’existent pas encore."},
  BP4: {"name":"Sygil","faction":"B","rarity":"ultra","races":["Esprit"],"classes":["Mage"],"amin":5,"amax":6,"def":0,"spi":4,"hp":12,"order":"Tours 2 et 5 : son premier Sortilège offensif inflige 1 dégât magique de plus à l’adversaire du duel.","orderTurns":[2,5],"flavor":"Il écrit les signes à la pointe d’un orage enfermé dans une fiole."},
  BP5: {"woman":true,"name":"Veyra","faction":"B","rarity":"ultra","races":["Humain","Esprit"],"classes":["Mage","Combattant"],"amin":6,"amax":7,"def":1,"spi":2,"hp":13,"ability":"En défense, gagne 1 en Esprit au début du combat.","order":"Tours 3 et 6 : gagne 1 Esprit si elle porte un Bijou.","orderTurns":[3,6],"flavor":"Elle garde le livre qui prédit la mort de son lecteur."},
  BP6: {"name":"Aster","faction":"B","rarity":"ultra","races":["Sylvain","Esprit"],"classes":["Mage"],"amin":5,"amax":6,"def":1,"spi":3,"hp":12,"ability":"Peut enchaîner une Action après un Objet Artisan.","order":"Tours 1 et 4 : s’il porte un Bijou actif après les coups, piochez 1 carte.","orderTurns":[1,4],"flavor":"Il écoute les livres rêver dans le silence des combles."},
  BP7: {"name":"Chudus","faction":"B","rarity":"ultra","races":["Humain"],"classes":["Mage"],"amin":4,"amax":5,"def":0,"spi":4,"hp":13,"ability":"Ignoré : tant que Chadus vit, les cartes adverses ne peuvent pas cibler Chudus hors du duel.","order":"Tours 2 et 5 : gagne 1 en Esprit.","orderTurns":[2,5],"flavor":"Il a annoté le règlement des annotations. Deux fois."},
  BP8: {"name":"Chadus","faction":"B","rarity":"ultra","races":["Humain"],"classes":["Mage","Combattant"],"amin":5,"amax":6,"def":1,"spi":3,"hp":13,"ability":"Il prend tout : pour chaque carte piochée par Chudus, Chadus réserve +1 Esprit pour son prochain duel (max. +3).","order":"Tours 1 et 4 : gagne 1 Esprit.","orderTurns":[1,4],"flavor":"Il appelle « improviser » le fait de suivre les notes de son frère sans les regarder."},
  RP1: {"name":"Hald","faction":"R","rarity":"base","races":["Humain"],"origin":"Nordique","classes":["Combattant"],"amin":5,"amax":8,"def":2,"spi":1,"hp":14,"ability":"Peut jouer une Action en Enchaînement après une Arme.","order":"Tours 1 et 4 : gagne 1 en Attaque.","orderTurns":[1,4],"flavor":"Il forge ses haches au-dessus du fjord où la montagne saigne."},
  RP2: {"woman":false,"name":"Jarly Kyrk","faction":"R","rarity":"base","races":["Humain"],"origin":"Nordique","classes":["Combattant"],"amin":5,"amax":8,"def":2,"spi":2,"hp":14,"ability":"Peut jouer une Action en Enchaînement après une Armure.","order":"Tours 2 et 5 : gagne 1 en Défense.","orderTurns":[2,5],"flavor":"Il promet de tenir le rempart, même quand le dernier feu s’éteint."},
  RP3: {"woman":true,"name":"Yrsa","faction":"R","rarity":"base","races":["Humain"],"origin":"Nordique","classes":["Maraudeur","Mage"],"amin":3,"amax":5,"def":2,"spi":2,"hp":13,"ability":"Gagne 1 en Attaque au début du combat contre un Mage. Peut enchaîner une Action après une Bannière.","order":"Tours 3 et 6 : gagne 1 en Esprit.","orderTurns":[3,6],"flavor":"Elle lit les chemins ouverts dans la cendre comme un corbeau lit le vent."},
  RP4: {"name":"Styr","faction":"R","rarity":"ultra","races":["Esprit"],"origin":"Nordique","classes":["Combattant"],"amin":5,"amax":7,"def":1,"spi":0,"hp":13,"ability":"Peut jouer une Action en Enchaînement après une Arme ou un Objet Artisan.","order":"Tours 3 et 6 : gagne 2 en Défense.","orderTurns":[3,6],"flavor":"On l’entend rire quand une rune de fureur mord sa peau."},
  RP5: {"woman":true,"name":"Runa","faction":"R","rarity":"ultra","races":["Humain"],"origin":"Nordique","classes":["Combattant","Prêtre"],"amin":6,"amax":7,"def":2,"spi":2,"hp":13,"ability":"Peut jouer une Action en Enchaînement après une Armure.","order":"Tours 1 et 4 : gagne 1 Défense pour ce duel si elle porte une Armure.","orderTurns":[1,4],"flavor":"Elle sait graver la rune qui permet aux portes de tenir contre la mer."},
  RP6: {"name":"Ulfr","faction":"R","rarity":"ultra","races":["Esprit"],"origin":"Nordique","classes":["Maraudeur"],"amin":5,"amax":7,"def":2,"spi":2,"hp":12,"ability":"Gagne 1 en Attaque au début du combat contre un Prêtre.","order":"Tours 2 et 5 : gagne 1 en Défense.","orderTurns":[2,5],"flavor":"Aucun guetteur ne l’a vu entrer ; tous ont entendu son corbeau."},
  VP1: {"name":"Balam","faction":"V","rarity":"base","races":["Humain","Jaguar"],"classes":["Combattant","Maraudeur"],"amin":5,"amax":7,"def":4,"spi":0,"hp":15,"ability":"Peut jouer une Action en Enchaînement après un Familier.","order":"Tours 1 et 4 : gagne 1 en Défense.","orderTurns":[1,4],"flavor":"Un jaguar lui a prêté son regard pour une seule saison qui ne finit pas."},
  VP2: {"name":"Sak","faction":"V","rarity":"base","races":["Humain"],"classes":["Prêtre"],"amin":4,"amax":6,"def":4,"spi":2,"hp":15,"ability":"Si un autre allié meurt et que Sak n’a pas de Familier, Sak recueille celui de l’allié.","order":"Tours 2 et 5 : gagne 1 en Esprit.","orderTurns":[2,5],"flavor":"Il rend chaque nom offert au cénote à la famille qui l’a perdu."},
  VP3: {"name":"Ixïm","faction":"V","rarity":"base","races":["Sylvain"],"classes":["Mage"],"amin":4,"amax":5,"def":3,"spi":0,"hp":14,"ability":"Avec un Familier, gagne 1 Esprit et renvoie jusqu’à 1 dégât supplémentaire de la frappe adverse.","order":"Tours 3 et 6 : gagne 2 en Défense.","orderTurns":[3,6],"flavor":"Il parle à la forêt par les graines qu’il sème au bord des portes."},
  VP4: {"name":"Kaan","faction":"V","rarity":"ultra","races":["Jaguar","Serpentin"],"classes":["Combattant"],"amin":5,"amax":7,"def":3,"spi":0,"hp":15,"ability":"Peut jouer une Action en Enchaînement après un Familier.","order":"Tours 2 et 5 : si sa frappe inflige au moins 1 dégât, inflige 1 dégât direct supplémentaire à sa cible.","orderTurns":[2,5],"flavor":"Les racines du kapok se replient à son passage comme devant un ancien."},
  VP5: {"woman":true,"name":"Chaak","faction":"V","rarity":"ultra","races":["Serpentin","Esprit"],"classes":["Prêtre"],"amin":4,"amax":6,"def":2,"spi":3,"hp":15,"order":"Tours 1 et 4 : sa première Théurgie de soin rend 1 PV de plus à la même cible.","orderTurns":[1,4],"flavor":"Elle appelle la pluie pour que les morts retrouvent l’odeur de la terre."},
  VP6: {"name":"Ek","faction":"V","rarity":"ultra","races":["Serpentin"],"classes":["Mage","Prêtre"],"amin":4,"amax":6,"def":3,"spi":1,"hp":15,"order":"Tours 3 et 6 : gagne 2 en Esprit.","orderTurns":[3,6],"flavor":"Il lit les remous comme des constellations : une pierre bien placée peut changer le cours de toute une crue."},
  VP7: {"name":"Miloudi","faction":"V","rarity":"ultra","races":["Humain","Sylvain"],"classes":["Maraudeur","Prêtre"],"amin":4,"amax":5,"def":2,"spi":2,"hp":14,"order":"Tours 2 et 5 : l’adversaire du duel perd 1 en Attaque.","orderTurns":[2,5],"flavor":"Les esprits tendaient l’oreille. Il leur a tiré la langue.","ability":"Si la frappe adverse ne vous blesse pas, récupérez 1 PV et cherchez le premier Familier de votre pioche, s’il vous reste de la place en main."},
  VP8: {"name":"Arbre Zouza","faction":"V","rarity":"ultra","races":["Sylvain"],"classes":["Combattant","Prêtre"],"amin":3,"amax":5,"def":3,"spi":1,"hp":15,"ability":"Quand sa Régénération lui rend un PV, chacun de ses autres alliés vivants portant un Familier récupère 1 PV.","order":"Tours 2, 4 et 6 : reçoit Régénération 1 s’il vit, même hors du duel.","orderTurns":[2,4,6],"flavor":"Il a du répondant, trois branches et toujours du jus frais."},
};

export const cards: Record<string, Card> = {
  N01: entry("N", "base", "Action", "Heurt", "Gagnez 1 Attaque ce duel, et 1 de plus à l’initiative.", [e("attack", 1), e("attack", 1, "initiative")]),
  N02: entry("N", "base", "Action", "Parade", "Gagnez 2 Défense ce duel, et 1 de plus si l’adversaire porte un Objet ou un Familier.", [e("defense", 2), e("defense", 1, "foeEquipped")]),
  N03: entry("N", "base", "Action", "Sang-froid", "Gagnez 2 Esprit et perdez 1 Attaque ce duel.", [e("spirit", 2), e("attack", -1)]),
  N04: entry("N", "base", "Objet", "Baume gris", "Dès la pose, votre personnage se soigne de 3 PV.", [e("heal", 3)]),
  N05: entry("N", "base", "Action", "Dénouer", "À l’engagement, choisissez un Objet ou un Familier attaché à l’adversaire du duel. Défaussez-le s’il est toujours attaché à la résolution.", [e("disarm", 1)], { target: "attachment" }),
  N06: entry("N", "base", "Action", "Contrepas", "Votre personnage gagne 1 en Attaque. En défense, il gagne aussi 1 en Défense.", [e("attack", 1), e("defense", 1, "defense")], { race: "Humain" }),
  B01: entry("B", "base", "Sortilège", "Sceau vif", "Inflige des dégâts magiques (puissance : 4 + votre Esprit, avant réduction par l’Esprit adverse).", [e("magic", 4), e("spiritMagic", 1)]),
  B02: entry("B", "base", "Sortilège", "Folio brisé", "Inflige 6 dégâts magiques à l’adversaire du duel. Ne peut pas ouvrir un Enchaînement.", [e("magic", 6)], { noChainStart: true }),
  B03: entry("B", "base", "Sortilège", "Encre froide", "Inflige 3 dégâts magiques à l’adversaire du duel, ou 6 s’il porte un Familier. Il perd 1 Attaque.", [e("magic", 3), e("magic", 3, "foeBonded"), e("foeAttack", -1)]),
  B04: entry("B", "base", "Sortilège", "Table des matières", "Après les coups, piochez 2 cartes. Enchaînement : Sortilège.", [e("draw", 2)], { chainTo: ["Sortilège"] }),
  B05: entry("B", "base", "Sortilège", "Clair-signe", "Gagnez 2 Esprit pour ce duel, ou 3 si vous avez pioché au moins 2 cartes d’effet cette partie.", [e("spirit", 2), e("spirit", 1, "rehearsed")]),
  B06: entry("B", "base", "Objet", "Monocle", "Le porteur gagne 1 en Esprit dès la pose et le conserve tant qu’il porte ce Bijou.", [], { slot: "Bijou", gear: { spirit: 1 } }),
  B07: entry("B", "base", "Sortilège", "Pluie d’encre", "Inflige 3 dégâts magiques à chaque adversaire vivant, y compris hors combat. Enchaînement : Sortilège après 3 cartes piochées par vos effets.", [e("magic", 3)], { unique: true, zone: true, chainTo: ["Sortilège"], chainWhen: "readThree" }),
  B08: entry("B", "base", "Action", "Compas d’or", "Piochez 1 carte après les coups. À l’initiative, votre personnage gagne aussi 1 Esprit pour ce duel.", [e("draw", 1), e("spirit", 1, "initiative")]),
  B09: entry("N", "common", "Sortilège", "Glyphe pâle", "L’adversaire du duel perd 1 en Esprit et votre personnage gagne 1 en Esprit.", [e("foeSpirit", -1), e("spirit", 1)], { restriction: "Mage" }),
  B10: entry("N", "common", "Action", "Biffure", "L’adversaire du duel perd 2 en Attaque s’il porte un Objet ou un Familier à la résolution. Sinon, il perd 1 en Attaque.", [e("foeAttack", -1), e("foeAttack", -1, "foeEquipped")], { restriction: "Maraudeur" }),
  B11: entry("B", "rare", "Sortilège", "Page d’aube", "À l’initiative, inflige 5 dégâts magiques à l’adversaire du duel. En défense, inflige 3 dégâts magiques à la place.", [e("magic", 3), e("magic", 2, "initiative")], { unique: true }),
  B12: entry("B", "rare", "Objet", "Lentille d’Ophir", "Dès la pose, en défense, le porteur de ce Bijou gagne 1 Esprit tant qu’il le porte.", [], { slot: "Bijou", unique: true, race: "Sylvain", gearWhen: { defense: { spirit: 1 } } }),
  R01: entry("R", "base", "Objet", "Hache de scorie", "Dès la pose, cette Arme donne 2 en Attaque à son porteur tant qu’il la porte.", [], { slot: "Arme", gear: { attack: 2 } }),
  R02: entry("R", "base", "Objet", "Broigne", "Forge : +1 niveau à votre Arme (max. 3). Dès la pose, cette Armure donne 1 Défense à son porteur.", [e("forge", 1)], { slot: "Armure", restriction: "Combattant", gear: { defense: 1 } }),
  R03: entry("R", "base", "Objet", "Marteau noir", "Dès la pose, cette Arme donne 1 en Attaque et 1 en Défense à son porteur tant qu’il la porte.", [], { slot: "Arme", restriction: "Combattant", gear: { attack: 1, defense: 1 } }),
  R04: entry("R", "base", "Action", "Furie", "À l’initiative, votre personnage gagne 3 en Attaque et perd 1 en Défense. En défense, il gagne 1 en Attaque.", [e("attack", 1), e("attack", 2, "initiative"), e("defense", -1, "initiative")]),
  R05: entry("R", "base", "Action", "Qui prête serment…", "Votre personnage gagne 1 en Défense. En défense, il gagne aussi 2 en Attaque. Enchaîne avec « …paie en sang ».", [e("defense", 1), e("attack", 2, "defense")], { sequel: "R36" }),
  R06: entry("R", "base", "Objet", "Plume de corbeau", "Dès la pose, le porteur gagne 1 en Attaque quand il défend, tant qu’il porte ce Bijou.", [], { slot: "Bijou", gearWhen: { defense: { attack: 1 } } }),
  R07: entry("R", "base", "Action", "Entaille", "Votre personnage gagne 1 en Attaque. Après les coups, il inflige 1 dégât direct à l’adversaire du duel si sa frappe lui a infligé au moins 3 dégâts physiques.", [e("attack", 1), e("strike", 1, "solidStrike")]),
  R08: entry("R", "base", "Action", "Nœud de guerre", "Avec une Armure, forgez votre Arme : +1 niveau (max. 3). Sans Armure, gagnez 2 Défense ce duel.", [e("defense", 2, "unarmored"), e("forge", 1, "armored")]),
  R09: entry("N", "common", "Objet", "Crochet de forge", "Dès la pose, cette Arme donne 1 en Attaque à son porteur tant qu’il la porte. Lorsqu’il a l’initiative, elle lui donne aussi 1 en Défense.", [], { slot: "Arme", restriction: "Combattant", gear: { attack: 1 }, gearWhen: { initiative: { defense: 1 } } }),
  R10: entry("N", "common", "Action", "Chant de braise", "Votre personnage gagne 1 en Esprit. En défense, il gagne aussi 1 en Attaque.", [e("spirit", 1), e("attack", 1, "defense")], { race: "Humain" }),
  R11: entry("R", "rare", "Action", "Pas du fjord", "Votre personnage gagne 2 en Attaque s’il porte une Arme à la résolution. Sinon, il gagne 2 en Défense. Après les coups, il se soigne de 1 PV.", [e("attack", 2, "armed"), e("defense", 2, "unarmed"), e("heal", 1)], { unique: true, origin: "Nordique" }),
  R12: entry("N", "rare", "Objet", "Heaume runique", "Dès la pose, cette Armure donne 2 en Esprit à son porteur tant qu’il la porte.", [], { slot: "Armure", unique: true, restriction: "Combattant", gear: { spirit: 2 } }),
  V01: entry("V", "base", "Familier", "Coati gardien", "Dès la pose, ce Familier donne 1 en Défense à son porteur tant qu’il lui est attaché. Sak gagne 1 Défense de plus.", [], { slot: "Familier", gear: { defense: 1 } }),
  V02: entry("V", "base", "Familier", "Loup du seuil", "Dès la pose, son porteur gagne 1 Défense. En défense, il récupère 1 PV à la pose et au début des duels suivants.", [], { slot: "Familier", gear: { defense: 1 }, gearWhen: { defense: { heal: 1 } } }),
  V03: entry("V", "base", "Théurgie", "Eau du cénote", "À l’engagement, choisissez votre personnage ou un allié vivant hors du duel. Après les coups, rendez 3 PV au personnage choisi.", [e("healAlly", 3)], { targetSelf: true }),
  V04: entry("V", "base", "Théurgie", "Voix d’obsidienne", "Infligez 1 dégât direct à l’adversaire. Il subit aussi 1 dégât direct à la fin de son prochain duel.", [e("direct", 1), e("poison", 1)]),
  V05: base("V", "Sortilège", "Sève sacrée", "L’adversaire perd 1 Attaque. Avec un Familier, renvoyez jusqu’à 2 dégâts de sa frappe. Enchaînement : Théurgie si vous portez un Familier.", [e("foeAttack", -1), e("reflect", 2, "bonded")], { chainTo: ["Théurgie"], chainWhen: "bonded" }),
  V06: entry("V", "base", "Sortilège", "Peau de kapok", "Votre personnage gagne 1 en Défense. Après les coups, il se soigne de 1 PV.", [e("defense", 1), e("heal", 1)]),
  V07: entry("V", "base", "Action", "Lianes", "Votre personnage gagne 1 en Attaque. Infligez aussi 1 dégât direct à un adversaire vivant hors du duel, choisi à l’engagement. S’il n’y en a pas, appliquez seulement le bonus d’Attaque.", [e("attack", 1), e("flank", 1)]),
  V08: entry("V", "base", "Action", "Ce que l’eau prend…", "Votre personnage gagne 1 en Défense. Après les coups, il se soigne de 2 PV s’il porte toujours un Familier. Enchaîne avec « …l’eau le rend ».", [e("defense", 1), e("heal", 2, "bondedAtClosing")], { sequel: "V18" }),
  V09: entry("N", "common", "Théurgie", "Souffle du dieu", "L’adversaire du duel perd 1 en Attaque et votre personnage gagne 1 en Esprit.", [e("foeAttack", -1), e("spirit", 1)], { restriction: "Prêtre" }),
  V10: entry("N", "common", "Sortilège", "Lichen parlant", "Inflige 3 dégâts magiques à l’adversaire du duel. S’il est le seul adversaire vivant à la résolution, inflige 4 dégâts magiques à la place.", [e("magic", 3), e("magic", 1, "loneFoe")], { restriction: "Mage", race: "Sylvain" }),
  V11: entry("V", "rare", "Familier", "Serpent-plume", "En défense, gagnez 2 Défense à la pose. Tant qu’il est attaché, son porteur gagne 1 Défense en défense.", [e("defense", 2, "defense")], { slot: "Familier", unique: true, race: "Jaguar", gearWhen: { defense: { defense: 1 } } }),
  V12: entry("V", "rare", "Action", "Veille du jaguar", "À l’initiative, gagnez 1 Attaque. En défense, gagnez 1 Défense. Protégez un allié hors du duel portant un Familier : il subit jusqu’à 2 dégâts de moins du prochain effet de carte ce duel.", [e("attack", 1, "initiative"), e("defense", 1, "defense"), e("shelterFamiliar", 2)], { unique: true, race: "Jaguar" }),

  N07: entry("N", "base", "Action", "Qui sème le vent…", "Votre personnage gagne 1 en Attaque. Vous pouvez enchaîner avec « …récolte la tempête ».", [e("attack", 1)], { sequel: "N08" }),
  N08: entry("N", "base", "Action", "…récolte la tempête", "Votre personnage gagne 1 en Défense. Si vous avez joué « Qui sème le vent… » en première carte et que votre frappe blesse l’adversaire du duel, infligez-lui 3 dégâts directs après les coups.", [e("defense", 1), e("strike", 3, "sequel")]),
  N09: entry("N", "base", "Action", "Rempart de fortune", "Votre personnage gagne 1 en Défense et 1 en Esprit.", [e("defense", 1), e("spirit", 1)]),
  N10: entry("N", "base", "Action", "Relève", "Votre personnage gagne 1 en Défense. Après les coups, soignez de 2 PV un allié hors du duel, choisi à l’engagement.", [e("defense", 1), e("healAlly", 2)], { race: "Humain" }),
  N11: entry("N", "base", "Action", "Défi loyal", "Votre personnage gagne 1 en Attaque, ou 3 si son Ordre est actif.", [e("attack", 1), e("attack", 2, "order")], { restriction: "Combattant" }),
  N12: entry("N", "base", "Objet", "Écu de voyage", "Dès la pose, le porteur de cette Armure gagne 1 en Défense tant qu’il la porte.", [], { slot: "Armure", gear: { defense: 1 } }),
  N13: entry("N", "base", "Action", "Angle mort", "Votre personnage gagne 1 en Attaque. Si son adversaire porte un Objet ou un Familier, celui-ci perd 1 en Défense.", [e("attack", 1), e("foeDefense", -1, "foeEquipped")], { restriction: "Maraudeur" }),
  N14: entry("N", "common", "Théurgie", "Nom retrouvé", "Votre personnage gagne 1 en Esprit. Après les coups, il se soigne de 1 PV.", [e("spirit", 1), e("heal", 1)]),
  N15: entry("N", "common", "Objet", "Fil d’argent", "Dès la pose, à l’initiative, le porteur gagne 1 Esprit tant qu’il le porte.", [], { slot: "Bijou", gearWhen: { initiative: { spirit: 1 } }, race: "Esprit" }),
  N16: entry("N", "rare", "Action", "Serment d’hospitalité", "Votre personnage gagne 1 en Défense. Si son Ordre est actif, il gagne aussi 2 en Esprit.", [e("defense", 1), e("spirit", 2, "order")], { origin: "Nordique", unique: true }),

  B13: entry("B", "base", "Action", "Il ne faut pas juger un livre…", "Votre personnage gagne 1 en Esprit. Vous pouvez enchaîner avec « …à sa couverture ».", [e("spirit", 1)], { restriction: "Mage", sequel: "B14" }),
  B14: entry("B", "base", "Sortilège", "…à sa couverture", "Inflige 4 dégâts magiques à l’adversaire du duel, ou 6 si vous avez enchaîné ce sort après « Il ne faut pas juger un livre… ».", [e("magic", 4), e("magic", 2, "sequel")]),
  B15: base("B", "Sortilège", "Ce qui est écrit…", "L’adversaire perd 1 Esprit, ou 2 s’il porte un Objet ou un Familier. Enchaîne avec « …ne s’efface pas ».", [e("foeSpirit", -1), e("foeSpirit", -1, "foeEquipped")], { sequel: "B16" }),
  B16: base("B", "Sortilège", "…ne s’efface pas", "Votre personnage gagne 1 Esprit. En défense, piochez aussi une carte après les coups. Après « Ce qui est écrit… », gagnez 1 Esprit supplémentaire.", [e("spirit", 1), e("draw", 1, "defense"), e("spirit", 1, "sequel")]),
  B17: entry("B", "base", "Sortilège", "Glose d’acier", "Inflige des dégâts magiques (puissance : 1 + votre Esprit, avant réduction par l’Esprit adverse). Après les coups, piochez 1 carte.", [e("magic", 1), e("spiritMagic", 1), e("draw", 1)]),
  B18: entry("B", "base", "Objet", "Coupe-papier", "Bijou : +1 Esprit dès la pose, tant qu’il est attaché. Enchaînement : Sortilège.", [], { slot: "Bijou", gear: { spirit: 1 }, chainTo: ["Sortilège"] }),
  B19: entry("B", "base", "Action", "Garde de l’index", "Si vous avez déjà pioché 2 cartes par vos effets, +1 Esprit jusqu’à la fin de la partie. Enchaînement : Sortilège après 2 cartes piochées par vos effets.", [e("lastingSpirit", 1, "rehearsed")], { chainTo: ["Sortilège"], chainWhen: "readTwo" }),
  B20: entry("B", "common", "Sortilège", "Lecture à rebours", "Après les coups, piochez 1 carte, ou 2 si vous avez déjà pioché au moins 2 cartes d’effet.", [e("draw", 1), e("draw", 1, "rehearsed")]),
  B21: entry("B", "common", "Action", "Table des sceaux", "Avec un Bijou, gagnez 2 Esprit pour ce duel. Enchaînement : Bijou si vous en portez déjà un.", [e("spirit", 2, "jeweled")], { chainTo: ["Bijou"], chainWhen: "jeweled" }),
  B22: entry("B", "rare", "Sortilège", "Folio scellé", "Inflige des dégâts magiques (puissance : 3 + le nombre de cartes piochées par vos effets avec un bonus maximal de 3, avant réduction par l’Esprit adverse).", [e("magic", 3), e("magicPerDraw", 3)]),
  B23: signature("BP8", "B", "Sortilège", "Brutal Mog", "Inflige des dégâts magiques (puissance : 6 + l’Esprit de Chadus, avant réduction par l’Esprit adverse). Chudus doit être vivant.", [e("magic", 6), e("spiritMagic", 1)]),
  B24: signature("BP7", "B", "Sortilège", "Nothing ever happens", "Annule la première carte adverse du duel. Après les coups, piochez 1 carte, ou 3 si Chadus vit.", [e("cancel", 1), e("draw", 1), e("draw", 2, "duo")], { chainTo: ["Action"] }),

  R13: entry("R", "base", "Action", "Fer encore chaud", "Avec une Arme, Forge : +1 niveau à cette Arme. Enchaînement : Arme.", [e("forge", 1)], { chainTo: ["Arme"] }),
  R14: entry("R", "base", "Action", "Le fer se souvient…", "Votre personnage gagne 1 en Attaque. À l’initiative, l’adversaire du duel perd aussi 1 en Défense. Enchaîne avec « …du prix du serment ».", [e("attack", 1), e("foeDefense", -1, "initiative")], { sequel: "R15" }),
  R15: entry("R", "base", "Action", "…du prix du serment", "Gagnez 1 Défense, ou 2 si vous portez une Armure. Après « Le fer se souvient… », gagnez aussi 1 Attaque.", [e("defense", 1), e("defense", 1, "armored"), e("attack", 1, "sequel")]),
  R16: entry("R", "base", "Objet", "Targe de basalte", "À la pose, votre personnage gagne 1 en Attaque s’il a l’initiative. Dès la pose, l’Armure donne 1 en Défense à son porteur tant qu’il la porte.", [e("attack", 1, "initiative")], { slot: "Armure", gear: { defense: 1 } }),
  R17: entry("R", "base", "Action", "Rame brisée", "Votre personnage gagne 3 en Attaque et perd 1 en Défense.", [e("attack", 3), e("defense", -1)]),
  R18: base("R", "Objet", "Croc de lave", "Dès la pose, si cette Arme est forgée, elle donne 1 Attaque en plus de la Forge.", [], { slot: "Arme", gearWhen: { forged: { attack: 1 } } }),
  R19: entry("R", "base", "Action", "Dettes de sel", "Gagnez 1 Attaque par autre allié vivant équipé.", [e("rally", 1)]),
  R20: entry("R", "common", "Action", "Fracas des rames", "Votre personnage gagne 1 en Attaque. Si l’adversaire porte un Objet ou un Familier, il perd 1 en Attaque.", [e("attack", 1), e("foeAttack", -1, "foeEquipped")]),
  R21: entry("R", "common", "Objet", "Bannière du rempart", "Attachez à un allié. Bannière : ses autres alliés gagnent 1 Défense tant qu’il la porte.", [], { slot: "Bijou", attachAlly: true, banner: { defense: 1 } }),
  R22: entry("R", "rare", "Action", "Le prix du raid", "Votre personnage gagne 1 en Attaque, ou 3 s’il porte une Arme. S’il porte une Armure, il gagne aussi 1 en Défense. Enchaînement : Arme avec une Arme de niveau 2 ou plus.", [e("attack", 1), e("attack", 2, "armed"), e("defense", 1, "armored")], { unique: true, chainTo: ["Arme"], chainWhen: "forgedTwo" }),

  V13: entry("V", "base", "Action", "Piste jumelle", "Infligez 1 dégât direct. Avec un Familier, récupérez 1 PV après les coups. Enchaînement : Familier si vous en portez déjà un.", [e("direct", 1), e("heal", 1, "bonded")], { chainTo: ["Familier"], chainWhen: "bonded" }),
  V14: entry("V", "base", "Action", "Le seuil garde…", "Si la frappe adverse ne vous blesse pas, votre personnage et chaque autre allié vivant portant un Familier récupèrent 1 PV. Enchaîne avec « …le nom des siens ».", [e("guardHeal", 1)], { sequel: "V20" }),
  V15: entry("V", "base", "Familier", "Jaguar d’argile", "+1 Défense à la pose. Ensuite, son porteur gagne 1 Défense à l’initiative. À l’initiative, Balam gagne 1 Défense de plus. Enchaînement : Action.", [e("defense", 1, "defense")], { slot: "Familier", gearWhen: { initiative: { defense: 1 } }, chainTo: ["Action"] }),
  V16: entry("V", "base", "Théurgie", "Rappel des noms", "Après les coups, rendez 3 PV à un allié désigné hors du duel. Enchaînement : Familier.", [e("healAlly", 3)], { chainTo: ["Familier"], requiresTarget: true }),
  V17: entry("V", "base", "Théurgie", "Dette du seuil", "L’adversaire perd 2 Attaque lors de son prochain duel.", [e("wither", 2)]),
  V18: entry("V", "base", "Action", "…l’eau le rend", "Votre personnage gagne 1 en Défense. En défense, après les coups, il se soigne de 1 PV. Après « Ce que l’eau prend… », récupérez 1 PV supplémentaire.", [e("defense", 1), e("heal", 1, "defense"), e("heal", 1, "sequel")]),
  V19: entry("V", "base", "Sortilège", "Sève du revers", "Si vous portez un Familier à la fin du duel, gagnez 2 Attaque au début de votre prochain duel. Enchaînement : Familier.", [e("prepareFamiliar", 2)], { chainTo: ["Familier"] }),
  V20: entry("V", "common", "Théurgie", "…le nom des siens", "Récupérez 1 PV à la fin de votre prochain duel. Après « Le seuil garde… », récupérez aussi 1 PV après les coups. Enchaînement : Familier.", [e("regenerate", 1), e("heal", 1, "sequel")], { chainTo: ["Familier"] }),
  V21: entry("V", "common", "Action", "Fauve à l’affût", "Renvoi : jusqu’à 2 dégâts. Si ce Renvoi blesse l’adversaire du duel, votre personnage récupère 1 PV. Enchaînement : Familier.", [e("reflect", 2), e("reflectHeal", 1)], { chainTo: ["Familier"] }),
  V22: entry("V", "rare", "Théurgie", "Rançon d’obsidienne", "Soignez de 4 PV l’allié hors du duel désigné, après les coups. Vous perdez 1 Attaque ce duel.", [e("attack", -1), e("healAlly", 4)], { unique: true }),
  N17: entry("N", "rare", "Action", "Bone smashing", "Votre personnage gagne 2 en Attaque. Si sa frappe blesse, infligez aussi 1 dégât direct à l’adversaire du duel.", [e("attack", 2), e("strike", 1)], { unique: true }),
  R23: signature("RP2", "R", "Action", headshotName, "Jarly gagne 1 Défense. Avec une Armure, infligez 1 dégât direct par PV qui lui manque (max. 4).", [e("defense", 1), e("bloodDamage", 4, "armored")], { chainTo: ["Armure"] }),
  V23: entry("V", "common", "Théurgie", "La Fresque", "Votre personnage gagne 1 en Défense. Après les coups, chacun de vos héros vivants récupère 1 PV.", [e("defense", 1), e("healLine", 1)]),
  V24: signature("VP7", "V", "Théurgie", "Le cousin", "L’adversaire perd 2 Attaque ce duel et lors de son prochain duel. Renvoyez jusqu’à 3 dégâts de sa frappe. Après les coups, attachez gratuitement à Miloudi le premier Familier de la pioche.", [e("foeAttack", -2), e("wither", 2), e("reflect", 3), e("tutorFamiliar", 1)]),
  V25: signature("VP8", "V", "Théurgie", "Le jus", "Arbre Zouza récupère 2 PV après les coups, puis 1 à la fin de chacun de ses 2 prochains duels. À 5 PV ou moins à la résolution, la régénération dure 4 duels. Les autres alliés portant un Familier reçoivent Régénération 1.", [e("heal", 2), e("regenerate", 2), e("regenerate", 4, "lowHP"), e("linkedRegen", 1)]),
  B25: signature("BP1", "B", "Sortilège", "Dernière annotation", "Inflige des dégâts magiques (puissance : 2 + l’Esprit d’Ilyr, avant réduction par l’Esprit adverse). Après les coups, piochez 1 carte, ou 2 si vous aviez déjà pioché au moins 2 cartes d’effet.", [e("magic", 2), e("spiritMagic", 1), e("draw", 1), e("draw", 1, "rehearsed")], { chainTo: ["Sortilège"] }),
  B26: signature("BP2", "B", "Action", "Couture de cuivre", "Après les coups, piochez 2 cartes. Si la pioche réussit, Miren gagne 1 Esprit jusqu’à la fin de la partie.", [e("draw", 2), e("spiritOnDraw", 1)], { chainTo: ["Sortilège"] }),
  B27: signature("BP3", "B", "Sortilège", "La porte veille", "Oris gagne 1 Esprit jusqu’à la fin de la partie, ou 2 si vous avez déjà pioché au moins 2 cartes d’effet.", [e("lastingSpirit", 1), e("lastingSpirit", 1, "rehearsed")], { chainTo: ["Sortilège"] }),
  B28: signature("BP4", "B", "Sortilège", "Orage en bouteille", "Inflige des dégâts magiques (puissance : 2 + le nombre de cartes piochées par vos effets avec un bonus maximal de 3, avant réduction par l’Esprit adverse). Si l’Ordre de Sygil est actif, ajoutez 2 à cette puissance.", [e("magic", 2), e("magicPerDraw", 3), e("magic", 2, "order")], { chainTo: ["Sortilège"] }),
  B29: signature("BP5", "B", "Action", "La garde du détail", "Veyra gagne 2 Esprit ce duel. Après les coups, piochez 1 carte, ou 2 si vous aviez déjà pioché 2 cartes d’effet.", [e("spirit", 2), e("draw", 1), e("draw", 1, "rehearsed")], { chainTo: ["Sortilège"] }),
  B30: signature("BP6", "B", "Sortilège", "Mise au point", "Inflige des dégâts magiques (puissance : 4, ou 7 si Aster porte un Bijou, avant réduction par l’Esprit adverse). Après les coups, piochez 1 carte.", [e("magic", 4), e("magic", 3, "jeweled"), e("draw", 1)], { chainTo: ["Bijou"] }),
  R24: signature("RP1", "R", "Action", "Dernier coup d’enclume", "Forge : l’Arme de Hald gagne jusqu’à 2 niveaux (max. 3). Avec une Armure, Hald gagne aussi 1 Défense.", [e("forge", 2), e("defense", 1, "armored")], { chainTo: ["Arme"] }),
  R25: signature("RP3", "R", "Objet", "Le corbeau d’abord", "Attachez à un allié. Bannière : ses autres alliés gagnent 1 Attaque tant qu’il la porte.", [], { slot: "Bijou", attachAlly: true, banner: { attack: 1 }, chainTo: ["Action"] }),
  R26: signature("RP4", "R", "Action", "Poigne de braise", "Styr perd 2 PV sans donner de points à l’ennemi. Puis il gagne 1 Attaque par PV qui lui manque (max. 5). Enchaînement : Arme si Styr a déjà perdu au moins 4 PV.", [e("offering", 2), e("bloodAttack", 5)], { chainTo: ["Arme"], chainWhen: "lostFour" }),
  R27: signature("RP5", "R", "Action", "Rune de la porte", "Avec une Armure, Runa gagne 2 Défense. Avec une Arme, elle gagne 1 Attaque.", [e("defense", 2, "armored"), e("attack", 1, "armed")], { chainTo: ["Armure"] }),
  R28: signature("RP6", "R", "Action", "Pas de témoin", "Ulfr gagne 1 Attaque par PV qui lui manque (max. 3). À 5 PV ou moins, infligez aussi 2 dégâts directs.", [e("bloodAttack", 3), e("direct", 2, "lowHP")], { chainTo: ["Arme"] }),
  V26: signature("VP1", "V", "Action", "Regard du jaguar", "L’adversaire perd 2 Attaque. Si Balam porte un Familier, il récupère 1 PV après les coups et se régénère à son prochain duel. Enchaînement : Familier si Balam possède un Familier.", [e("foeAttack", -2), e("heal", 1, "bonded"), e("regenerate", 1, "bonded")], { chainTo: ["Familier"], chainWhen: "bonded" }),
  V27: signature("VP2", "V", "Théurgie", "Rendre le nom", "Après les coups, si Sak est blessé et sans Familier, récupérez le dernier Familier jouable par Sak défaussé, avec une place en main.", [e("recoverFamiliar", 1)], { chainTo: ["Familier"] }),
  V28: signature("VP3", "V", "Sortilège", "Sous la canopée", "Ixïm renvoie jusqu’à 3 dégâts de la frappe adverse en dégâts directs et récupère 1 PV après les coups.", [e("reflect", 3), e("heal", 1)], { chainTo: ["Familier"] }),
  V29: signature("VP4", "V", "Action", "Morsure du seuil", "Renvoyez jusqu’à 3 dégâts de la frappe adverse. Si Kaan porte un Familier, ses alliés vivants et lui récupèrent aussi 2 PV après les coups.", [e("reflect", 3), e("healLine", 2, "bonded")], { chainTo: ["Familier"] }),
  V30: signature("VP5", "V", "Théurgie", "La pluie se souvient", "Chaak récupère 2 PV après les coups, puis 1 à la fin de chacun de ses 3 prochains duels.", [e("heal", 2), e("regenerate", 3)], { chainTo: ["Familier"] }),
  V31: signature("VP6", "V", "Théurgie", "Les Vannes du Cénote", "Ek gagne Immunité aux dégâts des cartes adverses. Renvoyez jusqu’à 4 dégâts de la frappe adverse et soignez chaque allié vivant de 2 PV après les coups.", [e("immunity", 1), e("reflect", 4), e("healLine", 2)]),
  B31: base("B", "Action", "Trait sans marge", "Dégâts directs : 1 à l’adversaire du duel, ou 2 si vous portez un Bijou.", [e("direct", 1), e("direct", 1, "jeweled")]),
  B32: base("B", "Objet", "Lentille à facettes", "Bijou Artisan · +1 Esprit dès la pose, tant qu’il est attaché.", [], { slot: "Bijou", artisan: true, gear: { spirit: 1 } }),
  B36: base("B", "Objet", "Lampe d’inventaire", "Attachez à un allié. Dès la pose, le porteur gagne 1 Esprit lorsqu’il défend.", [], { slot: "Bijou", attachAlly: true, gearWhen: { defense: { spirit: 1 } } }),
  B37: base("B", "Sortilège", "Étude des hautes marges", "Votre personnage gagne +1 Esprit jusqu’à la fin de la partie.", [e("lastingSpirit", 1)], { restriction: "Mage" }),
  B38: base("B", "Sortilège", "Déluge de signes", "Inflige des dégâts magiques (puissance : 2 + votre Esprit, avant réduction par l’Esprit adverse). À partir de 4 Esprit, ajoutez 2 à cette puissance, et 1 de plus si vous avez déjà pioché 2 cartes par vos effets. Enchaînement : Sortilège avec au moins 4 Esprit imprimé ou permanent.", [e("magic", 2), e("spiritMagic", 1), e("magic", 2, "highSpirit"), e("magic", 1, "rehearsedHighSpirit")], { restriction: "Mage", chainTo: ["Sortilège"], chainWhen: "spiritFour" }),
  B39: base("B", "Sortilège", "Page de réserve", "Après les coups, piochez 1 carte. Si la pioche réussit, gagnez 1 Esprit jusqu’à la fin de la partie. Enchaînement : Bijou.", [e("draw", 1), e("spiritOnDraw", 1)], { chainTo: ["Bijou"] }),
  B40: entry("B", "rare", "Sortilège", "Hypergamy", "Chadus doit être vivant. Attachez-lui cet effet jusqu’à la fin du prochain tour. La première carte de chaque héroïne adverse est annulée : Chadus gagne 1 Esprit permanent et, si Chudus vit, il pioche 1 carte après les coups. Sans héroïne adverse vivante, Chadus gagne 1 Esprit ce duel s’il y participe. Enchaînement : Sortilège.", [e("hypergamy", 1)], { wielders: ["BP7", "BP8"], chainTo: ["Sortilège"], unique: true }),
  B41: entry("B", "rare", "Sortilège", "Seethe", "Après la mort de Chadus, Chudus gagne 3 Esprit permanent. Enchaînement : Sortilège.", [e("lastingSpirit", 3)], { wielders: ["BP7"], unique: true, chainTo: ["Sortilège"] }),
  R29: base("R", "Objet", "Hache de revers", "Arme · +1 Attaque dès la pose, tant qu’elle est attachée.", [], { slot: "Arme", gear: { attack: 1 } }),
  R30: base("R", "Objet", "Lame de forge", "Arme · +1 Attaque dès la pose. À la pose uniquement, gagnez aussi 1 Attaque et 1 Défense ce duel.", [e("attack", 1), e("defense", 1)], { slot: "Arme", gear: { attack: 1 } }),
  R34: base("R", "Action", "Ricochet de forge", "Dégâts directs : 1, +1 si vous portez une Arme et +2 si l’adversaire porte un Familier. +1 Défense ce duel.", [e("direct", 1), e("direct", 1, "armed"), e("direct", 2, "foeBonded"), e("defense", 1)]),
  R35: base("R", "Action", "Trempe de guerre", "Forge : +1 niveau à votre Arme (max. 3). Si elle était déjà forgée, gagnez 2 Défense ce duel. Enchaînement : Armure.", [e("forge", 1), e("defense", 2, "forged")], { chainTo: ["Armure"] }),
  R36: base("R", "Action", "…paie en sang", "Berserker : votre personnage perd 2 PV, puis gagne +3 Attaque ce duel. Après « Qui prête serment… », gagnez aussi 1 Défense.", [e("offering", 2), e("attack", 3), e("defense", 1, "sequel")]),
  R37: base("R", "Action", "Rugissement des blessés", "Infligez 1 dégât direct par héros blessé et vivant de votre équipe. Enchaînement : Action à 5 PV ou moins.", [e("woundedLine", 1)], { chainTo: ["Action"], chainWhen: "lowHP" }),
  R38: base("R", "Objet", "Cuirasse de la houle", "Armure : +1 Défense dès la pose. Bannière : les autres alliés gagnent 1 Défense tant que le porteur l’a.", [], { slot: "Armure", gear: { defense: 1 }, banner: { defense: 1 } }),
  V32: base("V", "Familier", "Phalène du seuil", "Le porteur récupère 1 PV à la pose et au début de ses duels suivants à l’initiative. Balam gagne aussi 1 Défense si Sak vit.", [], { slot: "Familier", gearWhen: { initiative: { heal: 1 } } }),
  V33: base("V", "Action", "Épine du passage", "Dégâts directs : 1 à l’adversaire du duel, ou 2 avec un Familier.", [e("direct", 1), e("direct", 1, "bonded")]),
  V37: base("V", "Familier", "Caïman de rive", "Familier : +1 Défense dès la pose. À la pose, Renvoi : jusqu’à 1 dégât de la frappe adverse ce duel.", [e("reflect", 1)], { slot: "Familier", gear: { defense: 1 } }),
  V38: base("V", "Théurgie", "Voile de sève", "Réduisez jusqu’à 2 dégâts du prochain effet de carte qui vous blesse ce duel. Après les coups, récupérez 1 PV.", [e("shelter", 2), e("heal", 1)]),
  V39: base("V", "Action", "Fin de la saison", "À la fin du duel, infligez autant de dégâts directs que de PV rendus par vos effets durant ce duel (max. 6). Enchaînement : Théurgie si vous êtes blessé.", [e("healingFinish", 6)], { chainTo: ["Théurgie"], chainWhen: "wounded" }),
  N18: base("N", "Action", "Poussière de verre", "Dégâts directs : 1 à l’adversaire du duel. +1 Esprit ce duel.", [e("direct", 1), e("spirit", 1)]),
  N19: base("N", "Objet", "Cape de route", "Armure Artisan · +1 Défense dès la pose, tant qu’elle est attachée. Styr peut ensuite jouer une Action.", [], { slot: "Armure", artisan: true, gear: { defense: 1 } }),
  N20: entry("N", "common", "Objet", "Nécessaire des lisières", "Objet Artisan consommable. Votre personnage gagne 1 en Défense et vous piochez une carte dès la pose.", [e("defense", 1), e("draw", 1)], { race: "Sylvain", artisan: true }),
  N21: entry("N", "common", "Action", "Dernière veille", "Votre personnage gagne 1 en Esprit. S’il a 5 PV ou moins à la résolution, il gagne aussi Immunité pour ce duel.", [e("spirit", 1), e("immunity", 1, "lowHP")]),
};

export const deckLimit = (id: string) => heroes[id] || cards[id]?.unique ? 1 : 3;
const retiredCards = new Set(["N06", "N12", "N16", "B06", "R04", "V03"]);
const retiredHeroes = new Set(["BP4", "BP5", "BP6", "RP6", "VP4", "VP5", "VP6"]);
export const isActiveHero = (id: string) => Object.hasOwn(heroes, id) && !retiredHeroes.has(id);
const reservePassives = {
  BP7: "Ordre : après les coups, cherchez la première Action jouable par Chudus dans votre pioche s’il vous reste une place en main.",
  BP8: "En réserve aux tours 1 et 4 : si Chudus est en duel, il gagne 1 Défense ce duel.",
  RP4: "Ordre : après les coups, s’il lui manque au moins 4 PV, cherchez la première Arme jouable par Styr, avec une place en main.",
  RP5: "En réserve aux tours 1 et 4 : son Ordre donne 1 Défense à l’allié en duel s’il porte une Armure.",
  VP7: "En réserve aux tours 2 et 5 : si votre duelliste porte un Familier actif et que la frappe adverse ne le blesse pas, cherchez un Familier avec une place en main.",
  VP8: "En réserve, son Ordre déclenche sa Régénération en fin de duel s’il porte un Familier.",
} as const;
export function reservePassive(id: string) {
  return Object.hasOwn(reservePassives, id) ? reservePassives[id as keyof typeof reservePassives] : undefined;
}
export function heroPassive(id: string) {
  return [heroes[id]?.ability, reservePassive(id)].filter(Boolean).join(" ");
}
export const isActiveCard = (id: string) => Object.hasOwn(cards, id) && !retiredCards.has(id) &&
  (!cards[id].signature || isActiveHero(cards[id].signature!));
export function cardTarget(id: string) {
  const card = cards[id];
  if (card.target) return card.target;
  if (card.effects?.some(e => e.kind === "flank")) return "enemy";
  if (card.attachAlly || card.effects?.some(e => e.kind === "healAlly" || e.kind === "shelterFamiliar")) return "ally";
}
export const baseCollection: Record<string, number> = Object.fromEntries(
  Object.entries({ ...heroes, ...cards }).filter(([id, card]) => (isActiveHero(id) || isActiveCard(id)) &&
    (card.rarity === "base" || heroes[cards[id]?.signature ?? ""]?.rarity === "base"))
    .map(([id]) => [id, deckLimit(id)]),
);

export function withBaseCollection(owned: Record<string, number>, unlockAll = false) {
  const minimum = unlockAll ? Object.fromEntries(Object.keys({ ...heroes, ...cards })
    .filter(id => isActiveHero(id) || isActiveCard(id)).map(id => [id, deckLimit(id)])) : baseCollection;
  const collection = { ...owned, ...Object.fromEntries(Object.entries(minimum).map(([id, count]) => [id, Math.max(count, owned[id] ?? 0)])) };
  for (const [id, card] of Object.entries(cards)) if (card.signature) {
    if (collection[card.signature] > 0) collection[id] = isActiveCard(id) ? 1 : Math.max(1, collection[id] ?? 0);
    else if (isActiveCard(id)) delete collection[id];
  }
  return collection;
}
const starters: Record<Faction, string[]> = {
  B: ["B01", "B01", "B03", "B03", "B04", "B05", "B08", "B13", "B14", "B17", "B25", "B38", "B38", "B37", "B39", "N01", "N04", "N04", "B18", "N05"],
  R: ["R01", "R01", "R02", "R02", "R06", "R23", "R13", "R13", "R15", "R08", "R17", "R34", "N04", "N04", "R18", "N05", "N07", "N07", "N08", "N08"],
  V: ["V01", "V02", "V04", "V04", "V05", "V06", "V06", "V13", "V13", "V15", "V15", "V16", "V18", "V17", "V26", "V32", "V38", "V19", "N04", "V08"],
};
export const starterDecks = (Object.keys(starters) as Faction[]).map(f => ({
  name: factions[f].name, heroes: [1, 2, 3].map(n => f + "P" + n), cards: starters[f],
}));

export function withDeckSignature(deck: Deck, collection = baseCollection): Deck {
  if (deck.heroes.some(id => retiredHeroes.has(id)) || deck.cards.some(id => ["B06", "R04", "V03"].includes(id))) {
    const starter = starterDecks.find(candidate => heroes[candidate.heroes[0]].faction === heroes[deck.heroes[0]]?.faction);
    if (starter) {
      const ids = [...new Set([...deck.heroes.filter(id => isActiveHero(id) && collection[id] >= 1), ...starter.heroes])].slice(0, 3);
      const signature = [...deck.cards, ...Object.keys(cards)].find(id => isActiveCard(id) && cards[id].signature &&
        ids.includes(cards[id].signature!) && collection[id] >= 1);
      const list = signature ? [signature] : [];
      const counts: Record<string, number> = {};
      for (const id of [...deck.cards, ...starter.cards]) {
        if (list.length === 20) break;
        if (!isActiveCard(id) || cards[id].signature || !ids.some(hero => canUse(heroes[hero], cards[id]))) continue;
        const count = counts[id] ?? 0;
        if (count >= deckLimit(id) || !(collection[id] > count)) continue;
        counts[id] = count + 1;
        list.push(id);
      }
      const repaired = { ...deck, heroes: ids, cards: list };
      if (validDeck(repaired, collection)) return repaired;
    }
  }
  const remaining = deck.cards.filter(isActiveCard);
  if (remaining.length < deck.cards.length) deck = { ...deck, cards: remaining };
  if (deck.cards.length !== 20) return deck;
  const legacy = deck.cards.findIndex(id => cards[id]?.signature);
  if (legacy !== -1 && deck.heroes.includes(cards[deck.cards[legacy]].signature!)) return deck;
  const id = Object.keys(cards).find(id => isActiveCard(id) && cards[id].signature === deck.heroes[0]);
  if (!id) return deck;
  const list = [...deck.cards];
  list[legacy === -1 ? list.length - 1 : legacy] = id;
  return { ...deck, cards: list };
}

export function canUse(hero: Hero, card: Card) {
  return (card.faction === "N" || card.faction === hero.faction) &&
    (!card.signature || hero === heroes[card.signature]) &&
    (!card.wielders || card.wielders.some(id => hero === heroes[id])) &&
    (!card.restriction || hero.classes.includes(card.restriction)) &&
    (!card.race || hero.races.includes(card.race)) &&
    (!card.origin || hero.origin === card.origin) &&
    (card.type !== "Sortilège" || hero.classes.includes("Mage")) &&
    (card.type !== "Théurgie" || hero.classes.includes("Prêtre"));
}

export function validDeck(deck: unknown, owned: Record<string, number>): deck is Deck {
  if (!deck || typeof deck !== "object") return false;
  const { name, heroes: ids, cards: list } = deck as Partial<Deck>;
  if (typeof name !== "string" || !name.trim() || name.length > 40 ||
      !Array.isArray(ids) || ids.length !== 3 || new Set(ids).size !== 3 ||
      !Array.isArray(list) || list.length !== 20 ||
      !ids.every((id) => typeof id === "string" && isActiveHero(id) && owned[id] >= 1)) return false;
  const faction = heroes[ids[0]].faction;
  if (!ids.every((id) => heroes[id].faction === faction)) return false;
  const counts: Record<string, number> = {};
  let signatures = 0;
  return list.every((id) => {
    if (typeof id !== "string" || !isActiveCard(id)) return false;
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
  const pool = Object.entries({ ...heroes, ...cards }).filter(([id, item]) => item.rarity === tier && (isActiveHero(id) || isActiveCard(id))).map(([id]) => id);
  const missing = pool.filter((id) => (owned[id] ?? 0) < deckLimit(id));
  const choices = missing.length ? missing : pool;
  return choices[randomInt(choices.length)];
}
