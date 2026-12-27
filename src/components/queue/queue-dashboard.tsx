"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownUp,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Command,
  Layers3,
  LoaderCircle,
  Plus,
  Sparkles,
  UsersRound,
  X,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RequestFormDialog } from "@/components/queue/request-form-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Agent, QueueRequest } from "@/lib/queue/types";

type PriorityFilter = "all" | "1" | "2" | "3";
type AssignmentFilter = "all" | "assigned" | "unassigned";

type Notice = {
  tone: "success" | "error";
  title: string;
  description: string;
};

const priorityNames = {
  1: "Urgent",
  2: "Normal",
  3: "Low",
} as const;

const priorityStyles = {
  1: "border-rose-200 bg-rose-50 text-rose-700",
  2: "border-amber-200 bg-amber-50 text-amber-700",
  3: "border-slate-200 bg-slate-50 text-slate-600",
} as const;

const skillStyles: Record<string, string> = {
  api: "bg-blue-50 text-blue-700 ring-blue-600/10",
  ui: "bg-violet-50 text-violet-700 ring-violet-600/10",
  data: "bg-cyan-50 text-cyan-800 ring-cyan-700/10",
  security: "bg-orange-50 text-orange-700 ring-orange-600/10",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(value));
}

function RequestStatus({ request, agentName }: { request: QueueRequest; agentName?: string }) {
  if (request.assignedAgentId && agentName) {
    return (
      <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
        <span className="flex size-6 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-semibold text-emerald-800">
          {agentName.slice(0, 1)}
        </span>
        {agentName}
      </span>
    );
  }

  if (request.unassignedReason === "no_matching_skill") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-amber-700">
        <AlertCircle className="size-3.5" aria-hidden="true" />
        No matching skill
      </span>
    );
  }

  if (request.unassignedReason === "no_capacity") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-amber-700">
        <AlertCircle className="size-3.5" aria-hidden="true" />
        No capacity
      </span>
    );
  }

  return <span className="text-sm text-muted-foreground">Waiting for assignment</span>;
}

