import type { Metadata } from "next";
import "./style.css";

export const metadata: Metadata = { title: "FACTION | Jeu de cartes", description: "Trois factions. Trois champions. Un seul vainqueur." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
