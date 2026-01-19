/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import useSWR from "swr";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import duration from "dayjs/plugin/duration";
import "dayjs/locale/ru";
import dynamic from "next/dynamic";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
  Legend,
} from "recharts";

dayjs.extend(relativeTime);
dayjs.locale("ru");
dayjs.extend(duration);

const ForceGraph = dynamic(() => import("react-force-graph-2d"), {
  ssr: false,
});

const fetcher = (url: string) => fetch(url).then((res) => res.json());

type DashboardResponse = Awaited<ReturnType<typeof fetcher>> & {
  dashboard: {
    totalMembers: number;
    averageMorale: number;
    activeWarnings: number;
    expiringWarnings: { id: string; reason: string; expiresAt: string; autoAccessRevoked: boolean }[];
    engagementAlerts: { memberId: string; handle: string; daysInactive: number }[];
    rankProgress: { rank: string; members: number; readyForPromotion: { id: string; handle: string }[] }[];
  };
  members: {
    id: string;
    dossierId: string;
    handle: string;
    avatarUrl: string;
    rank: string;
    department: string;
    joinDate: string;
    notes: string[];
    voiceMinutes: number;
    chatMinutes: number;
    missionsCompleted: number;
    morale: number;
    lastActive: string;
    warnings: {
      id: string;
      reason: string;
      issuedAt: string;
      expiresAt: string;
      remindersSent: number;
      nextReminderAt: string;
      autoAccessRevoked: boolean;
    }[];
    points: number;
    consentedToCasino: boolean;
    computedScore: number;
  }[];
  activity: {
    id: string;
    memberId: string;
    date: string;
    voiceMinutes: number;
    chatMessages: number;
    missionPoints: number;
  }[];
  smartCalls: {
    id: string;
    type: string;
    createdAt: string;
    rolesPinged: string[];
    targetLocation: string;
    status: string;
    notes: string;
  }[];
  timers: {
    id: string;
    title: string;
    eventType: string;
    startTime: string;
    eventTime: string;
    location: string;
    responsibleRole: string;
  }[];
  knowledge: {
    id: string;
    category: string;
    title: string;
    content: string;
    mediaType: string;
    mediaUrl?: string;
  }[];
  quests: {
    id: string;
    title: string;
    description: string;
    rewardPoints: number;
    deadline: string;
    proofType: string;
    submissions: {
      id: string;
      memberId: string;
      submittedAt: string;
      status: string;
      autoAnalysis: string;
      proofUrl: string;
    }[];
  }[];
  casino: {
    poll: {
      question: string;
      totalResponses: number;
      consentedMemberIds: string[];
      declinedMemberIds: string[];
      updatedAt: string;
    };
    balances: {
      memberId: string;
      balance: number;
      lastUpdated: string;
    }[];
  };
  social: {
    nodes: { id: string; label: string; rank: string; department: string; activityScore: number }[];
    links: { id: string; source: string; target: string; weight: number }[];
  };
};

const casinoMemberChoices = ["m-alex", "m-jade", "m-dan", "m-ira"];

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-900/10 bg-white/80 p-6 shadow-sm shadow-slate-900/5 backdrop-blur-sm">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function StatBadge({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
      <p className="font-semibold">{value}</p>
      <p className="text-xs text-indigo-600">{label}</p>
    </div>
  );
}