function AgentCapacity({ agent, requests }: { agent: Agent; requests: QueueRequest[] }) {
  const used = requests
    .filter((request) => request.assignedAgentId === agent.id)
    .reduce((total, request) => total + request.effortPoints, 0);
  const remaining = Math.max(0, agent.capacityPoints - used);
  const loadPercent = Math.min(100, (used / agent.capacityPoints) * 100);

  return (
    <div className="rounded-xl border border-border/80 bg-card px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,.025)]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#e8efec] text-xs font-semibold text-[#31584b]">
            {agent.name.slice(0, 1)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">{agent.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {agent.skills.map((skill) => skill.toUpperCase()).join(" · ")}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-semibold tabular-nums text-foreground">
            {remaining}<span className="ml-1 text-xs font-normal text-muted-foreground">left</span>
          </p>
          <p className="text-[11px] text-muted-foreground">of {agent.capacityPoints} pts</p>
        </div>
      </div>
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label={`${agent.name} capacity used`}
        aria-valuemin={0}
        aria-valuemax={agent.capacityPoints}
        aria-valuenow={used}
      >
        <div
          className="h-full rounded-full bg-[#648d7d] transition-[width] duration-300"
          style={{ width: `${loadPercent}%` }}
        />
      </div>
    </div>
  );
}

function EmptyQueue({ hasFilters, onClear }: { hasFilters: boolean; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <Layers3 className="size-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-foreground">
        {hasFilters ? "No requests match these filters" : "Your queue is clear"}
      </h3>
      <p className="mt-1.5 max-w-xs text-sm text-muted-foreground">
        {hasFilters
          ? "Try a different priority or assignment state."
          : "New work will show up here as requests come in."}
      </p>
      {hasFilters && (
        <Button variant="ghost" size="sm" className="mt-3" onClick={onClear}>
          Clear filters
        </Button>
      )}
    </div>
  );
}

export function QueueDashboard() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [requests, setRequests] = useState<QueueRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAssigning, setIsAssigning] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");
  const [assignmentFilter, setAssignmentFilter] =
    useState<AssignmentFilter>("all");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [loadError, setLoadError] = useState("");

  const loadQueue = useCallback(async () => {
    try {
      const [agentsResponse, requestsResponse] = await Promise.all([
        fetch("/api/agents", { cache: "no-store" }),
        fetch("/api/requests", { cache: "no-store" }),
      ]);
      if (!agentsResponse.ok || !requestsResponse.ok) {
        throw new Error("Queue data could not be loaded.");
      }
      const [agentData, requestData] = await Promise.all([
        agentsResponse.json(),
        requestsResponse.json(),
      ]);
      setLoadError("");
      setAgents(agentData.agents);
      setRequests(requestData.requests);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Queue data could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadQueue();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadQueue]);

  const agentNames = useMemo(
    () => new Map(agents.map((agent) => [agent.id, agent.name])),
    [agents],
  );
  const assignedCount = requests.filter((request) => request.assignedAgentId).length;
  const unassignedCount = requests.length - assignedCount;
  const urgentCount = requests.filter((request) => request.priority === 1).length;

  const filteredRequests = useMemo(
    () =>
      requests.filter((request) => {
        if (priorityFilter !== "all" && String(request.priority) !== priorityFilter) {
          return false;
        }
        if (assignmentFilter === "assigned" && !request.assignedAgentId) {
          return false;
        }
        if (assignmentFilter === "unassigned" && request.assignedAgentId) {
          return false;
        }
        return true;
      }),
    [assignmentFilter, priorityFilter, requests],
  );

  async function runAssignment() {
    setIsAssigning(true);
    setNotice(null);
    try {
      const response = await fetch("/api/assignments/run", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Assignment run failed.");

      const { assignedCount: count, unassignedIds } = result.summary;
      const message = unassignedIds.length
        ? `${unassignedIds.length} request${unassignedIds.length === 1 ? "" : "s"} still need review: ${unassignedIds.join(", ")}.`
        : "Every request now has an owner.";
      setNotice({
        tone: "success",
        title: `Assignment run complete · ${count} assigned`,
        description: message,
      });
      await loadQueue();
    } catch (error) {
      setNotice({
        tone: "error",
        title: "Assignment could not run",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setIsAssigning(false);
    }
  }

  function clearFilters() {
    setPriorityFilter("all");
    setAssignmentFilter("all");
  }

  const hasFilters = priorityFilter !== "all" || assignmentFilter !== "all";

  return (
    <div className="min-h-dvh bg-[#f5f7f6] text-foreground">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[236px] flex-col bg-[#18221f] px-4 text-white md:flex">
        <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-[#b7d6c7] text-[#1b352a]">
            <Command className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />
          </div>
          <div>
            <p className="text-[15px] font-semibold tracking-[-0.02em]">QuickOps</p>
            <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-white/45">
              Ops workspace
            </p>
          </div>
          <ChevronDown className="ml-auto size-4 text-white/40" aria-hidden="true" />
        </div>

        <div className="px-2 pt-7">
          <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">
            Workspace
          </p>
          <div className="mt-3 flex items-center gap-3 rounded-lg bg-white/[0.09] px-3 py-2.5 text-sm font-medium text-white">
            <Layers3 className="size-4 text-[#a6cfbc]" aria-hidden="true" />
            Operations queue
            <span className="ml-auto rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] tabular-nums text-white/70">
              {requests.length}
            </span>
          </div>
        </div>

        <div className="mt-auto mb-4 rounded-xl border border-white/10 bg-white/[0.045] p-3.5">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-white/80">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-40" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
            Queue is ready
          </div>
          <p className="text-[11px] leading-relaxed text-white/45">
            Run assignment when the team is ready to take on new work.
          </p>
        </div>
        <div className="flex items-center gap-2 border-t border-white/10 px-2 py-4 text-[11px] text-white/40">
          <CircleHelp className="size-3.5" aria-hidden="true" />
          QuickOps workspace
        </div>
      </aside>

      <div className="md:pl-[236px]">
        <header className="sticky top-0 z-10 flex h-[62px] items-center justify-between border-b border-[#e5eae7] bg-[#f8faf9]/95 px-4 backdrop-blur-sm sm:px-7 lg:px-10">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-[#e6efea] text-[#416858] md:hidden">
              <Command className="size-4" aria-hidden="true" />
            </div>
            <span className="truncate text-xs text-muted-foreground">Workspace</span>
            <span className="text-xs text-[#a5b0aa]">/</span>
            <span className="truncate text-xs font-medium text-foreground">
              Operations queue
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-1.5 rounded-full border border-[#dde6e0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#557363] sm:flex">
              <Activity className="size-3.5" aria-hidden="true" />
              Local workspace
            </div>
            <div className="flex size-8 items-center justify-center rounded-full bg-[#e5ece8] text-[11px] font-semibold text-[#3f5c50]">
              Q
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1320px] px-4 pb-10 pt-7 sm:px-7 sm:pt-9 lg:px-10">
          <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="mb-2.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#688477]">
                <span className="inline-block size-1.5 rounded-full bg-[#6c9b84]" />
                Team operations
              </div>
              <h1 className="text-[27px] font-semibold tracking-[-0.045em] text-[#202b26] sm:text-[32px]">
                Request queue
              </h1>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
                Keep incoming work moving with the right people and the right capacity.
              </p>
            </div>
            <Button
              className="h-10 shrink-0 rounded-lg bg-[#264b3c] px-4 text-white shadow-sm hover:bg-[#1f4033]"
              onClick={() => void runAssignment()}
              disabled={isAssigning || loading || requests.length === 0}
            >
              {isAssigning ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles aria-hidden="true" />
              )}
              Run assignment
              <ArrowRight className="ml-0.5 size-3.5 opacity-70" aria-hidden="true" />
            </Button>
          </section>

          {notice && (
            <div
              className={`mt-6 flex items-start gap-3 rounded-xl border px-4 py-3 ${
                notice.tone === "success"
                  ? "border-[#cfe3d8] bg-[#f0f7f3] text-[#28543f]"
                  : "border-rose-200 bg-rose-50 text-rose-800"
              }`}
              role="status"
            >
              {notice.tone === "success" ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{notice.title}</p>
                <p className="mt-0.5 text-xs opacity-80">{notice.description}</p>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                className="rounded p-0.5 opacity-60 transition hover:opacity-100"
                onClick={() => setNotice(null)}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {loadError && (
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{loadError}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setLoading(true);
                  void loadQueue();
                }}
              >
                Retry
              </Button>
            </div>
          )}

          <section className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Card className="border-[#e3e9e5] shadow-[0_1px_2px_rgba(16,24,40,.025)]">
              <CardContent className="flex items-center justify-between py-4">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">In the queue</p>
                  <p className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.04em] text-[#27332d] tabular-nums">
                    {loading ? "—" : requests.length}
                  </p>
                </div>
                <div className="flex size-9 items-center justify-center rounded-xl bg-[#edf2ef] text-[#567665]">
                  <Layers3 className="size-[17px]" aria-hidden="true" />
                </div>
              </CardContent>
            </Card>
            <Card className="border-[#e3e9e5] shadow-[0_1px_2px_rgba(16,24,40,.025)]">
              <CardContent className="flex items-center justify-between py-4">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Assigned</p>
                  <p className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.04em] text-[#27332d] tabular-nums">
                    {loading ? "—" : assignedCount}
                  </p>
                </div>
                <div className="flex size-9 items-center justify-center rounded-xl bg-[#edf5ef] text-[#4d8061]">
                  <Check className="size-[17px]" aria-hidden="true" />
                </div>
              </CardContent>
            </Card>
            <Card className="border-[#e3e9e5] shadow-[0_1px_2px_rgba(16,24,40,.025)]">
              <CardContent className="flex items-center justify-between py-4">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Needs attention</p>
                  <p className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.04em] text-[#27332d] tabular-nums">
                    {loading ? "—" : unassignedCount}
                  </p>
                </div>
                <div className="flex size-9 items-center justify-center rounded-xl bg-[#fbf1e8] text-[#b06c2d]">
                  <AlertCircle className="size-[17px]" aria-hidden="true" />
                </div>
              </CardContent>
            </Card>
          </section>

          <section className="mt-8">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold tracking-[-0.01em] text-[#26312b]">Team capacity</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Available points update after every assignment run.
                </p>
              </div>
              <div className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:flex">
                <UsersRound className="size-3.5" aria-hidden="true" />
                {agents.length} agents
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {loading
                ? ["a", "b", "c"].map((key) => (
                    <div key={key} className="h-[76px] animate-pulse rounded-xl border border-border/70 bg-white/70" />
                  ))
                : agents.map((agent) => (
                    <AgentCapacity key={agent.id} agent={agent} requests={requests} />
                  ))}
            </div>
          </section>

          <section className="mt-8">
            <div className="mb-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-sm font-semibold tracking-[-0.01em] text-[#26312b]">Requests</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Prioritize incoming work and review assignment outcomes.
                </p>
              </div>
              <Button
                variant="outline"
                className="h-9 w-full border-[#d9e2dc] bg-white px-3.5 text-xs font-semibold text-[#314e40] shadow-[0_1px_1px_rgba(16,24,40,.025)] hover:bg-[#f6f9f7] sm:w-auto"
                onClick={() => setFormOpen(true)}
              >
                <Plus aria-hidden="true" />
                Add request
              </Button>
            </div>

            <Card className="overflow-visible border-[#e2e9e4] p-0 shadow-[0_2px_5px_rgba(22,36,28,.035)]">
              <div className="flex flex-col gap-3 border-b border-[#edf0ee] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#647169]">
                  <ArrowDownUp className="size-3.5" aria-hidden="true" />
                  Showing {loading ? "—" : filteredRequests.length} of {requests.length} requests
                  {urgentCount > 0 && (
                    <Badge className="ml-1 border-rose-200 bg-rose-50 px-1.5 py-0 text-[10px] font-semibold text-rose-700 hover:bg-rose-50">
                      {urgentCount} urgent
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                  <Select
                    value={priorityFilter}
                    onValueChange={(value) => value && setPriorityFilter(value as PriorityFilter)}
                  >
                    <SelectTrigger className="h-8 w-full border-[#e1e7e3] bg-white text-xs sm:w-[142px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All priorities</SelectItem>
                      <SelectItem value="1">P1 · Urgent</SelectItem>
                      <SelectItem value="2">P2 · Normal</SelectItem>
                      <SelectItem value="3">P3 · Low</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select
                    value={assignmentFilter}
                    onValueChange={(value) =>
                      value && setAssignmentFilter(value as AssignmentFilter)
                    }
                  >
                    <SelectTrigger className="h-8 w-full border-[#e1e7e3] bg-white text-xs sm:w-[154px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Any assignment</SelectItem>
                      <SelectItem value="assigned">Assigned</SelectItem>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {!loading && filteredRequests.length === 0 ? (
                <EmptyQueue hasFilters={hasFilters} onClear={clearFilters} />
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-[#edf0ee] bg-[#fbfcfb] hover:bg-[#fbfcfb]">
                          <TableHead className="h-10 pl-5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#86918b]">Request</TableHead>
                          <TableHead className="h-10 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#86918b]">Priority</TableHead>
                          <TableHead className="h-10 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#86918b]">Skill</TableHead>
                          <TableHead className="h-10 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#86918b]">Effort</TableHead>
                          <TableHead className="h-10 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#86918b]">Assignment</TableHead>
                          <TableHead className="h-10 pr-5 text-right text-[10px] font-semibold uppercase tracking-[0.1em] text-[#86918b]">Created</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {loading
                          ? ["a", "b", "c", "d"].map((key) => (
                              <TableRow key={key}>
                                <TableCell colSpan={6} className="py-5">
                                  <div className="h-4 animate-pulse rounded bg-muted" />
                                </TableCell>
                              </TableRow>
                            ))
                          : filteredRequests.map((request) => (
                              <TableRow key={request.id} className="border-[#eff2f0] hover:bg-[#fbfcfb]">
                                <TableCell className="min-w-[250px] py-3.5 pl-5">
                                  <p className="text-[13px] font-medium text-[#2a342f]">{request.title}</p>
                                  <p className="mt-1 font-mono text-[10px] tracking-[0.02em] text-[#929c96]">{request.id}</p>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline" className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${priorityStyles[request.priority]}`}>
                                    P{request.priority} <span className="ml-0.5 font-medium opacity-80">{priorityNames[request.priority]}</span>
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <Badge className={`rounded-md px-2 py-0.5 text-[10px] font-semibold capitalize ring-1 ring-inset hover:opacity-90 ${skillStyles[request.skill]}`}>
                                    {request.skill}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-xs tabular-nums text-[#59655e]">
                                  {request.effortPoints} {request.effortPoints === 1 ? "pt" : "pts"}
                                </TableCell>
                                <TableCell>
                                  <RequestStatus request={request} agentName={agentNames.get(request.assignedAgentId ?? "")} />
                                </TableCell>
                                <TableCell className="pr-5 text-right text-[11px] text-[#7c8881]">{formatDate(request.createdAt)}</TableCell>
                              </TableRow>
                            ))}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="divide-y divide-[#edf0ee] md:hidden">
                    {filteredRequests.map((request) => (
                      <article key={request.id} className="px-4 py-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-[13px] font-medium leading-snug text-[#2a342f]">{request.title}</h3>
                            <p className="mt-1 font-mono text-[10px] text-[#929c96]">{request.id}</p>
                          </div>
                          <Badge variant="outline" className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold ${priorityStyles[request.priority]}`}>
                            P{request.priority} · {priorityNames[request.priority]}
                          </Badge>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <Badge className={`rounded-md px-2 py-0.5 text-[10px] font-semibold capitalize ring-1 ring-inset hover:opacity-90 ${skillStyles[request.skill]}`}>
                            {request.skill}
                          </Badge>
                          <span className="text-[11px] text-[#718078]">
                            {request.effortPoints} {request.effortPoints === 1 ? "pt" : "pts"}
                          </span>
                          <span className="ml-auto text-[10px] text-[#89938d]">{formatDate(request.createdAt)}</span>
                        </div>
                        <div className="mt-3 border-t border-[#f0f2f0] pt-2.5">
                          <RequestStatus request={request} agentName={agentNames.get(request.assignedAgentId ?? "")} />
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}

              <div className="flex flex-col gap-2 border-t border-[#edf0ee] px-4 py-3 text-[10px] text-[#8a958e] sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <span className="flex items-center gap-1.5">
                  <Zap className="size-3 text-[#6b927f]" aria-hidden="true" />
                  Assignments respect skills, priority, and remaining capacity.
                </span>
                <span className="font-mono">P1 → P2 → P3</span>
              </div>
            </Card>
          </section>

          <div className="mt-6 flex items-center justify-center gap-1.5 text-[10px] text-[#9aa49e]">
            <span>Powered by deterministic routing</span>
            <span>·</span>
            <span>Assignments are never moved automatically</span>
          </div>
        </main>
      </div>

      <RequestFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        onCreated={async () => {
          setNotice({
            tone: "success",
            title: "Request added to the queue",
            description: "Run assignment when you’re ready to route it.",
          });
          await loadQueue();
        }}
      />
    </div>
  );
}
