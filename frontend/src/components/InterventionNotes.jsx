import { useState } from "react";
import { addInterventionNote } from "../services/interventionService.js";

function InterventionNotes({ intervention, onUpdated }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    if (!text.trim()) {
      setError("Saisissez une observation.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await addInterventionNote(intervention._id, text.trim());
      setText("");
      await onUpdated();
    } catch {
      setError("Impossible d'ajouter cette observation.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <section className="mt-4 space-y-4 rounded-xl bg-white p-5">
      <h4 className="font-semibold">Observations</h4>
      {intervention.notes.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune observation.</p>
      ) : (
        <ul className="space-y-3">
          {intervention.notes.map((note) => (
            <li key={note._id} className="text-sm">
              {note.texte}{" "}
              <span className="text-slate-500">
                — {note.auteur?.nom} — {new Date(note.date).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
      {intervention.statut !== "terminee" && (
        <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
          <label htmlFor="note-text" className="w-full text-sm font-medium">
            Observation
          </label>
          <input
            id="note-text"
            value={text}
            maxLength={1000}
            onChange={(event) => setText(event.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2"
          />{" "}
          <button
            disabled={saving}
            className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Ajouter
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

export default InterventionNotes;
