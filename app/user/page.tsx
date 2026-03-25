"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Etudiant = { id: number; nom: string; moyenne: number; notes: any[] };
type Matiere = { id: number; design: string; coef: number; notes: any[] };
type Note = { id: number; etudiantId: number; matiereId: number; note: number };

export default function UserPage() {
  const [etudiants, setEtudiants] = useState<Etudiant[]>([]);
  const [matieres, setMatieres] = useState<Matiere[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [userType, setUserType] = useState<"guest" | "simple" | "admin">("guest");

  const [etudiantNom, setEtudiantNom] = useState("");
  const [editEtudiantId, setEditEtudiantId] = useState<number | null>(null);

  const [matiereDesign, setMatiereDesign] = useState("");
  const [matiereCoef, setMatiereCoef] = useState(1);
  const [editMatiereId, setEditMatiereId] = useState<number | null>(null);

  const [selectedEtudiantId, setSelectedEtudiantId] = useState<number | null>(null);
  const [selectedMatiereId, setSelectedMatiereId] = useState<number | null>(null);
  const [noteValue, setNoteValue] = useState(0);
  const [editNoteId, setEditNoteId] = useState<number | null>(null);

  const [message, setMessage] = useState("");

  const loadData = async () => {
    try {
      const [eRes, mRes, nRes] = await Promise.all([
        fetch("/api/etudiants"),
        fetch("/api/matieres"),
        fetch("/api/notes"),
      ]);
      setEtudiants(await eRes.json());
      setMatieres(await mRes.json());
      setNotes(await nRes.json());

      const stored = localStorage.getItem("userType");
      if (stored === "simple" || stored === "admin") setUserType(stored);
    } catch {
      setMessage("Erreur de chargement");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const refresh = async () => {
    await loadData();
    setMessage("");
  };

  const notesAvecLibelles = useMemo(() => {
    return notes.map(note => {
      const etudiant = etudiants.find(e => e.id === note.etudiantId);
      const matiere = matieres.find(m => m.id === note.matiereId);
      return {
        ...note,
        etudiantNom: etudiant?.nom || 'Inconnu',
        matiereDesign: matiere?.design || 'Inconnue',
      };
    });
  }, [notes, etudiants, matieres]);

  const handleEtudiantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!etudiantNom.trim()) return;

    await fetch(
      editEtudiantId ? `/api/etudiants?id=${editEtudiantId}` : "/api/etudiants",
      {
        method: editEtudiantId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom: etudiantNom }),
      }
    );

    setEtudiantNom("");
    setEditEtudiantId(null);
    await refresh();
  };

  const handleDeleteEtudiant = async (id: number) => {
    if (!confirm("Supprimer ?")) return;
    await fetch(`/api/etudiants?id=${id}`, { method: "DELETE" });
    await refresh();
  };

  const handleDeleteMatiere = async (id: number) => {
    if (!confirm("Supprimer ?")) return;
    await fetch(`/api/matieres?id=${id}`, { method: "DELETE" });
    await refresh();
  };

  const handleDeleteNote = async (id: number) => {
    if (!confirm("Supprimer ?")) return;
    await fetch(`/api/notes?id=${id}`, { method: "DELETE" });
    await refresh();
  };

  const handleMatiereSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matiereDesign.trim()) return;

    await fetch(
      editMatiereId ? `/api/matieres?id=${editMatiereId}` : "/api/matieres",
      {
        method: editMatiereId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ design: matiereDesign, coef: matiereCoef }),
      }
    );

    setMatiereDesign("");
    setMatiereCoef(1);
    setEditMatiereId(null);
    await refresh();
  };

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEtudiantId || !selectedMatiereId) return;

    await fetch(
      editNoteId ? `/api/notes?id=${editNoteId}` : "/api/notes",
      {
        method: editNoteId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          etudiantId: selectedEtudiantId,
          matiereId: selectedMatiereId,
          note: noteValue,
        }),
      }
    );

    setSelectedEtudiantId(null);
    setSelectedMatiereId(null);
    setNoteValue(0);
    setEditNoteId(null);
    await refresh();
  };

  const handleEditNote = (note: Note) => {
    setSelectedEtudiantId(note.etudiantId);
    setSelectedMatiereId(note.matiereId);
    setNoteValue(note.note);
    setEditNoteId(note.id);
  };

  const handleCancelEdit = () => {
    setSelectedEtudiantId(null);
    setSelectedMatiereId(null);
    setNoteValue(0);
    setEditNoteId(null);
    setEditEtudiantId(null);
    setEtudiantNom("");
    setEditMatiereId(null);
    setMatiereDesign("");
    setMatiereCoef(1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-100 to-zinc-200 p-6">
      <div className="mx-auto max-w-7xl bg-white rounded-2xl shadow-lg p-6">

        {/* HEADER */}
        <header className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">Dashboard</h1>
            <p className="text-sm text-zinc-600">Gestion académique</p>
          </div>

          <div className="flex gap-2">
            <Link href="/" className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">
              Accueil
            </Link>
            <Link href="/admin" className="bg-rose-500 text-white px-4 py-2 rounded-lg hover:bg-rose-600 transition">
              Admin
            </Link>
          </div>
        </header>

        {/* MESSAGE */}
        {message && (
          <div className="mb-4 bg-blue-50 border border-blue-200 text-blue-800 px-4 py-2 rounded-lg">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

          {/* ETUDIANTS */}
          <section className="bg-white border border-zinc-200 rounded-xl shadow p-4">
            <h2 className="text-lg font-semibold text-zinc-800">Étudiants</h2>

            <form onSubmit={handleEtudiantSubmit} className="mt-3 space-y-2">
              <div>
                <label className="block text-sm font-medium text-zinc-700">Nom de l'étudiant</label>
                <input
                  value={etudiantNom}
                  onChange={(e) => setEtudiantNom(e.target.value)}
                  placeholder="Nom étudiant"
                  className="w-full bg-white text-zinc-800 border border-zinc-300 px-3 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="flex gap-2">
                <button className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700">
                  {editEtudiantId ? "Modifier" : "Ajouter"}
                </button>
                {editEtudiantId && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600"
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>

            <ul className="mt-4 space-y-2">
              {etudiants.map((e) => (
                <li key={e.id} className="flex justify-between items-center p-2 rounded hover:bg-zinc-100 text-zinc-800">
                  <span>
                    {e.nom}
                    <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded font-medium">
                      {e.moyenne.toFixed(2)}
                    </span>
                  </span>

                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditEtudiantId(e.id);
                        setEtudiantNom(e.nom);
                      }}
                      className="bg-yellow-400 text-black px-2 py-1 rounded text-xs"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDeleteEtudiant(e.id)}
                      className="bg-red-500 text-white px-2 py-1 rounded text-xs"
                    >
                      X
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* MATIERES */}
          <section className="bg-white border border-zinc-200 rounded-xl shadow p-4">
            <h2 className="text-lg font-semibold text-zinc-800">Matières</h2>

            <form onSubmit={handleMatiereSubmit} className="mt-3 space-y-2">
              <div>
                <label className="block text-sm font-medium text-zinc-700">Nom de la matière</label>
                <input
                  value={matiereDesign}
                  onChange={(e) => setMatiereDesign(e.target.value)}
                  placeholder="Nom matière"
                  className="w-full bg-white text-zinc-800 border border-zinc-300 px-3 py-2 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700">Coefficient</label>
                <input
                  type="number"
                  value={matiereCoef}
                  onChange={(e) => setMatiereCoef(Number(e.target.value))}
                  className="w-full bg-white text-zinc-800 border border-zinc-300 px-3 py-2 rounded-lg"
                />
              </div>
              <div className="flex gap-2">
                <button className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700">
                  {editMatiereId ? "Modifier" : "Ajouter"}
                </button>
                {editMatiereId && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600"
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>

            <ul className="mt-4 space-y-2">
              {matieres.map((m) => (
                <li key={m.id} className="flex justify-between items-center p-2 rounded hover:bg-zinc-100 text-zinc-800">
                  <span>
                    {m.design}
                    <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded font-medium">
                      Coef: {m.coef}
                    </span>
                  </span>

                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditMatiereId(m.id);
                        setMatiereDesign(m.design);
                        setMatiereCoef(m.coef);
                      }}
                      className="bg-yellow-400 text-black px-2 py-1 rounded text-xs"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDeleteMatiere(m.id)}
                      className="bg-red-500 text-white px-2 py-1 rounded text-xs"
                    >
                      X
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* NOTES */}
          <section className="bg-white border border-zinc-200 rounded-xl shadow p-4">
            <h2 className="text-lg font-semibold text-zinc-800">Notes</h2>

            <form onSubmit={handleNoteSubmit} className="mt-3 space-y-2">
              <div>
                <label className="block text-sm font-medium text-zinc-700">Étudiant</label>
                <select
                  value={selectedEtudiantId || ""}
                  onChange={(e) => setSelectedEtudiantId(Number(e.target.value) || null)}
                  className="w-full bg-white text-zinc-800 border border-zinc-300 px-3 py-2 rounded-lg"
                >
                  <option value="">Sélectionner un étudiant</option>
                  {etudiants.map(e => <option key={e.id} value={e.id}>{e.nom}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700">Matière</label>
                <select
                  value={selectedMatiereId || ""}
                  onChange={(e) => setSelectedMatiereId(Number(e.target.value) || null)}
                  className="w-full bg-white text-zinc-800 border border-zinc-300 px-3 py-2 rounded-lg"
                >
                  <option value="">Sélectionner une matière</option>
                  {matieres.map(m => <option key={m.id} value={m.id}>{m.design}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700">Note</label>
                <input
                  type="number"
                  value={noteValue}
                  onChange={(e) => setNoteValue(Number(e.target.value))}
                  className="w-full bg-white text-zinc-800 border border-zinc-300 px-3 py-2 rounded-lg"
                />
              </div>

              <div className="flex gap-2">
                <button className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700">
                  {editNoteId ? "Modifier" : "Ajouter"}
                </button>
                {editNoteId && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600"
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>

            <div className="mt-4 max-h-[250px] overflow-auto border border-zinc-200 rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-zinc-200 text-zinc-800">
                  <tr>
                    <th className="p-2">Étudiant</th>
                    <th className="p-2">Matière</th>
                    <th className="p-2">Note</th>
                    <th className="p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {notesAvecLibelles.map((n) => (
                    <tr key={n.id} className="border-t hover:bg-zinc-50 text-zinc-800">
                      <td className="p-2">{n.etudiantNom}</td>
                      <td className="p-2">{n.matiereDesign}</td>
                      <td className="p-2">{n.note}</td>
                      <td className="p-2 flex gap-2">
                        <button
                          onClick={() => handleEditNote(n)}
                          className="bg-yellow-400 text-black px-2 py-1 rounded text-xs"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteNote(n.id)}
                          className="bg-red-500 text-white px-2 py-1 rounded text-xs"
                        >
                          X
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <footer className="mt-6 text-sm text-zinc-700">
          Utilisateur : <strong>{userType}</strong>
        </footer>
      </div>
    </div>
  );
}