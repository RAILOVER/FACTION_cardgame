export type Faction = "B" | "R" | "V";
export type Class = "Mage" | "Combattant" | "Maraudeur" | "Prêtre";
export type Slot = "Arme" | "Armure" | "Bijou" | "Familier";
export type CardType = "Action" | "Objet" | "Familier" | "Sortilège" | "Théurgie";
export type Deck = { name: string; heroes: string[]; cards: string[] };
export type Hero = { name: string; faction: Faction; rarity: "base" | "ultra"; class: Class; amin: number; amax: number; def: number; spi: number; hp: number; ability: string; flavor: string };
export type Card = { name: string; faction: Faction | "N"; rarity: "base" | "common" | "rare"; type: CardType; slot?: Slot; unique: boolean; zone: boolean; restriction?: Class; text: string };

export const factions: Record<Faction, { name: string; theme: string }> = {
  B: { name: "La Tour d’Ophir", theme: "Mages des livres vivants et des glyphes interdits." },
  R: { name: "Skald", theme: "Les clans des fjords de cendre forgent leurs serments dans le fer." },
  V: { name: "Xibalba", theme: "Les gardiens-jaguars veillent sur les passages du monde des esprits." },
};

export const heroes: Record<string, Hero> = {

  BP1: {"name":"Ilyr","faction":"B","rarity":"base","class":"Mage","amin":3,"amax":5,"def":2,"spi":2,"hp":12,"ability":"T1/T4 : Esprit +1.","flavor":"Chaque page qu’il tourne fait cliqueter une serrure de la Tour."},
  BP2: {"name":"Miren","faction":"B","rarity":"base","class":"Mage","amin":4,"amax":6,"def":1,"spi":2,"hp":13,"ability":"T2/T5 : Attaque +2.","flavor":"Elle restaure les grimoires que l’encre a commencé à dévorer."},
  BP3: {"name":"Oris","faction":"B","rarity":"base","class":"Mage","amin":3,"amax":4,"def":2,"spi":3,"hp":12,"ability":"En défense, au début du combat : Défense +1. T3/T6 : Attaque +1.","flavor":"Il escorte les lecteurs jusque dans les étages qui n’existent pas encore."},
  BP4: {"name":"Sygil","faction":"B","rarity":"ultra","class":"Mage","amin":4,"amax":5,"def":1,"spi":3,"hp":12,"ability":"T2/T5 : sa première carte offensive du combat gagne +1 puissance magique contre l’adversaire du duel uniquement.","flavor":"Il écrit les signes à la pointe d’un orage enfermé dans une fiole."},
  BP5: {"name":"Veyra","faction":"B","rarity":"ultra","class":"Mage","amin":3,"amax":5,"def":3,"spi":1,"hp":12,"ability":"En défense, au début du combat : Esprit +1. T3/T6 : Défense +1.","flavor":"Elle garde le livre qui prédit la mort de son lecteur."},
  BP6: {"name":"Aster","faction":"B","rarity":"ultra","class":"Mage","amin":3,"amax":5,"def":1,"spi":2,"hp":14,"ability":"T1/T4 : en fin de combat, se soigne de 2 PV si aucun Sortilège à dégâts immédiats n’a résolu pour elle ce combat.","flavor":"Il écoute les livres rêver dans le silence des combles."},
  RP1: {"name":"Hald","faction":"R","rarity":"base","class":"Combattant","amin":5,"amax":7,"def":2,"spi":1,"hp":14,"ability":"Arme → Action. T1/T4 : Attaque +1.","flavor":"Il forge ses haches au-dessus du fjord où la montagne saigne."},
  RP2: {"name":"Brynja","faction":"R","rarity":"base","class":"Combattant","amin":4,"amax":6,"def":3,"spi":1,"hp":14,"ability":"Armure → Action. T2/T5 : Défense +1.","flavor":"Son bouclier porte un serment pour chaque équipage qu’elle a ramené."},
  RP3: {"name":"Yrsa","faction":"R","rarity":"base","class":"Maraudeur","amin":5,"amax":7,"def":2,"spi":1,"hp":13,"ability":"Maraudeur contre Mage. T3/T6 : Esprit +1.","flavor":"Elle lit les chemins ouverts dans la cendre comme un corbeau lit le vent."},
  RP4: {"name":"Styr","faction":"R","rarity":"ultra","class":"Combattant","amin":6,"amax":8,"def":1,"spi":0,"hp":14,"ability":"Arme → Action. T3/T6 : Défense +2.","flavor":"On l’entend rire quand une rune de fureur mord sa peau."},
  RP5: {"name":"Runa","faction":"R","rarity":"ultra","class":"Combattant","amin":4,"amax":5,"def":3,"spi":2,"hp":13,"ability":"Armure → Action. T1/T4 : Attaque +2.","flavor":"Elle sait graver la rune qui permet aux portes de tenir contre la mer."},
  RP6: {"name":"Ulfr","faction":"R","rarity":"ultra","class":"Maraudeur","amin":4,"amax":7,"def":2,"spi":2,"hp":12,"ability":"Maraudeur contre Prêtre. T2/T5 : Défense +1.","flavor":"Aucun guetteur ne l’a vu entrer ; tous ont entendu son corbeau."},
  VP1: {"name":"Balam","faction":"V","rarity":"base","class":"Combattant","amin":5,"amax":7,"def":2,"spi":1,"hp":14,"ability":"Familier → Action. T1/T4 : Défense +1.","flavor":"Un jaguar lui a prêté son regard pour une seule saison qui ne finit pas."},
  VP2: {"name":"Sak","faction":"V","rarity":"base","class":"Prêtre","amin":3,"amax":5,"def":2,"spi":2,"hp":13,"ability":"T2/T5 : Esprit +1.","flavor":"Il rend chaque nom offert au cénote à la famille qui l’a perdu."},
  VP3: {"name":"Ixïm","faction":"V","rarity":"base","class":"Mage","amin":3,"amax":5,"def":1,"spi":3,"hp":12,"ability":"T3/T6 : Défense +2.","flavor":"Il parle à la forêt par les graines qu’il sème au bord des portes."},
  VP4: {"name":"Kaan","faction":"V","rarity":"ultra","class":"Combattant","amin":4,"amax":7,"def":3,"spi":0,"hp":13,"ability":"Familier → Action. T2/T5 : sur sa frappe, inflige 1 dégât direct supplémentaire à la cible si sa frappe physique inflige au moins 1 dégât.","flavor":"Les racines du kapok se replient à son passage comme devant un ancien."},
  VP5: {"name":"Chaak","faction":"V","rarity":"ultra","class":"Prêtre","amin":3,"amax":4,"def":2,"spi":3,"hp":12,"ability":"T1/T4 : sa première Théurgie qui soigne ce combat soigne 1 PV de plus (même cible).","flavor":"Elle appelle la pluie pour que les morts retrouvent l’odeur de la terre."},
  VP6: {"name":"Ek","faction":"V","rarity":"ultra","class":"Mage","amin":4,"amax":6,"def":2,"spi":1,"hp":13,"ability":"T3/T6 : Esprit +2.","flavor":"Il compte les étoiles qu’on ne voit que depuis le fond du cénote."},
};

