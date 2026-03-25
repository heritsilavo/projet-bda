"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type AuditNote = {
  id: number;
  operation: string;
  date: string;
  etudiantId: number;
  nom: string;
  matiere: string;
  noteAncien: number | null;
  noteNouveau: number | null;
  utilisateur: string;
};

const ADMIN_PASSWORD = "admin123";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [message, setMessage] = useState("");
  const [audit, setAudit] = useState<AuditNote[]>([]);

  async function fetchAudit() {
    try {
      const res = await fetch("/api/audit");
      if (!res.ok) throw new Error("Impossible de charger l'audit");
      const data = await res.json();
      setAudit(data);
    } catch (error) {
      setMessage("Erreur de chargement des données d'audit.");
    }
  }

  useEffect(() => {
    if (isAuthenticated) {
      fetchAudit();
    }
  }, [isAuthenticated]);

  const login = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      setMessage("Connexion admin réussie.");
    } else {
      setMessage("Mot de passe incorrect.");
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
    setPassword("");
    setMessage("Déconnecté.");
    setAudit([]);
  };

  const totalAjouts = audit.filter((a) => a.operation === "ajout").length;
  const totalModifs = audit.filter((a) => a.operation === "modification").length;
  const totalSupp = audit.filter((a) => a.operation === "suppression").length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-100 to-zinc-200 p-6">
      <div className="mx-auto max-w-7xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-md">
        <h1 className="text-3xl font-bold text-zinc-900">Admin - Audit Note</h1>
        <p className="mt-2 text-sm text-zinc-600">Accès sécurisé par mot de passe statique.</p>

        {isAuthenticated ? (
          <div className="mt-4 space-y-4">
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
              <span className="rounded-lg bg-green-100 px-3 py-1 text-zinc-800 transition-all duration-200">{message}</span>
              <button
                onClick={logout}
                className="rounded-lg bg-red-500 px-3 py-2 text-white transition-all duration-200 hover:bg-red-600"
              >
                Déconnexion
              </button>
              <Link
                href="/"
                className="rounded-lg bg-blue-600 px-3 py-2 text-white transition-all duration-200 hover:bg-blue-700"
              >
                Retour accueil
              </Link>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm text-sm text-zinc-800">
              <p>Nombre d'insertions : <strong>{totalAjouts}</strong></p>
              <p>Nombre de modifications : <strong>{totalModifs}</strong></p>
              <p>Nombre de suppressions : <strong>{totalSupp}</strong></p>
            </div>

            {audit.length === 0 ? (
              <p className="text-zinc-800">Aucune entrée dans la table d’audit pour l’instant.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-zinc-200 text-zinc-800">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Opération</th>
                      <th className="px-3 py-2">Étudiant</th>
                      <th className="px-3 py-2">Matière</th>
                      <th className="px-3 py-2">Ancienne note</th>
                      <th className="px-3 py-2">Nouvelle note</th>
                      <th className="px-3 py-2">Utilisateur</th>
                    </tr>
                  </thead>
                  <tbody>
                    {audit.map((a) => (
                      <tr key={a.id} className="border-t border-zinc-200 hover:bg-zinc-50 transition-all duration-200 even:bg-zinc-50">
                        <td className="px-3 py-1 text-zinc-800">{new Date(a.date).toLocaleString()}</td>
                        <td className="px-3 py-1 capitalize text-zinc-800">{a.operation}</td>
                        <td className="px-3 py-1 text-zinc-800">{a.nom}</td>
                        <td className="px-3 py-1 text-zinc-800">{a.matiere}</td>
                        <td className="px-3 py-1 text-zinc-800">{a.noteAncien ?? "-"}</td>
                        <td className="px-3 py-1 text-zinc-800">{a.noteNouveau ?? "-"}</td>
                        <td className="px-3 py-1 text-zinc-800">{a.utilisateur}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={login} className="mt-6 space-y-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <label className="block text-sm font-medium text-zinc-900">Mot de passe admin</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-800 placeholder:text-zinc-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all duration-200"
              placeholder="Entrez le mot de passe"
              autoComplete="current-password"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-white transition-all duration-200 hover:bg-blue-700"
              >
                Connexion
              </button>
              <Link
                href="/"
                className="flex-1 rounded-lg bg-zinc-300 px-3 py-2 text-zinc-800 transition-all duration-200 hover:bg-zinc-400"
              >
                Retour accueil
              </Link>
            </div>
            {message && <p className="text-sm text-red-600">{message}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
