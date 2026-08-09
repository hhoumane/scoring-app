"use client";

import { use, useCallback, useEffect, useState } from "react";

type JurorProgress = {
  id: string;
  name: string;
  scoresSubmitted: number;
  totalTeams: number;
};
type TeamProgress = {
  id: string;
  name: string;
  pointsAssigned: number;
  hasVoted: boolean;
};
type Ranked = {
  id: string;
  name: string;
  avgJurorScore: number;
  avgTeamScore: number;
  finalScore: number;
  rank: number;
  tied: boolean;
};
type LiveData = {
  name: string;
  status: "draft" | "active" | "closed";
  teamScoreBudget: number;
  jurorCompletion: JurorProgress[];
  teamCompletion: TeamProgress[];
  ranking: Ranked[] | null;
};

const RANK_STYLES: Record<number, string> = {
  1: "text-amber-500",
  2: "text-zinc-400",
  3: "text-amber-700",
};

const PODIUM_STYLES: Record<
  number,
  { medal: string; block: string; number: string; height: string; order: string }
> = {
  1: {
    medal: "🥇",
    block: "bg-amber-400 dark:bg-amber-500",
    number: "text-amber-900",
    height: "h-24 sm:h-44",
    order: "sm:order-2",
  },
  2: {
    medal: "🥈",
    block: "bg-zinc-300 dark:bg-zinc-600",
    number: "text-zinc-600 dark:text-zinc-200",
    height: "h-20 sm:h-32",
    order: "sm:order-1",
  },
  3: {
    medal: "🥉",
    block: "bg-amber-700 dark:bg-amber-800",
    number: "text-amber-100",
    height: "h-16 sm:h-24",
    order: "sm:order-3",
  },
};

