import type { Card, CardType, Class, Faction, Hero, Race, Slot } from "./catalog";

export const proposalFactions = ["B", "R", "V"] as const satisfies readonly Faction[];
export const proposalTypes = ["Héros", "Action", "Objet", "Familier", "Sortilège", "Théurgie"] as const satisfies readonly ("Héros" | CardType)[];
export const proposalRaces = ["Humain", "Sylvain", "Esprit", "Jaguar", "Serpentin"] as const satisfies readonly Race[];
export const proposalClasses = ["Mage", "Combattant", "Maraudeur", "Prêtre"] as const satisfies readonly Class[];
export const proposalSlots = ["Arme", "Armure", "Bijou"] as const satisfies readonly Slot[];
export const proposalRarities = { base: "Base", common: "Courante", rare: "Rare", ultra: "Ultra rare", signature: "Signature" };
export const proposalStatuses = { pending: "En attente", accepted: "Acceptée", refused: "Refusée", to_revise: "À réviser" };
export const proposalBucket = "card-proposals";
export const proposalImageTypes = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
export const proposalImageLimit = 2 * 1024 * 1024;
export const proposalPageSize = 24;

export type ProposalStatus = keyof typeof proposalStatuses;
export type ProposalDraft = {
  name: string; faction: Faction; type: typeof proposalTypes[number]; slot: typeof proposalSlots[number] | null;
  rarity: Card["rarity"] | Hero["rarity"]; races: Race[]; classes: Class[];
  amin: number | null; amax: number | null; def: number | null; spi: number | null; hp: number | null;
  effect: string; flavor: string;
};
export type Proposal = ProposalDraft & {
  id: string; image_path: string | null; status: ProposalStatus; admin_comment: string | null;
  created_at: string; updated_at: string;
};
export type AdminProposal = Proposal & { author: { pseudo: string } | null; imageUrl?: string };
