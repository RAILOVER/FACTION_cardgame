export type Faction = "B" | "R" | "V";
export type Class = "Mage" | "Combattant" | "Maraudeur" | "Prêtre";
export type Race = "Humain" | "Nordique" | "Sylvain" | "Esprit" | "Jaguar" | "Serpentin";
export type Slot = "Arme" | "Armure" | "Bijou" | "Familier";
export type CardType = "Action" | "Objet" | "Familier" | "Sortilège" | "Théurgie";
export type Deck = { name: string; heroes: string[]; cards: string[] };
export type Hero = { name: string; faction: Faction; rarity: "base" | "ultra"; races: Race[]; classes: Class[]; amin: number; amax: number; def: number; spi: number; hp: number; ability?: string; order: string; flavor: string };
export type Card = { name: string; faction: Faction | "N"; rarity: "base" | "common" | "rare"; type: CardType; slot?: Slot; unique: boolean; zone: boolean; restriction?: Class; race?: Race; text: string };

export const factions: Record<Faction, { name: string; theme: string }> = {
  B: { name: "La Tour d’Ophir", theme: "Mages des livres vivants et des glyphes interdits." },
  R: { name: "Skald", theme: "Les clans des fjords de cendre forgent leurs serments dans le fer." },
  V: { name: "Xibalba", theme: "Les gardiens-jaguars veillent sur les passages du monde des esprits." },
};