// Podium hero for the projector once voting is closed: the top three places
// dominate the screen; the complete standings with score breakdowns live
// below the fold and are reached by scrolling.
function ClosedResults({ ranking }: { ranking: Ranked[] }) {
  // Competition ranking: ties share a rank, so a podium place can hold more
  // than one team and some rank numbers may be skipped entirely.
  const podiumRanks = Array.from(
    new Set(ranking.filter((t) => t.rank <= 3).map((t) => t.rank))
  );

  return (
    <>
      <section className="flex min-h-[calc(100vh-16rem)] flex-col justify-center">
        <div className="mt-8 flex flex-col items-center gap-8 sm:flex-row sm:items-end sm:justify-center sm:gap-10">
          {podiumRanks.map((rank) => {
            const teams = ranking.filter((t) => t.rank === rank);
            const style = PODIUM_STYLES[rank] ?? PODIUM_STYLES[3];
            return (
              <div
                key={rank}
                className={`flex w-full max-w-xs flex-col items-center ${style.order}`}
              >
                <span className={rank === 1 ? "text-7xl" : "text-5xl"}>
                  {style.medal}
                </span>
                <div className="mt-4 flex flex-col items-center gap-1 text-center">
                  {teams.map((t) => (
                    <span
                      key={t.id}
                      className={`font-bold text-zinc-900 dark:text-zinc-50 ${
                        rank === 1 ? "text-4xl" : "text-3xl"
                      }`}
                    >
                      {t.name}
                      {t.tied && (
                        <span className="ml-2 align-middle rounded bg-amber-100 px-2 py-0.5 text-sm font-medium text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                          TIE
                        </span>
                      )}
                    </span>
                  ))}
                  <span className="mt-1 text-2xl font-semibold tabular-nums text-zinc-500">
                    {teams[0].finalScore.toFixed(2)} pts
                  </span>
                </div>
                <div
                  className={`mt-4 flex w-full items-start justify-center rounded-t-xl ${style.block} ${style.height}`}
                >
                  <span
                    className={`pt-3 text-4xl font-bold tabular-nums ${style.number}`}
                  >
                    {rank}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-10 text-center text-sm text-zinc-400 dark:text-zinc-600">
          ▼ Scroll for the full standings
        </p>
      </section>

      <section className="pb-16">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">
          Full standings
        </h2>
        <ol className="mt-4 flex flex-col gap-3">
          {ranking.map((t) => (
            <li
              key={t.id}
              className="flex items-center gap-5 rounded-xl border border-zinc-200 px-5 py-4 dark:border-zinc-800"
            >
              <span
                className={`w-10 text-3xl font-bold tabular-nums ${
                  RANK_STYLES[t.rank] ?? "text-zinc-500"
                }`}
              >
                {t.rank}
              </span>
              <span className="flex-1 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
                {t.name}
                {t.tied && (
                  <span className="ml-3 align-middle rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                    TIE
                  </span>
                )}
              </span>
              <span className="text-right">
                <span className="block text-xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
                  {t.finalScore.toFixed(2)}
                </span>
                <span className="block text-sm text-zinc-500">
                  jury {t.avgJurorScore.toFixed(1)} · teams {t.avgTeamScore.toFixed(1)}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

export default function LiveScreenPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<LiveData | null>(null);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/events/${id}/live`);
    if (!res.ok) {
      setNotFound(true);
      return;
    }
    setData(await res.json());
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch on mount
    load();
  }, [load]);

  // Keep polling even after close: the organizer may reopen voting, and the
  // projector should flip back to the progress view on its own.
  useEffect(() => {
    const interval = setInterval(load, 3000);
    return () => clearInterval(interval);
  }, [load]);

  if (notFound) {
    return (
      <div className="flex flex-1 items-center justify-center px-6">
        <p className="text-xl text-zinc-500">This event could not be found.</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-1 items-center justify-center px-6">
        <p className="text-xl text-zinc-500">Loading…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-8 py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          {data.name}
        </h1>
        <span
          className={`rounded-full px-4 py-1.5 text-sm font-semibold uppercase tracking-wide ${
            data.status === "active"
              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
              : data.status === "closed"
                ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                : "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
          }`}
        >
          {data.status === "active" ? "Voting open" : data.status === "closed" ? "Final results" : "Starting soon"}
        </span>
      </div>

      {data.status === "draft" && (
        <p className="mt-24 text-center text-3xl text-zinc-500">
          Voting hasn&apos;t started yet.
        </p>
      )}

      {data.status === "active" && (
        <>
          <div className="mt-12 grid gap-12 sm:grid-cols-2">
            <section>
              <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">
                Jury progress
              </h2>
              <ul className="mt-4 flex flex-col gap-3">
                {data.jurorCompletion.map((j) => {
                  const done = j.totalTeams > 0 && j.scoresSubmitted >= j.totalTeams;
                  return (
                    <li key={j.id} className="flex items-center justify-between text-2xl">
                      <span className="font-medium text-zinc-900 dark:text-zinc-50">
                        {j.name}
                      </span>
                      <span className={done ? "font-semibold text-green-600" : "text-zinc-500"}>
                        {done ? "✓ done" : `${j.scoresSubmitted}/${j.totalTeams}`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section>
              <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">
                Team voting
              </h2>
              <ul className="mt-4 flex flex-col gap-3">
                {data.teamCompletion.map((t) => (
                  <li key={t.id} className="flex items-center justify-between text-2xl">
                    <span className="font-medium text-zinc-900 dark:text-zinc-50">{t.name}</span>
                    <span
                      className={
                        t.hasVoted ? "font-semibold text-green-600" : "text-zinc-500"
                      }
                    >
                      {t.hasVoted
                        ? `✓ ${t.pointsAssigned}/${data.teamScoreBudget} pts`
                        : "waiting"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <p className="mt-16 text-center text-lg text-zinc-500">
            Results will be revealed when voting closes.
          </p>
        </>
      )}

      {data.status === "closed" && data.ranking && (
        <ClosedResults ranking={data.ranking} />
      )}
    </div>
  );
}
