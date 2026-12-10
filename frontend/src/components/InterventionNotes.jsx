import { useState } from "react";
import { addInterventionNote } from "../services/interventionService.js";

function InterventionNotes({ intervention, onUpdated }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    if (!text.trim()) { setError("Saisissez une observation."); return; }
    setSaving(true); setError("");
    try { await addInterventionNote(intervention._id, text.trim()); setText(""); await onUpdated(); }
    catch { setError("Impossible d'ajouter cette observation."); }
    finally { setSaving(false); }
  };
  return <section className="mt-4 space-y-2"><h4 className="font-semibold">Observations</h4>
    {intervention.notes.length === 0 ? <p>Aucune observation.</p> : <ul>{intervention.notes.map((note) => <li key={note._id}>{note.texte} — {note.auteur?.nom} — {new Date(note.date).toLocaleString()}</li>)}</ul>}
    {intervention.statut !== "terminee" && <form onSubmit={submit}><label htmlFor="note-text">Observation</label> <input id="note-text" value={text} maxLength={1000} onChange={(event) => setText(event.target.value)} className="rounded border px-2 py-1" /> <button disabled={saving} className="rounded border px-2 py-1">Ajouter</button></form>}
    {error && <p role="alert">{error}</p>}
  </section>;
}

export default InterventionNotes;