export const heroes: Record<string, Hero> = {

  BP1: {"name":"Ilyr","faction":"B","rarity":"base","races":["Humain"],"classes":["Mage"],"amin":3,"amax":5,"def":2,"spi":2,"hp":12,"order":"Tours 1 et 4 : gagne 1 en Esprit.","flavor":"Chaque page qu’il tourne fait cliqueter une serrure de la Tour."},
  BP2: {"name":"Miren","faction":"B","rarity":"base","races":["Humain","Nordique"],"classes":["Mage","Combattant"],"amin":4,"amax":6,"def":1,"spi":2,"hp":13,"order":"Tours 2 et 5 : gagne 2 en Attaque.","flavor":"Elle restaure les grimoires que l’encre a commencé à dévorer."},
  BP3: {"name":"Oris","faction":"B","rarity":"base","races":["Sylvain"],"classes":["Mage","Prêtre"],"amin":3,"amax":4,"def":2,"spi":3,"hp":12,"ability":"En défense, gagne 1 en Défense au début du combat.","order":"Tours 3 et 6 : gagne 1 en Attaque.","flavor":"Il escorte les lecteurs jusque dans les étages qui n’existent pas encore."},
  BP4: {"name":"Sygil","faction":"B","rarity":"ultra","races":["Esprit"],"classes":["Mage"],"amin":4,"amax":5,"def":1,"spi":3,"hp":12,"order":"Tours 2 et 5 : son premier Sortilège offensif inflige 1 dégât magique de plus à l’adversaire du duel.","flavor":"Il écrit les signes à la pointe d’un orage enfermé dans une fiole."},
  BP5: {"name":"Veyra","faction":"B","rarity":"ultra","races":["Humain","Esprit"],"classes":["Mage","Combattant"],"amin":3,"amax":5,"def":3,"spi":1,"hp":12,"ability":"En défense, gagne 1 en Esprit au début du combat.","order":"Tours 3 et 6 : gagne 1 en Défense.","flavor":"Elle garde le livre qui prédit la mort de son lecteur."},
  BP6: {"name":"Aster","faction":"B","rarity":"ultra","races":["Sylvain","Esprit"],"classes":["Mage"],"amin":3,"amax":5,"def":1,"spi":2,"hp":14,"order":"Tours 1 et 4 : après les coups, se soigne de 2 PV si aucun de ses Sortilèges à dégâts magiques immédiats ne s’est résolu ce combat.","flavor":"Il écoute les livres rêver dans le silence des combles."},
  RP1: {"name":"Hald","faction":"R","rarity":"base","races":["Humain","Nordique"],"classes":["Combattant"],"amin":5,"amax":7,"def":2,"spi":1,"hp":14,"ability":"Peut jouer une Action en Enchaînement après une Arme.","order":"Tours 1 et 4 : gagne 1 en Attaque.","flavor":"Il forge ses haches au-dessus du fjord où la montagne saigne."},
  RP2: {"name":"Brynja","faction":"R","rarity":"base","races":["Nordique"],"classes":["Combattant"],"amin":4,"amax":6,"def":3,"spi":1,"hp":14,"ability":"Peut jouer une Action en Enchaînement après une Armure.","order":"Tours 2 et 5 : gagne 1 en Défense.","flavor":"Son bouclier porte un serment pour chaque équipage qu’elle a ramené."},
  RP3: {"name":"Yrsa","faction":"R","rarity":"base","races":["Nordique"],"classes":["Maraudeur","Mage"],"amin":5,"amax":7,"def":2,"spi":1,"hp":13,"ability":"Gagne 1 en Attaque au début du combat contre un Mage.","order":"Tours 3 et 6 : gagne 1 en Esprit.","flavor":"Elle lit les chemins ouverts dans la cendre comme un corbeau lit le vent."},
  RP4: {"name":"Styr","faction":"R","rarity":"ultra","races":["Nordique","Esprit"],"classes":["Combattant"],"amin":6,"amax":8,"def":1,"spi":0,"hp":14,"ability":"Peut jouer une Action en Enchaînement après une Arme.","order":"Tours 3 et 6 : gagne 2 en Défense.","flavor":"On l’entend rire quand une rune de fureur mord sa peau."},
  RP5: {"name":"Runa","faction":"R","rarity":"ultra","races":["Humain","Nordique"],"classes":["Combattant","Prêtre"],"amin":4,"amax":5,"def":3,"spi":2,"hp":13,"ability":"Peut jouer une Action en Enchaînement après une Armure.","order":"Tours 1 et 4 : gagne 2 en Attaque.","flavor":"Elle sait graver la rune qui permet aux portes de tenir contre la mer."},
  RP6: {"name":"Ulfr","faction":"R","rarity":"ultra","races":["Nordique","Esprit"],"classes":["Maraudeur"],"amin":4,"amax":7,"def":2,"spi":2,"hp":12,"ability":"Gagne 1 en Attaque au début du combat contre un Prêtre.","order":"Tours 2 et 5 : gagne 1 en Défense.","flavor":"Aucun guetteur ne l’a vu entrer ; tous ont entendu son corbeau."},
  VP1: {"name":"Balam","faction":"V","rarity":"base","races":["Humain","Jaguar"],"classes":["Combattant","Maraudeur"],"amin":5,"amax":7,"def":2,"spi":1,"hp":14,"ability":"Peut jouer une Action en Enchaînement après un Familier.","order":"Tours 1 et 4 : gagne 1 en Défense.","flavor":"Un jaguar lui a prêté son regard pour une seule saison qui ne finit pas."},
  VP2: {"name":"Sak","faction":"V","rarity":"base","races":["Humain"],"classes":["Prêtre"],"amin":3,"amax":5,"def":2,"spi":2,"hp":13,"order":"Tours 2 et 5 : gagne 1 en Esprit.","flavor":"Il rend chaque nom offert au cénote à la famille qui l’a perdu."},
  VP3: {"name":"Ixïm","faction":"V","rarity":"base","races":["Sylvain"],"classes":["Mage"],"amin":3,"amax":5,"def":1,"spi":3,"hp":12,"order":"Tours 3 et 6 : gagne 2 en Défense.","flavor":"Il parle à la forêt par les graines qu’il sème au bord des portes."},
  VP4: {"name":"Kaan","faction":"V","rarity":"ultra","races":["Jaguar","Serpentin"],"classes":["Combattant"],"amin":4,"amax":7,"def":3,"spi":0,"hp":13,"ability":"Peut jouer une Action en Enchaînement après un Familier.","order":"Tours 2 et 5 : si sa frappe inflige au moins 1 dégât, inflige 1 dégât direct supplémentaire à sa cible.","flavor":"Les racines du kapok se replient à son passage comme devant un ancien."},
  VP5: {"name":"Chaak","faction":"V","rarity":"ultra","races":["Serpentin","Esprit"],"classes":["Prêtre"],"amin":3,"amax":4,"def":2,"spi":3,"hp":12,"order":"Tours 1 et 4 : sa première Théurgie de soin rend 1 PV de plus à la même cible.","flavor":"Elle appelle la pluie pour que les morts retrouvent l’odeur de la terre."},
  VP6: {"name":"Ek","faction":"V","rarity":"ultra","races":["Serpentin"],"classes":["Mage","Prêtre"],"amin":4,"amax":6,"def":2,"spi":1,"hp":13,"order":"Tours 3 et 6 : gagne 2 en Esprit.","flavor":"Il compte les étoiles qu’on ne voit que depuis le fond du cénote."},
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
  B04: {"name":"Aegide","faction":"B","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Votre personnage gagne 2 en Défense."},
  B05: {"name":"Clair-signe","faction":"B","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Votre personnage gagne 2 en Esprit."},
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
  R06: {"name":"Plume de corbeau","faction":"R","rarity":"base","type":"Objet","slot":"Bijou","unique":false,"zone":false,"text":"Le porteur gagne 1 en Esprit dès la pose et le conserve tant qu’il porte ce Bijou."},
  R07: {"name":"Entaille","faction":"R","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Votre personnage gagne 1 en Attaque. Après les coups, il inflige 1 dégât direct à l’adversaire du duel si sa frappe lui a infligé au moins 3 dégâts physiques."},
  R08: {"name":"Nœud de guerre","faction":"R","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Votre personnage gagne 2 en Esprit s’il porte une Armure à la résolution. Sinon, il gagne 2 en Défense."},
  R09: {"name":"Crochet de forge","faction":"N","rarity":"common","type":"Objet","slot":"Arme","unique":false,"zone":false,"text":"Après les coups, cette Arme s’active et donne 1 en Attaque à son porteur tant qu’il la porte. Lorsqu’il a l’initiative, elle lui donne aussi 1 en Défense.","restriction":"Combattant"},
  R10: {"name":"Chant de braise","faction":"N","rarity":"common","type":"Action","unique":false,"zone":false,"text":"Votre personnage gagne 2 en Esprit. À l’initiative, il perd aussi 1 en Défense.","race":"Humain"},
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
};

