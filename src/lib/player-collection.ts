import { withBaseCollection } from "./catalog";

export function playerCollection(owned: Record<string, number>) {
  return withBaseCollection(owned, process.env.FACTION_UNLOCK_ALL_CARDS !== "0");
}