function MemberDossier({
  data,
  onIssueWarning,
  onPromote,
}: {
  data: DashboardResponse["members"];
  onIssueWarning: (memberId: string, reason: string, days: number) => Promise<void>;
  onPromote: (memberId: string) => Promise<void>;
}) {
  const [warningReason, setWarningReason] = useState("");
  const [selectedMember, setSelectedMember] = useState<string>("");
  const [duration, setDuration] = useState(7);
  const [promoteTarget, setPromoteTarget] = useState<string>("");
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
      <div className="space-y-3 overflow-hidden rounded-xl border border-slate-900/10 bg-slate-50">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-100">
            <tr>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Игрок</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Ранг</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Баллы</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Выговоры</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Последний актив</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {data.map((member: DashboardResponse["members"][number]) => (
              <tr key={member.id} className="hover:bg-indigo-50/50">
                <td className="px-3 py-2">
                  <div className="flex items-center gap-3">
                    <img
                      src={member.avatarUrl}
                      alt={member.handle}
                      className="h-10 w-10 rounded-xl border border-slate-200 object-cover"
                    />
                    <div>
                      <p className="font-medium text-slate-800">{member.handle}</p>
                      <p className="text-xs text-slate-500">
                        {member.dossierId} · {member.department}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2 text-sm text-slate-600">{member.rank}</td>
                <td className="px-3 py-2 text-sm text-slate-600">{member.computedScore}</td>
                <td className="px-3 py-2 text-sm text-slate-600">
                  {member.warnings.length > 0 ? (
                    <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-700">
                      {member.warnings.length}
                    </span>
                  ) : (
                    <span className="text-xs text-emerald-500">0</span>
                  )}
                </td>
                <td className="px-3 py-2 text-sm text-slate-500">
                  {dayjs(member.lastActive).fromNow()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-4 rounded-xl border border-slate-900/10 bg-white p-4 shadow-inner shadow-slate-200">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Быстрый выговор</h3>
          <div className="mt-2 space-y-2">
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={selectedMember}
              onChange={(event) => setSelectedMember(event.target.value)}
            >
              <option value="">Выберите игрока</option>
              {data.map((member: DashboardResponse["members"][number]) => (
                <option key={member.id} value={member.id}>
                  {member.handle} — {member.rank}
                </option>
              ))}
            </select>
            <textarea
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
              rows={3}
              placeholder="Причина выговора"
              value={warningReason}
              onChange={(event) => setWarningReason(event.target.value)}
            />
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-600">
                Срок снятия (дней)
              </label>
              <input
                type="number"
                className="w-24 rounded-lg border border-slate-300 px-3 py-1 text-sm"
                value={duration}
                min={1}
                max={30}
                onChange={(event) => setDuration(Number(event.target.value))}
              />
            </div>
            <button
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              onClick={async () => {
                if (!selectedMember || !warningReason) return;
                await onIssueWarning(selectedMember, warningReason, duration);
                setWarningReason("");
              }}
              disabled={!selectedMember || !warningReason}
            >
              Выдать выговор и заморозить доступ
            </button>
          </div>
        </div>
        <div className="border-t border-slate-200 pt-4">
          <h3 className="text-sm font-semibold text-slate-800">Быстрое повышение</h3>
          <div className="mt-2 space-y-2">
            <select
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={promoteTarget}
              onChange={(event) => setPromoteTarget(event.target.value)}
            >
              <option value="">Кого повышаем?</option>
              {data.map((member: DashboardResponse["members"][number]) => (
                <option key={member.id} value={member.id}>
                  {member.handle} — {member.rank} ({member.computedScore} очков)
                </option>
              ))}
            </select>
            <button
              className="w-full rounded-lg border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:text-slate-400"
              onClick={async () => {
                if (!promoteTarget) return;
                await onPromote(promoteTarget);
                setPromoteTarget("");
              }}
              disabled={!promoteTarget}
            >
              Поднять ранг автоматически
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ActivityPanel({
  members,
  activity,
}: {
  members: DashboardResponse["members"];
  activity: DashboardResponse["activity"];
}) {
  const aggregated = useMemo(() => {
    const grouped: Record<
      string,
      { date: string; voiceMinutes: number; chatMessages: number; missionPoints: number }
    > = {};
    activity.forEach((item: DashboardResponse["activity"][number]) => {
      const key = dayjs(item.date).format("DD.MM");
      grouped[key] ||= { date: key, voiceMinutes: 0, chatMessages: 0, missionPoints: 0 };
      grouped[key].voiceMinutes += item.voiceMinutes;
      grouped[key].chatMessages += item.chatMessages;
      grouped[key].missionPoints += item.missionPoints;
    });
    return Object.values(grouped).sort(
      (a, b) => dayjs(a.date, "DD.MM").unix() - dayjs(b.date, "DD.MM").unix(),
    );
  }, [activity]);

  const lowEngagement = useMemo(() => {
    return members
      .map((member: DashboardResponse["members"][number]) => {
        const last = dayjs(member.lastActive);
        return {
          handle: member.handle,
          days: dayjs().diff(last, "day"),
        };
      })
      .filter(
        (entry: { handle: string; days: number }) => entry.days >= 3,
      );
  }, [members]);

  return (
    <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
      <div className="h-72 rounded-xl border border-slate-200 bg-white p-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={aggregated}>
            <defs>
              <linearGradient id="colorVoice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#312e81" stopOpacity={0.7} />
                <stop offset="95%" stopColor="#312e81" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorChat" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4338ca" stopOpacity={0.7} />
                <stop offset="95%" stopColor="#4338ca" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#64748b" />
            <YAxis width={60} tick={{ fontSize: 12 }} stroke="#64748b" />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                borderColor: "#c7d2fe",
                background: "rgba(255,255,255,0.95)",
              }}
            />
            <Area
              type="monotone"
              dataKey="voiceMinutes"
              stroke="#312e81"
              fillOpacity={1}
              fill="url(#colorVoice)"
              name="Минуты в войсе"
            />
            <Area
              type="monotone"
              dataKey="chatMessages"
              stroke="#4338ca"
              fillOpacity={1}
              fill="url(#colorChat)"
              name="Сообщения"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-slate-800">На грани потери</h3>
        <p className="text-xs text-slate-500">
          Игроки с падением активности. Бот автоматически пингует их в Discord.
        </p>
        <ul className="space-y-2 text-sm">
          {lowEngagement.length === 0 ? (
            <li className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-emerald-600">
              Все в строю, отстающих нет!
            </li>
          ) : (
            lowEngagement.map((entry: { handle: string; days: number }) => (
              <li
                key={entry.handle}
                className="flex items-center justify-between rounded-lg border border-amber-100 bg-amber-50 px-3 py-2"
              >
                <span className="font-medium text-amber-800">{entry.handle}</span>
                <span className="text-xs text-amber-600">{entry.days} дн. без актива</span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}

function SocialGraphPanel({
  nodes,
  links,
}: DashboardResponse["social"]) {
  const graphData = useMemo(
    () => ({
      nodes: nodes.map(
        (node: DashboardResponse["social"]["nodes"][number]) => ({
          ...node,
          val: 4 + node.activityScore,
        }),
      ),
      links: links.map(
        (link: DashboardResponse["social"]["links"][number]) => ({
          ...link,
          value: link.weight,
        }),
      ),
    }),
    [links, nodes],
  );
  return (
    <div className="flex min-h-[320px] flex-col gap-3 lg:flex-row">
      <div className="flex-1 rounded-xl border border-slate-200 bg-white p-2">
        <ForceGraph
          graphData={graphData}
          nodeLabel={(node) =>
            `${node.label}\n${node.rank} · ${node.department}\nИндекс взаимодействия: ${
              Math.round(node.activityScore * 100) / 100
            }`
          }
          nodeCanvasObjectMode={() => "after"}
          nodeCanvasObject={(node, ctx) => {
            ctx.fillStyle = "#312e81";
            ctx.font = "10px Inter";
            ctx.fillText(node.label as string, node.x! + 6, node.y! + 4);
          }}
          backgroundColor="#f8fafc"
          linkDirectionalParticles={2}
          linkColor={() => "rgba(79,70,229,0.35)"}
        />
      </div>
      <div className="w-full max-w-sm space-y-2 rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-slate-800">
          Подозрительные кластеры
        </h3>
        <p className="text-xs text-slate-500">
          Кластеризация строится по частоте совместного нахождения в войсах.
        </p>
        <ul className="space-y-2 text-sm">
          {links
            .filter(
              (link: DashboardResponse["social"]["links"][number]) =>
                link.weight >= 0.6,
            )
            .map((link: DashboardResponse["social"]["links"][number]) => {
              const left = nodes.find(
                (node: DashboardResponse["social"]["nodes"][number]) =>
                  node.id === link.source,
              );
              const right = nodes.find(
                (node: DashboardResponse["social"]["nodes"][number]) =>
                  node.id === link.target,
              );
              return (
                <li
                  key={link.id}
                  className="rounded-lg border border-fuchsia-200 bg-fuchsia-50 px-3 py-2 text-fuchsia-700"
                >
                  {left?.label} + {right?.label} · индекс {Math.round(link.weight * 100)}
                  %
                </li>
              );
            })}
        </ul>
      </div>
    </div>
  );
}

function RankPanel({
  members,
  dashboard,
}: {
  members: DashboardResponse["members"];
  dashboard: DashboardResponse["dashboard"];
}) {
  const grouped = useMemo(() => {
    const ranks = new Map<
      string,
      { rank: string; count: number; ready: { handle: string; computedScore: number }[] }
    >();
    members.forEach(
      (member: DashboardResponse["members"][number]) => {
      if (!ranks.has(member.rank)) {
        ranks.set(member.rank, { rank: member.rank, count: 0, ready: [] });
      }
      const stats = ranks.get(member.rank)!;
      stats.count += 1;
    });
    dashboard.rankProgress.forEach(
      (entry: DashboardResponse["dashboard"]["rankProgress"][number]) => {
      const stats = ranks.get(entry.rank);
      if (stats) {
        stats.ready = entry.readyForPromotion.map(
          (record: { id: string; handle: string }) => {
          const member = members.find(
            (item: DashboardResponse["members"][number]) =>
              item.id === record.id,
          );
          return {
            handle: record.handle,
            computedScore: member?.computedScore ?? 0,
          };
        },
        );
      }
    });
    return Array.from(ranks.values());
  }, [dashboard.rankProgress, members]);

  return (
    <div className="rounded-xl border border-violet-100 bg-violet-50 p-4">
      <h3 className="text-sm font-semibold text-violet-900">Ранги и мотивация</h3>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={grouped} margin={{ top: 20, right: 20, left: 0, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ddd6fe" />
          <XAxis dataKey="rank" tick={{ fontSize: 12 }} stroke="#7c3aed" />
          <YAxis tick={{ fontSize: 12 }} stroke="#7c3aed" />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              borderColor: "#c4b5fd",
              background: "rgba(255,255,255,0.95)",
            }}
          />
          <Legend />
          <Bar dataKey="count" fill="#7c3aed" name="Количество" radius={8} />
          <Bar
            dataKey={(entry) => entry.ready.length}
            fill="#a855f7"
            name="Готовы к повышению"
            radius={8}
          />
        </BarChart>
      </ResponsiveContainer>
      <div className="mt-3 space-y-2 text-sm text-violet-900">
        {grouped
          .filter(
            (entry: { rank: string; count: number; ready: { handle: string; computedScore: number }[] }) =>
              entry.ready.length > 0,
          )
          .map(
            (entry: {
              rank: string;
              count: number;
              ready: { handle: string; computedScore: number }[];
            }) => (
            <div key={entry.rank} className="rounded-lg bg-white/60 px-3 py-2">
              <p className="font-semibold">{entry.rank}</p>
              <ul className="mt-1 space-y-1 text-xs text-violet-600">
                {entry.ready.map(
                  (member: { handle: string; computedScore: number }) => (
                  <li key={member.handle}>
                    {member.handle} · {member.computedScore} очков
                  </li>
                ),
                )}
              </ul>
            </div>
          ),
        )}
      </div>
    </div>
  );
}

function CasinoPanel({
  casino,
  onPollResponse,
  onSpin,
}: {
  casino: DashboardResponse["casino"];
  onPollResponse: (memberId: string, consent: boolean) => Promise<void>;
  onSpin: (memberId: string) => Promise<void>;
}) {
  const [member, setMember] = useState(casinoMemberChoices[0]);
  const [isPending, startTransition] = useTransition();

  const balance = casino.balances.find(
    (item: DashboardResponse["casino"]["balances"][number]) =>
      item.memberId === member,
  );

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <h3 className="text-sm font-semibold text-amber-800">Опрос по казино</h3>
        <p className="text-xs text-amber-700">{casino.poll.question}</p>
        <div className="flex gap-3">
          <button
            className="flex-1 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed"
            onClick={async () => {
              startTransition(async () => {
                await onPollResponse(member, true);
              });
            }}
            disabled={isPending}
          >
            Да, играем!
          </button>
          <button
            className="flex-1 rounded-lg bg-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-300 disabled:cursor-not-allowed"
            onClick={async () => {
              startTransition(async () => {
                await onPollResponse(member, false);
              });
            }}
            disabled={isPending}
          >
            Оставить всё как есть
          </button>
        </div>
        <div className="rounded-lg border border-amber-100 bg-white/70 px-3 py-2 text-xs text-amber-700">
          Согласились: {casino.poll.consentedMemberIds.length} · Отказались:{" "}
          {casino.poll.declinedMemberIds.length} · Последнее обновление:{" "}
          {dayjs(casino.poll.updatedAt).fromNow()}
        </div>
      </div>
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-slate-800">Слоты против бота</h3>
        <p className="text-xs text-slate-500">
          Выберите игрока, запустите слот — бот удерживает или возвращает кредиты.
        </p>
        <select
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={member}
          onChange={(event) => setMember(event.target.value)}
        >
          {casinoMemberChoices.map((memberId: string) => (
            <option key={memberId} value={memberId}>
              {memberId}
            </option>
          ))}
        </select>
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
          Баланс: {balance?.balance ?? 0} кредитов
        </div>
        <button
          className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed"
          onClick={async () => {
            startTransition(async () => {
              await onSpin(member);
            });
          }}
          disabled={isPending}
        >
          Запустить слот
        </button>
      </div>
    </div>
  );
}

function QuestPanel({
  quests,
  onSubmit,
}: {
  quests: DashboardResponse["quests"];
  onSubmit: (questId: string, memberId: string, formData: FormData) => Promise<void>;
}) {
  const [selectedQuest, setSelectedQuest] = useState(quests[0]?.id ?? "");
  const [memberId, setMemberId] = useState("m-alex");
  const [file, setFile] = useState<File | null>(null);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-[1.3fr,1fr]">
        <div className="space-y-2">
          {quests.map((quest: DashboardResponse["quests"][number]) => (
            <details
              key={quest.id}
              className="group rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
              open={quest.id === selectedQuest}
              onClick={() => setSelectedQuest(quest.id)}
            >
              <summary className="cursor-pointer list-none font-semibold">
                {quest.title} · +{quest.rewardPoints} очков
              </summary>
              <p className="mt-2 text-xs text-emerald-700">{quest.description}</p>
              <p className="mt-1 text-xs text-emerald-600">
                Дедлайн: {dayjs(quest.deadline).format("DD.MM HH:mm")}
              </p>
            </details>
          ))}
        </div>
        <div className="rounded-xl border border-emerald-200 bg-white p-4 text-sm">
          <h3 className="font-semibold text-emerald-800">Отправить доказательство</h3>
          <div className="mt-3 space-y-2">
            <label className="text-xs text-emerald-700">Игрок</label>
            <select
              className="w-full rounded-lg border border-emerald-200 px-3 py-2"
              value={memberId}
              onChange={(event) => setMemberId(event.target.value)}
            >
              <option value="m-alex">@Alex_Majestic</option>
              <option value="m-dan">@DanProtocol</option>
              <option value="m-jade">@JadeRanger</option>
              <option value="m-ira">@IraSky</option>
            </select>
            <label className="text-xs text-emerald-700">Скриншот / ссылка</label>
            <input
              type="file"
              accept="image/*"
              className="w-full rounded-lg border border-emerald-200 px-3 py-2 text-xs"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
              }}
            />
            <button
              className="w-full rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed"
              disabled={!selectedQuest || !file}
              onClick={async () => {
                if (!selectedQuest || !file) return;
                const formData = new FormData();
                formData.append("questId", selectedQuest);
                formData.append("memberId", memberId);
                formData.append("proof", file);
                await onSubmit(selectedQuest, memberId, formData);
                setFile(null);
              }}
            >
              Отправить на проверку ИИ
            </button>
          </div>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {quests.map((quest: DashboardResponse["quests"][number]) => (
          <div key={quest.id} className="rounded-xl border border-emerald-200 bg-white p-3">
            <h4 className="text-sm font-semibold text-emerald-800">
              Последние отчеты: {quest.title}
            </h4>
            <ul className="mt-2 space-y-2 text-xs text-emerald-700">
              {quest.submissions
                .slice(0, 3)
                .map((submission: DashboardResponse["quests"][number]["submissions"][number]) => (
                <li
                  key={submission.id}
                  className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2"
                >
                  {submission.memberId} · {dayjs(submission.submittedAt).fromNow()}
                  <p className="mt-1 text-emerald-600">{submission.autoAnalysis}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function SmartCallPanel({
  calls,
  onCreate,
  onResolve,
}: {
  calls: DashboardResponse["smartCalls"];
  onCreate: (payload: { type: string; rolesPinged: string[]; targetLocation: string; notes: string }) => Promise<void>;
  onResolve: (callId: string, status: string) => Promise<void>;
}) {
  const [type, setType] = useState("Боевой вызов");
  const [roles, setRoles] = useState("@Operations,@Intel");
  const [location, setLocation] = useState("Штаб");
  const [notes, setNotes] = useState("");
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr,1fr]">
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-slate-800">
          Автосоздание вызова /call
        </h3>
        <div className="grid gap-2 md:grid-cols-2">
          <label className="text-xs font-semibold text-slate-500">
            Тип вызова
            <input
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={type}
              onChange={(event) => setType(event.target.value)}
            />
          </label>
          <label className="text-xs font-semibold text-slate-500">
            Какие роли пингануть
            <input
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              value={roles}
              onChange={(event) => setRoles(event.target.value)}
              placeholder="@everyone"
            />
          </label>
        </div>
        <label className="text-xs font-semibold text-slate-500">
          Локация сбора
          <input
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
          />
        </label>
        <label className="text-xs font-semibold text-slate-500">
          Доп. инструкции
          <textarea
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            rows={2}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </label>
        <button
          className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
          onClick={async () => {
            await onCreate({
              type,
              rolesPinged: roles.split(",").map((item: string) => item.trim()),
              targetLocation: location,
              notes,
            });
          }}
        >
          Создать вызов и ветку
        </button>
      </div>
      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
        <h3 className="font-semibold text-slate-800">Свежие вызовы</h3>
        <ul className="space-y-2">
          {calls
            .slice(0, 4)
            .map((call: DashboardResponse["smartCalls"][number]) => (
            <li
              key={call.id}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              <p className="font-semibold text-slate-700">
                {call.type} · {dayjs(call.createdAt).fromNow()}
              </p>
                <p className="text-xs text-slate-500">
                  Роли: {call.rolesPinged.join(", ")} · Локация: {call.targetLocation}
                </p>
              <div className="mt-2 flex items-center justify-between">
                <span
                  className={`rounded-full px-2 py-1 text-xs font-semibold ${
                    call.status === "assembling"
                      ? "bg-amber-100 text-amber-700"
                      : call.status === "deployed"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {call.status}
                </span>
                <div className="flex gap-1">
                  <button
                    className="rounded bg-emerald-500 px-2 py-1 text-xs text-white"
                    onClick={() => onResolve(call.id, "deployed")}
                  >
                    В строю
                  </button>
                  <button
                    className="rounded bg-slate-400 px-2 py-1 text-xs text-white"
                    onClick={() => onResolve(call.id, "cancelled")}
                  >
                    Отмена
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ThreadAutomationPanel() {
  const { data } = useSWR<{ suggestions: { id: string; channel: string; topic: string; confidence: number; originatingMessages: { id: string; content: string; timestamp: string; authorId: string }[] }[] }>(
    "/api/threads",
    fetcher,
    { refreshInterval: 15000 },
  );
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-slate-800">
        Авто-ветки для чистоты чатов
      </h3>
      <p className="mb-3 text-xs text-slate-500">
        ИИ подсвечивает диалоги, которые стоит вынести в отдельную ветку.
      </p>
      <ul className="grid gap-3 md:grid-cols-2">
        {data?.suggestions.map(
          (suggestion: {
            id: string;
            channel: string;
            topic: string;
            confidence: number;
            originatingMessages: {
              id: string;
              content: string;
              timestamp: string;
              authorId: string;
            }[];
          }) => (
          <li
            key={suggestion.id}
            className="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-900"
          >
            <p className="font-semibold">
              #{suggestion.channel} → #{suggestion.topic.toLowerCase()}
            </p>
            <p className="text-xs text-indigo-700">
              Уверенность: {Math.round(suggestion.confidence * 100)}%
            </p>
            <ul className="mt-2 space-y-1 text-xs text-indigo-800">
              {suggestion.originatingMessages.map(
                (message: {
                  id: string;
                  content: string;
                  timestamp: string;
                  authorId: string;
                }) => (
                <li key={message.id} className="rounded-lg bg-white/70 px-2 py-1">
                  {message.authorId}: {message.content}
                </li>
                ),
              )}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

function KnowledgePanel({ knowledge }: { knowledge: DashboardResponse["knowledge"] }) {
  const grouped = useMemo(() => {
    return knowledge.reduce(
      (
        acc: Record<string, DashboardResponse["knowledge"]>,
        entry: DashboardResponse["knowledge"][number],
      ) => {
      acc[entry.category] ||= [];
      acc[entry.category].push(entry);
      return acc;
    },
      {} as Record<string, DashboardResponse["knowledge"]>,
    );
  }, [knowledge]);
  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
      <h3 className="text-sm font-semibold text-sky-900">Помогайка</h3>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {Object.entries(grouped).map(
          ([category, entries]: [
            string,
            DashboardResponse["knowledge"],
          ]) => (
          <div key={category} className="rounded-xl border border-sky-100 bg-white px-3 py-2">
            <h4 className="text-sm font-semibold text-sky-700">{category}</h4>
            <ul className="mt-2 space-y-2 text-xs text-sky-600">
              {entries.map(
                (entry: DashboardResponse["knowledge"][number]) => (
                <li key={entry.id}>
                  <p className="font-semibold text-sky-700">{entry.title}</p>
                  <p>{entry.content}</p>
                  {entry.mediaType === "image" && entry.mediaUrl && (
                    <img
                      src={entry.mediaUrl}
                      alt={entry.title}
                      className="mt-2 h-28 w-full rounded-lg object-cover"
                    />
                  )}
                  {entry.mediaType === "video" && entry.mediaUrl && (
                    <iframe
                      className="mt-2 h-28 w-full rounded-lg"
                      src={entry.mediaUrl}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      title={entry.title}
                    />
                  )}
                </li>
                ),
              )}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function EventTimersPanel({
  timers,
  onCreate,
}: {
  timers: DashboardResponse["timers"];
  onCreate: (payload: { title: string; eventType: string; eventTime: string; location: string; responsibleRole: string }) => Promise<void>;
}) {
  const [title, setTitle] = useState("Капт нового района");
  const [eventType, setEventType] = useState("ПВП");
  const [eventTime, setEventTime] = useState(dayjs().add(1, "hour").format("YYYY-MM-DDTHH:mm"));
  const [location, setLocation] = useState("База");
  const [role, setRole] = useState("@Operations");
  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr,1fr]">
      <div className="rounded-xl border border-cyan-200 bg-white p-4 text-sm text-cyan-900">
        <h3 className="font-semibold">Планирование и напоминания</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="text-xs font-semibold text-cyan-700">
            Название
            <input
              className="mt-1 w-full rounded-lg border border-cyan-200 px-3 py-2"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label className="text-xs font-semibold text-cyan-700">
            Тип
            <input
              className="mt-1 w-full rounded-lg border border-cyan-200 px-3 py-2"
              value={eventType}
              onChange={(event) => setEventType(event.target.value)}
            />
          </label>
          <label className="text-xs font-semibold text-cyan-700">
            Когда старт
            <input
              type="datetime-local"
              className="mt-1 w-full rounded-lg border border-cyan-200 px-3 py-2"
              value={eventTime}
              onChange={(event) => setEventTime(event.target.value)}
            />
          </label>
          <label className="text-xs font-semibold text-cyan-700">
            Локация
            <input
              className="mt-1 w-full rounded-lg border border-cyan-200 px-3 py-2"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
            />
          </label>
        </div>
        <label className="text-xs font-semibold text-cyan-700">
          Ответственные
          <input
            className="mt-1 w-full rounded-lg border border-cyan-200 px-3 py-2"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          />
        </label>
        <button
          className="mt-3 w-full rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-white"
          onClick={async () => {
            await onCreate({
              title,
              eventType,
              eventTime: new Date(eventTime).toISOString(),
              location,
              responsibleRole: role,
            });
          }}
        >
          Запланировать и запустить таймер
        </button>
      </div>
      <div className="space-y-3 rounded-xl border border-cyan-200 bg-cyan-50 p-4 text-sm text-cyan-900">
        <h3 className="font-semibold">Ближайшие события</h3>
        <ul className="space-y-2">
          {timers.map((timer: DashboardResponse["timers"][number]) => {
            const diff = dayjs(timer.eventTime).diff(dayjs());
            const durationText = diff > 0 ? dayjs.duration(diff).humanize() : "уже идет!";
            return (
              <li key={timer.id} className="rounded-lg border border-cyan-100 bg-white px-3 py-2">
                <p className="font-semibold">
                  {timer.title} · {timer.eventType}
                </p>
                <p className="text-xs">
                  {dayjs(timer.eventTime).format("DD.MM HH:mm")} · {timer.location}
                </p>
                <p className="text-xs text-cyan-600">
                  Ответственные: {timer.responsibleRole} · Старт через {durationText}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data, error, isLoading, mutate } = useSWR<DashboardResponse>(
    "/api/dashboard",
    fetcher,
    { refreshInterval: 20000 },
  );

  const handleIssueWarning = useCallback(
    async (memberId: string, reason: string, days: number) => {
      await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, reason, durationDays: days }),
      });
      mutate();
    },
    [mutate],
  );

  const handlePromote = useCallback(
    async (memberId: string) => {
      await fetch(`/api/members/${memberId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "promote" }),
      });
      mutate();
    },
    [mutate],
  );

  const handlePollResponse = useCallback(
    async (memberId: string, consent: boolean) => {
      await fetch("/api/casino/poll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, consent }),
      });
      mutate();
    },
    [mutate],
  );

  const handleSpin = useCallback(async (memberId: string) => {
    await fetch("/api/casino/spin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId }),
    });
    mutate();
  }, [mutate]);

  const handleQuestSubmit = useCallback(
    async (_questId: string, _memberId: string, formData: FormData) => {
      await fetch("/api/quests/submit", {
        method: "POST",
        body: formData,
      });
      mutate();
    },
    [mutate],
  );

  const handleCallCreate = useCallback(
    async (payload: { type: string; rolesPinged: string[]; targetLocation: string; notes: string }) => {
      await fetch("/api/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      mutate();
    },
    [mutate],
  );

  const handleCallResolve = useCallback(
    async (callId: string, status: string) => {
      await fetch("/api/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resolve", callId, status }),
      });
      mutate();
    },
    [mutate],
  );

  const handleTimerCreate = useCallback(
    async (payload: { title: string; eventType: string; eventTime: string; location: string; responsibleRole: string }) => {
      await fetch("/api/timers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      mutate();
    },
    [mutate],
  );

  if (isLoading) {
    return (
      <div className="grid gap-6">
        <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        Не удалось загрузить панель. Попробуйте обновить страницу.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-900/10 bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-800 p-8 text-white shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <h1 className="text-2xl font-semibold">
              Контур управления составом Majestic
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-indigo-100">
              Бот объединяет HR, дисциплину, геймификацию и автоматизацию. Здесь
              отображаются живые данные с сервера и подсказки ИИ.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <StatBadge label="Состав онлайн" value={`${data.dashboard.totalMembers} бойцов`} />
            <StatBadge
              label="Средний мораль"
              value={`${data.dashboard.averageMorale} / 100`}
            />
            <StatBadge
              label="Активных выговоров"
              value={data.dashboard.activeWarnings.toString()}
            />
          </div>
        </div>
        {data.dashboard.expiringWarnings.length > 0 && (
          <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-100/20 p-4 text-sm text-amber-100">
            <p className="font-semibold uppercase tracking-wide">
              Срочно: выговоры на снятие
            </p>
            <ul className="mt-2 space-y-1 text-amber-100">
          {data.dashboard.expiringWarnings.map(
            (warning: DashboardResponse["dashboard"]["expiringWarnings"][number]) => (
            <li key={warning.id}>
              {warning.reason} · снимается {dayjs(warning.expiresAt).format("DD.MM HH:mm")}
            </li>
          ),
          )}
            </ul>
          </div>
        )}
      </section>

      <SectionCard title="Досье 2.0" description="HR-карточки, выговоры, быстрые действия">
        <MemberDossier
          data={data.members}
          onIssueWarning={handleIssueWarning}
          onPromote={handlePromote}
        />
      </SectionCard>

      <SectionCard
        title="Логи онлайна и баллы"
        description="Конвертация активности в измеримую ценность и отлов просадок"
      >
        <ActivityPanel members={data.members} activity={data.activity} />
      </SectionCard>

      <SectionCard
        title="Графика связей"
        description="Визуализация неформальных групп по активности в войсах"
      >
        <SocialGraphPanel nodes={data.social.nodes} links={data.social.links} />
      </SectionCard>

      <SectionCard
        title="Система рангов и баллов"
        description="Автоматический контроль мотивации и готовности к повышению"
      >
        <RankPanel members={data.members} dashboard={data.dashboard} />
      </SectionCard>

      <SectionCard
        title="Бот-казино и опросы"
        description="Удержание состава через геймификацию и слоты против бота"
      >
        <CasinoPanel casino={data.casino} onPollResponse={handlePollResponse} onSpin={handleSpin} />
      </SectionCard>

      <SectionCard
        title="Квесты от бота"
        description="Ежедневные задания с автопроверкой скриншотов"
      >
        <QuestPanel quests={data.quests} onSubmit={handleQuestSubmit} />
      </SectionCard>

      <SectionCard
        title="Умные команды для коллов"
        description="Мгновенный сбор состава без @everyone"
      >
        <SmartCallPanel
          calls={data.smartCalls}
          onCreate={handleCallCreate}
          onResolve={handleCallResolve}
        />
      </SectionCard>

      <SectionCard
        title="Автоматические ветки"
        description="ИИ следит за каналами и выносит обсуждения в thread"
      >
        <ThreadAutomationPanel />
      </SectionCard>

      <SectionCard
        title="Помогайка"
        description="Ответы на частые вопросы с картинками и видео"
      >
        <KnowledgePanel knowledge={data.knowledge} />
      </SectionCard>

      <SectionCard
        title="Таймеры мероприятий"
        description="Уведомления перед каптами и тайниками с напоминаниями"
      >
        <EventTimersPanel timers={data.timers} onCreate={handleTimerCreate} />
      </SectionCard>
    </div>
  );
}