export const deckLimit = (id: string) => heroes[id] || cards[id]?.unique ? 1 : 3;
export const baseCollection: Record<string, number> = Object.fromEntries(
  Object.entries({ ...heroes, ...cards }).filter(([, card]) => card.rarity === "base")
    .map(([id]) => [id, heroes[id] ? 1 : 3]),
);
const starters = {
  B: ["B01", "B02", "B03", "B04", "B05", "B08", "N01", "N02", "N04", "N05"],
  R: ["R01", "R02", "R03", "R04", "R05", "R06", "N01", "N03", "N04", "N05"],
  V: ["V01", "V03", "V04", "V05", "V06", "V07", "N01", "N02", "N04", "N05"],
};
export const starterDecks = (Object.keys(starters) as Faction[]).map((f) => ({
  name: factions[f].name, heroes: [1, 2, 3].map((n) => f + "P" + n),
  cards: starters[f].flatMap((id) => [id, id]),
}));

export function canUse(hero: Hero, card: Card) {
  return (card.faction === "N" || card.faction === hero.faction) &&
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
  return list.every((id) => {
    if (typeof id !== "string" || !Object.hasOwn(cards, id)) return false;
    counts[id] = (counts[id] ?? 0) + 1;
    return counts[id] <= deckLimit(id) && owned[id] >= counts[id] &&
      ids.some((heroId) => canUse(heroes[heroId], cards[id]));
  });
}

export function drawBooster(owned: Record<string, number>, randomInt: (max: number) => number) {
  const roll = randomInt(10000);
  const tier = roll < 7950 ? "common" : roll < 9950 ? "rare" : "ultra";
  const pool = Object.entries({ ...heroes, ...cards }).filter(([, item]) => item.rarity === tier).map(([id]) => id);
  const missing = pool.filter((id) => (owned[id] ?? 0) < deckLimit(id));
  const choices = missing.length ? missing : pool;
  return choices[randomInt(choices.length)];
}
