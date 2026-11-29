import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState, type FormEvent } from "react";
import { factions } from "../lib/catalog";
import {
  proposalBucket, proposalClasses, proposalFactions, proposalImageLimit, proposalImageTypes, proposalPageSize,
  proposalRaces, proposalRarities, proposalSlots, proposalStatuses, proposalTypes, type Proposal, type ProposalDraft,
} from "../lib/card-proposals";
import { CardFace } from "./card";

const empty: ProposalDraft = {
  name: "", faction: "B", type: "Action", slot: null, rarity: "base", races: [], classes: [],
  amin: 1, amax: 1, spi: 0, def: 0, hp: 1, effect: "", flavor: "",
};
const stats = [["spi", "Esprit"], ["amin", "Attaque min."], ["amax", "Attaque max."], ["def", "Défense"], ["hp", "Points de vie"]] as const;
const toggle = <T,>(list: T[], item: T) => list.includes(item) ? list.filter(x => x !== item) : [...list, item];
const date = (time: string) => new Date(time).toLocaleDateString("fr-FR");

export function CardCreator({ db, author }: { db: SupabaseClient; author: string }) {
  const [draft, setDraft] = useState(empty), [image, setImage] = useState<File>(), [imageUrl, setImageUrl] = useState<string>();
  const [proposals, setProposals] = useState<Proposal[]>([]), [offset, setOffset] = useState(0), [count, setCount] = useState(0);
  const [version, setVersion] = useState(0), [loading, setLoading] = useState(true), [listError, setListError] = useState(false);
  const [error, setError] = useState(""), [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  const hero = draft.type === "Héros";
  const set = <K extends keyof ProposalDraft>(key: K, value: ProposalDraft[K]) => setDraft(d => ({ ...d, [key]: value }));

  useEffect(() => {
    setImageUrl(undefined);
    if (!image) return;
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") setImageUrl(reader.result); };
    reader.onerror = () => setError("Impossible de lire l’illustration.");
    reader.readAsDataURL(image);
    return () => {
      reader.onload = null;
      reader.onerror = null;
      if (reader.readyState === FileReader.LOADING) reader.abort();
    };
  }, [image]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    void db.from("card_proposals").select("*", { count: "exact" }).eq("author_id", author)
      .order("created_at", { ascending: false }).order("id").range(offset, offset + proposalPageSize - 1)
      .abortSignal(controller.signal).then(result => {
        if (controller.signal.aborted) return;
        setListError(!!result.error);
        setProposals(result.data ?? []);
        setCount(result.count ?? 0);
        setLoading(false);
      });
    return () => controller.abort();
  }, [db, author, offset, version]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setMessage(""); setError("");
    if (!draft.name.trim() || !draft.effect.trim()) { setError("Indiquez un nom et un effet."); return; }
    if (hero && (!draft.races.length || !draft.classes.length)) { setError("Choisissez au moins une race et une classe pour le héros."); return; }
    if (hero && draft.amin! > draft.amax!) { setError("L’Attaque maximale doit être supérieure ou égale au minimum."); return; }
    setBusy(true);
    const bucket = db.storage.from(proposalBucket);
    let path: string | null = null;
    try {
      if (image) {
        const name = `${author}/${crypto.randomUUID()}.${proposalImageTypes[image.type as keyof typeof proposalImageTypes]}`;
        const upload = await bucket.upload(name, image);
        if (upload.error) { setError("Impossible d’envoyer l’illustration."); return; }
        path = name;
      }
      const result = await db.from("card_proposals").insert({
        ...draft, name: draft.name.trim(), effect: draft.effect.trim(), flavor: draft.flavor.trim(),
        ...(!hero && { amin: null, amax: null, def: null, spi: null, hp: null }), image_path: path,
      });
      if (result.error) throw result.error;
      setDraft(empty); setImage(undefined); form.reset();
      setOffset(0); setVersion(v => v + 1);
      setMessage("Proposition envoyée.");
    } catch {
      if (path) await bucket.remove([path]);
      setError("Impossible d’envoyer la proposition. Réessayez.");
    } finally { setBusy(false); }
  }

  return <>
    <section className="e-window account-window proposal-creator" aria-labelledby="creator-title">
      <header className="e-window-title"><img src="/ui/decks.webp" alt="" /><h2 id="creator-title">Créateur de cartes</h2></header>
      <div className="utility-body">
      <p>Imaginez une carte et envoyez-la pour avis. Les propositions ne sont pas ajoutées au jeu automatiquement.</p>
      <div className="proposal-workspace">
        <form className="proposal-form" onSubmit={submit}>
          <fieldset disabled={busy}>
            <div className="proposal-fields">
              <label>Nom de la carte<input required maxLength={70} value={draft.name} onChange={e => set("name", e.target.value)} /></label>
              <label>Faction<select value={draft.faction} onChange={e => set("faction", e.target.value as ProposalDraft["faction"])}>
                {proposalFactions.map(f => <option key={f} value={f}>{factions[f].name}</option>)}</select></label>
              <label>Type de carte<select value={draft.type} onChange={e => setDraft(d => ({ ...d, type: e.target.value as ProposalDraft["type"], slot: null, rarity: "base" }))}>
                {proposalTypes.map(t => <option key={t}>{t}</option>)}</select></label>
              <label>Rareté<select value={draft.rarity} onChange={e => set("rarity", e.target.value as ProposalDraft["rarity"])}>
                {(hero ? ["base", "ultra"] as const : ["base", "common", "rare", "signature"] as const).map(r =>
                  <option key={r} value={r}>{proposalRarities[r]}</option>)}</select></label>
              {draft.type === "Objet" && <label>Emplacement<select value={draft.slot ?? ""} onChange={e => set("slot", (e.target.value || null) as ProposalDraft["slot"])}>
                <option value="">Aucun</option>{proposalSlots.map(s => <option key={s}>{s}</option>)}</select></label>}
            </div>
            <fieldset className="proposal-choices"><legend>{hero ? "Races du héros" : "Races autorisées"}</legend>
              {proposalRaces.map(r => <label key={r}><input type="checkbox" checked={draft.races.includes(r)} onChange={() => set("races", toggle(draft.races, r))} />{r}</label>)}
            </fieldset>
            <fieldset className="proposal-choices"><legend>{hero ? "Classes du héros" : "Classes autorisées"}</legend>
              {proposalClasses.map(c => <label key={c}><input type="checkbox" checked={draft.classes.includes(c)} onChange={() => set("classes", toggle(draft.classes, c))} />{c}</label>)}
            </fieldset>
            {hero && <div className="proposal-fields">{stats.map(([key, label]) =>
              <label key={key}>{label}<input required type="number" min={key === "hp" ? 1 : 0} max={99} value={draft[key] ?? ""} onChange={e => set(key, Number.isNaN(e.target.valueAsNumber) ? null : e.target.valueAsNumber)} /></label>
            )}</div>}
            <label>Texte d’effet<textarea required rows={4} maxLength={2000} value={draft.effect} onChange={e => set("effect", e.target.value)} /></label>
            <label>Texte d’ambiance (facultatif)<textarea rows={2} maxLength={500} value={draft.flavor} onChange={e => set("flavor", e.target.value)} /></label>
            <label>Illustration (facultative)<input type="file" accept={Object.keys(proposalImageTypes).join(",")} onChange={e => {
              const file = e.target.files?.[0];
              if (file && (!file.size || file.size > proposalImageLimit || !Object.hasOwn(proposalImageTypes, file.type))) {
                e.target.value = ""; setImage(undefined); setError("Illustration : choisissez un PNG, JPEG ou WebP de 2 Mo maximum.");
              } else { setImage(file); setError(""); }
            }} /></label>
            <button type="submit" className="e-btn-gold">Envoyer la proposition</button>
          </fieldset>
          {error && <p role="alert" className="error">{error}</p>}
          {message && <p role="status">{message}</p>}
        </form>
        <aside className="proposal-preview" aria-label="Aperçu de la carte"><h3>Aperçu</h3><CardFace proposal={draft} imageUrl={imageUrl} expanded /></aside>
      </div>
      </div>
    </section>
    <section className="e-window account-window proposal-list" aria-labelledby="owner-proposals-title">
      <header className="e-window-title"><img src="/ui/decks.webp" alt="" /><h2 id="owner-proposals-title">Mes propositions</h2></header>
      <div className="utility-body">
      {loading ? <p>Chargement…</p> : listError ? <p role="alert">Impossible de charger vos propositions.</p> :
        !proposals.length ? <p>Aucune proposition pour le moment.</p> : proposals.map(p => <article key={p.id}>
          <h3>{p.name}</h3>
          <p>{factions[p.faction].name} · {p.type} · <time dateTime={p.created_at}>{date(p.created_at)}</time> · <strong>{proposalStatuses[p.status]}</strong></p>
          {p.admin_comment && <p className="proposal-note">Commentaire : {p.admin_comment}</p>}
        </article>)}
      <ProposalPages offset={offset} count={count} change={setOffset} />
      </div>
    </section>
  </>;
}

export function ProposalPages({ offset, count, change }: { offset: number; count: number; change: (offset: number) => void }) {
  if (offset === 0 && count <= proposalPageSize) return null;
  return <div className="toolbar">
    <button disabled={offset === 0} onClick={() => change(offset - proposalPageSize)}>Page précédente</button>
    <button disabled={offset + proposalPageSize >= count} onClick={() => change(offset + proposalPageSize)}>Page suivante</button>
  </div>;
}
