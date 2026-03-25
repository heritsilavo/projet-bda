"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type UserType = "guest" | "admin" | "simple";

export default function Home() {
  const [userType, setUserType] = useState<UserType>("guest");

  useEffect(() => {
    const stored = localStorage.getItem("userType") as UserType | null;
    if (stored === "admin" || stored === "simple") {
      setUserType(stored);
    }
  }, []);

  const choose = (type: UserType) => {
    localStorage.setItem("userType", type);
    setUserType(type);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-100 to-zinc-200 p-6">
      <main className="mx-auto max-w-7xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-md">
        <h1 className="text-3xl font-bold text-zinc-900">Gestion des notes - Accueil</h1>
        <p className="mt-2 text-sm text-zinc-600">Bienvenue, choisissez votre rôle pour accéder à la section appropriée.</p>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <button
            onClick={() => choose("simple")}
            className="rounded-xl bg-blue-600 px-4 py-3 text-white transition-all duration-200 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Simple user
          </button>
          <button
            onClick={() => choose("admin")}
            className="rounded-xl bg-green-600 px-4 py-3 text-white transition-all duration-200 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            Admin
          </button>
          <button
            onClick={() => choose("guest")}
            className="rounded-xl bg-zinc-300 px-4 py-3 text-zinc-800 transition-all duration-200 hover:bg-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
          >
            Réinitialiser
          </button>
        </div>

        {userType !== "guest" && (
          <section className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50 p-5 shadow-sm">
            <p className="text-zinc-800">Vous êtes actuellement connecté en tant que : <strong className="text-zinc-900">{userType}</strong></p>
            <div className="mt-3 flex flex-wrap gap-3">
              {userType === "simple" ? (
                <Link
                  href="/user"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-white transition-all duration-200 hover:bg-blue-700"
                >
                  Aller à l’application user
                </Link>
              ) : (
                <Link
                  href="/admin"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-white transition-all duration-200 hover:bg-blue-700"
                >
                  Aller à l’application admin
                </Link>
              )}
              <button
                onClick={() => choose("guest")}
                className="rounded-lg bg-red-500 px-4 py-2 text-white transition-all duration-200 hover:bg-red-600"
              >
                Changer de rôle
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
