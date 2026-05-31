"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  clearToken,
  createRepository,
  getCurrentUser,
  getHealth,
  getToken,
  HealthResponse,
  listRepositories,
  Repository,
  User,
} from "@/lib/api";

function StatusPill({ label, value }: { label: string; value: string }) {
  const isOk = value === "ok";

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className={isOk ? "mt-1 font-semibold text-emerald-300" : "mt-1 font-semibold text-amber-300"}>
        {value}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [repoUrl, setRepoUrl] = useState("https://github.com/tiangolo/fastapi");
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const totalRepos = repositories.length;

  const createdToday = useMemo(() => {
    const today = new Date().toDateString();
    return repositories.filter(
      (repo) => new Date(repo.created_at).toDateString() === today,
    ).length;
  }, [repositories]);

  async function refreshDashboard() {
    const [me, healthResponse, repos] = await Promise.all([
      getCurrentUser(),
      getHealth(),
      listRepositories(),
    ]);

    setUser(me);
    setHealth(healthResponse);
    setRepositories(repos);
  }

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }

    refreshDashboard()
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
        clearToken();
        router.replace("/login");
      })
      .finally(() => setIsLoading(false));
  }, [router]);

  async function handleCreateRepository(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError(null);
    setIsCreating(true);

    try {
      await createRepository(repoUrl);
      setRepoUrl("");
      await refreshDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create repository");
    } finally {
      setIsCreating(false);
    }
  }

  function handleLogout() {
    clearToken();
    router.push("/login");
  }

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-400">
        Loading workspace...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-8 text-slate-100">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col justify-between gap-5 border-b border-white/10 pb-6 md:flex-row md:items-center">
          <div>
            <div className="mb-3 inline-flex rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-200">
              Phase 1 Foundation
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-white md:text-5xl">
              RepoPilot AI
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400 md:text-base">
              Developer-tool SaaS foundation for repo ingestion, semantic code
              search, evidence-backed Q&A, PR diff review, and test impact analysis.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-300">
              {user?.email}
            </div>
            <button
              onClick={handleLogout}
              className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/[0.04]"
            >
              Logout
            </button>
          </div>
        </header>

        <section className="mt-8 grid gap-4 md:grid-cols-4">
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <div className="text-sm text-slate-400">Repositories</div>
            <div className="mt-2 text-3xl font-semibold text-white">{totalRepos}</div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <div className="text-sm text-slate-400">Created today</div>
            <div className="mt-2 text-3xl font-semibold text-white">{createdToday}</div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <div className="text-sm text-slate-400">Next feature</div>
            <div className="mt-2 text-lg font-semibold text-cyan-200">Safe cloning</div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <div className="text-sm text-slate-400">Evidence standard</div>
            <div className="mt-2 text-lg font-semibold text-emerald-200">File citations</div>
          </div>
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <h2 className="text-xl font-semibold text-white">Index a GitHub repository</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Phase 1 validates and stores the repository. Phase 2 will clone,
              filter, chunk, and index code.
            </p>

            <form onSubmit={handleCreateRepository} className="mt-6 space-y-4">
              <label className="block">
                <span className="text-sm text-slate-300">Public GitHub repo URL</span>
                <input
                  value={repoUrl}
                  onChange={(event) => setRepoUrl(event.target.value)}
                  placeholder="https://github.com/owner/repo"
                  className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none ring-cyan-400/40 transition placeholder:text-slate-600 focus:ring-4"
                />
              </label>

              {error ? (
                <div className="rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-200">
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={isCreating || !repoUrl.trim()}
                className="w-full rounded-2xl bg-cyan-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isCreating ? "Creating repository..." : "Create analysis job"}
              </button>
            </form>

            <div className="mt-6 rounded-2xl border border-white/10 bg-slate-950 p-4">
              <h3 className="text-sm font-semibold text-white">System status</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <StatusPill label="API" value={health?.status ?? "unknown"} />
                <StatusPill label="DB" value={health?.database ?? "unknown"} />
                <StatusPill label="Redis" value={health?.redis ?? "unknown"} />
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white">Repository workspace</h2>
                <p className="mt-2 text-sm text-slate-400">
                  Stored repos and queued analysis jobs appear here.
                </p>
              </div>
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
              {repositories.length === 0 ? (
                <div className="bg-slate-950 p-8 text-center text-sm text-slate-500">
                  No repositories yet. Add one to start the Phase 1 flow.
                </div>
              ) : (
                <div className="divide-y divide-white/10">
                  {repositories.map((repo) => (
                    <div
                      key={repo.id}
                      className="grid gap-3 bg-slate-950 p-5 md:grid-cols-[1fr_auto]"
                    >
                      <div>
                        <div className="font-semibold text-white">
                          {repo.owner}/{repo.name}
                        </div>
                        <a
                          href={repo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 block break-all text-sm text-cyan-300 hover:text-cyan-200"
                        >
                          {repo.url}
                        </a>
                        <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-400">
                          <span className="rounded-full border border-white/10 px-3 py-1">
                            files: {repo.file_count}
                          </span>
                          <span className="rounded-full border border-white/10 px-3 py-1">
                            bytes: {repo.total_bytes}
                          </span>
                          <span className="rounded-full border border-white/10 px-3 py-1">
                            created: {new Date(repo.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start md:justify-end">
                        <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1 text-xs font-medium text-amber-200">
                          {repo.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-4 text-sm leading-6 text-cyan-100">
              Next: Phase 2 will convert each created repository into an actual
              ingestion job with safe clone, file filtering, tree extraction,
              and progress updates.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
