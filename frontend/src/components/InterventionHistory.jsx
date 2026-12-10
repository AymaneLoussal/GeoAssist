function InterventionHistory({ entries }) {
  return <section className="mt-4"><h4 className="font-semibold">Historique</h4>
    {entries.length === 0 ? <p>Aucun historique.</p> : <ol className="space-y-2">{entries.map((entry, index) => <li key={index}>{entry.statut} — {entry.acteur?.nom || "Utilisateur indisponible"} — {new Date(entry.date).toLocaleString()}</li>)}</ol>}
  </section>;
}

export default InterventionHistory;