export const cards: Record<string, Card> = {
  N01: {"name":"Heurt","faction":"N","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Attaque +2."},
  N02: {"name":"Parade","faction":"N","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Défense +2."},
  N03: {"name":"Sang-froid","faction":"N","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Esprit +2."},
  N04: {"name":"Baume gris","faction":"N","rarity":"base","type":"Objet","unique":false,"zone":false,"text":"Après les coups, votre personnage se soigne de 3 PV."},
  N05: {"name":"Dénouer","faction":"N","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Choisissez un Objet ou Familier visible attaché au combattant adverse lors de l’engagement ; défaussez-le s’il est encore attaché."},
  N06: {"name":"Contrepas","faction":"N","rarity":"base","type":"Action","unique":false,"zone":false,"text":"En défense : Défense +1 et Attaque +1. À l’initiative : Attaque +1."},
  B01: {"name":"Sceau vif","faction":"B","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Inflige 5 dégâts magiques à l’adversaire du duel."},
  B02: {"name":"Folio brisé","faction":"B","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Inflige 6 dégâts magiques à l’adversaire du duel. Ne peut pas ouvrir un Enchaînement."},
  B03: {"name":"Encre froide","faction":"B","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Inflige 3 dégâts magiques à l’adversaire du duel puis lui donne Attaque −1."},
  B04: {"name":"Aegide","faction":"B","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Votre personnage gagne Défense +2."},
  B05: {"name":"Clair-signe","faction":"B","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Votre personnage gagne Esprit +2."},
  B06: {"name":"Monocle","faction":"B","rarity":"base","type":"Objet","slot":"Bijou","unique":false,"zone":false,"text":"Persistant, immédiat : Esprit +1."},
  B07: {"name":"Pluie d’encre","faction":"B","rarity":"base","type":"Sortilège","unique":true,"zone":true,"text":"Inflige 3 dégâts magiques à chaque adversaire vivant, y compris hors combat."},
  B08: {"name":"Compas d’or","faction":"B","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Si le personnage adverse a Esprit 2 ou plus à la résolution, Attaque +3 ; sinon Attaque +1."},
  B09: {"name":"Glyphe pâle","faction":"B","rarity":"common","type":"Sortilège","unique":false,"zone":false,"text":"Esprit adverse −1 ; votre personnage gagne Esprit +1."},
  B10: {"name":"Biffure","faction":"B","rarity":"common","type":"Action","unique":false,"zone":false,"text":"L’Attaque adverse baisse de 2 si le combattant adverse porte un Objet ou un Familier à la résolution ; sinon de 1."},
  B11: {"name":"Page d’aube","faction":"B","rarity":"rare","type":"Sortilège","unique":true,"zone":false,"text":"Si vous êtes à l’initiative, 5 dégâts magiques à l’adversaire du duel ; sinon 3 et Défense +1 pour votre personnage."},
  B12: {"name":"Lentille d’Ophir","faction":"B","rarity":"rare","type":"Objet","slot":"Bijou","unique":true,"zone":false,"text":"Persistant après les coups : Défense +1 et, si son porteur est en défense, Esprit +1."},
  R01: {"name":"Hache de scorie","faction":"R","rarity":"base","type":"Objet","slot":"Arme","unique":false,"zone":false,"text":"Persistant après les coups : Attaque +2."},
  R02: {"name":"Broigne","faction":"R","rarity":"base","type":"Objet","slot":"Armure","unique":false,"zone":false,"restriction":"Combattant","text":"Persistant après les coups : Défense +1. À sa pose, immédiatement : Esprit +1 ce combat (indépendant de l’armure)."},
  R03: {"name":"Marteau noir","faction":"R","rarity":"base","type":"Objet","slot":"Arme","unique":false,"zone":false,"restriction":"Combattant","text":"Persistant après les coups : Attaque +1, Défense +1."},
  R04: {"name":"Furie","faction":"R","rarity":"base","type":"Action","unique":false,"zone":false,"text":"À l’initiative : Attaque +3, Défense −1. En défense : Attaque +1."},
  R05: {"name":"Retour du fer","faction":"R","rarity":"base","type":"Action","unique":false,"zone":false,"text":"En défense : Attaque +2 et Défense +1. À l’initiative : Défense +1."},
  R06: {"name":"Plume de corbeau","faction":"R","rarity":"base","type":"Objet","slot":"Bijou","unique":false,"zone":false,"text":"Persistant, immédiat : Esprit +1."},
  R07: {"name":"Entaille","faction":"R","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Attaque +1 ; après les coups, si votre frappe a infligé au moins 3 dégâts physiques, infligez 1 dégât direct à l’adversaire du duel."},
  R08: {"name":"Nœud de guerre","faction":"R","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Défense +2 si votre personnage ne porte pas d’Armure à la résolution, sinon Esprit +2."},
  R09: {"name":"Crochet de forge","faction":"R","rarity":"common","type":"Objet","slot":"Arme","unique":false,"zone":false,"text":"Persistant après les coups : Attaque +1 ; pendant les combats où le porteur est à l’initiative, Défense +1."},
  R10: {"name":"Chant de braise","faction":"R","rarity":"common","type":"Action","unique":false,"zone":false,"text":"Esprit +2 ; Défense −1 ce combat si votre personnage est à l’initiative."},
  R11: {"name":"Pas du fjord","faction":"R","rarity":"rare","type":"Action","unique":true,"zone":false,"text":"Attaque +2 si votre personnage porte une Arme à la résolution, même non encore activée ; sinon Défense +2. Après les coups, se soigne de 1 PV."},
  R12: {"name":"Heaume runique","faction":"R","rarity":"rare","type":"Objet","slot":"Armure","unique":true,"zone":false,"text":"Persistant après les coups : Esprit +2, pas de Défense."},
  V01: {"name":"Coati gardien","faction":"V","rarity":"base","type":"Familier","slot":"Familier","unique":false,"zone":false,"text":"Persistant après les coups : Défense +1."},
  V02: {"name":"Hibou du seuil","faction":"V","rarity":"base","type":"Familier","slot":"Familier","unique":false,"zone":false,"text":"Persistant après les coups : Esprit +1."},
  V03: {"name":"Eau du cénote","faction":"V","rarity":"base","type":"Théurgie","unique":false,"zone":false,"text":"Après les coups, soigne de 3 PV votre personnage ou un allié hors combat, désigné à l’engagement."},
  V04: {"name":"Voix d’obsidienne","faction":"V","rarity":"base","type":"Théurgie","unique":false,"zone":false,"text":"Inflige 3 dégâts magiques à l’adversaire du duel."},
  V05: {"name":"Sève sacrée","faction":"V","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Inflige 4 dégâts magiques à l’adversaire du duel puis ce dernier perd 1 Défense."},
  V06: {"name":"Peau de kapok","faction":"V","rarity":"base","type":"Sortilège","unique":false,"zone":false,"text":"Défense +2 ; après les coups, votre personnage se soigne de 1 PV."},
  V07: {"name":"Lianes","faction":"V","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Attaque +1 ; inflige 1 dégât direct à un adversaire hors combat, choisi à l’engagement. Sans adversaire hors combat vivant, ce second effet est ignoré ; la carte reste jouable."},
  V08: {"name":"Vœu de jade","faction":"V","rarity":"base","type":"Action","unique":false,"zone":false,"text":"Défense +1 ; après les coups, votre personnage se soigne de 2 PV s’il porte toujours un Familier."},
  V09: {"name":"Souffle du dieu","faction":"V","rarity":"common","type":"Théurgie","unique":false,"zone":false,"text":"L’adversaire du duel gagne Attaque −1 ; votre personnage Esprit +1."},
  V10: {"name":"Lichen parlant","faction":"V","rarity":"common","type":"Sortilège","unique":false,"zone":false,"text":"Inflige 3 dégâts magiques à l’adversaire du duel ; s’il est le seul adversaire vivant, inflige 4 à la place."},
  V11: {"name":"Serpent-plume","faction":"V","rarity":"rare","type":"Familier","slot":"Familier","unique":true,"zone":false,"text":"Persistant après les coups : au début des combats suivants où le porteur est en défense, il gagne Défense +1 et se soigne de 1 PV."},
  V12: {"name":"Veille du jaguar","faction":"V","rarity":"rare","type":"Action","unique":true,"zone":false,"text":"Attaque +1 à l’initiative ou Défense +1 en défense ; après les coups, soigne de 2 PV un allié hors combat choisi à l’engagement. L’effet de soin est ignoré s’il n’y en a pas ; la carte reste jouable."},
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
    (!card.restriction || card.restriction === hero.class) &&
    (card.type !== "Sortilège" || hero.class === "Mage") &&
    (card.type !== "Théurgie" || hero.class === "Prêtre");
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
