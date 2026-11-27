import { useEffect, useRef, useState, type FormEvent } from "react";

const send = async (body: object, token?: string) => {
  const response = await fetch("/api/recovery", {
    method: "POST", body: JSON.stringify(body),
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
};

export const issueRecoveryCode = async (token: string): Promise<string> => (await send({ action: "generate" }, token)).code;

export function RecoveryForm({ close }: { close: () => void }) {
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [done, setDone] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (data.get("password") !== data.get("confirmation")) {
      setMessage("Les deux mots de passe doivent être identiques.");
      return;
    }
    setMessage(""); setBusy(true);
    try {
      await send({ action: "reset", identifier: data.get("identifier"), code: data.get("recovery"), password: data.get("password") });
      setDone(true);
    } catch (error) {
      setMessage((error as Error).message || "Récupération momentanément indisponible.");
    } finally { setBusy(false); }
  }
  return <section className="panel auth recovery-form">
    <h2>Mot de passe oublié</h2>
    {done ? <p role="status">Mot de passe modifié. Vous pouvez vous reconnecter.</p> : <form onSubmit={submit}>
      <label>Identifiant<input name="identifier" autoComplete="username" minLength={2} maxLength={24} required /></label>
      <label>Code de récupération<input name="recovery" autoComplete="off" spellCheck={false} required /></label>
      <label>Nouveau mot de passe<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required /></label>
      <label>Confirmer le nouveau mot de passe<input name="confirmation" type="password" autoComplete="new-password" minLength={8} maxLength={72} required /></label>
      {message && <p className="error" role="alert">{message}</p>}
      <button className="primary" disabled={busy}>Réinitialiser le mot de passe</button>
    </form>}
    <button className="subtle" onClick={close}>Retour à la connexion</button>
  </section>;
}

export function RecoveryCode({ code, dismiss }: { code: string; dismiss: () => void }) {
  const [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const panel = dialog.current;
    panel?.showModal();
    return () => panel?.close();
  }, []);
  return <dialog ref={dialog} className="panel recovery-code" aria-label="Votre code de récupération" onCancel={e => e.preventDefault()}>
    <h2>Code de récupération</h2>
    <p>Conservez ce code en lieu sûr. Il n’est affiché qu’une fois et remplace tout ancien code.</p>
    <output className="code">{code}</output>
    <div className="toolbar">
      <button type="button" onClick={() => void navigator.clipboard.writeText(code).then(() => setCopied(true)).catch(() => setCopied(false))}>{copied ? "Copié" : "Copier le code de récupération"}</button>
      <button type="button" onClick={dismiss}>J’ai noté ce code</button>
    </div>
  </dialog>;
}
