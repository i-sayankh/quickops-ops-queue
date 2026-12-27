import { mkdirSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import { assignRequests } from "./assignment";
import { seedAgents, seedRequests } from "./seed";
import type {
  Agent,
  AssignmentSummary,
  NewRequest,
  QueueRequest,
  Skill,
  UnassignedReason,
} from "./types";

type AgentRow = {
  id: string;
  name: string;
  skills: string;
  capacity_points: number;
};

type RequestRow = {
  id: string;
  title: string;
  priority: 1 | 2 | 3;
  skill: Skill;
  effort_points: number;
  created_at: string;
  assigned_agent_id: string | null;
  unassigned_reason: UnassignedReason | null;
};

const globalDatabase = globalThis as typeof globalThis & {
  quickOpsDatabase?: Database.Database;
};

function mapAgent(row: AgentRow): Agent {
  return {
    id: row.id,
    name: row.name,
    skills: JSON.parse(row.skills) as Skill[],
    capacityPoints: row.capacity_points,
  };
}

function mapRequest(row: RequestRow): QueueRequest {
  return {
    id: row.id,
    title: row.title,
    priority: row.priority,
    skill: row.skill,
    effortPoints: row.effort_points,
    createdAt: row.created_at,
    assignedAgentId: row.assigned_agent_id,
    unassignedReason: row.unassigned_reason,
  };
}

function insertSeed(database: Database.Database) {
  const addAgent = database.prepare(
    "INSERT INTO agents (id, name, skills, capacity_points) VALUES (?, ?, ?, ?)",
  );
  const addRequest = database.prepare(
    `INSERT INTO requests
      (id, title, priority, skill, effort_points, created_at, assigned_agent_id, unassigned_reason)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  for (const agent of seedAgents) {
    addAgent.run(
      agent.id,
      agent.name,
      JSON.stringify(agent.skills),
      agent.capacityPoints,
    );
  }

  for (const request of seedRequests) {
    addRequest.run(
      request.id,
      request.title,
      request.priority,
      request.skill,
      request.effortPoints,
      request.createdAt,
      request.assignedAgentId,
      request.unassignedReason,
    );
  }
}

export function getDatabase() {
  if (globalDatabase.quickOpsDatabase) return globalDatabase.quickOpsDatabase;

  const dataDirectory = path.join(process.cwd(), "data");
  mkdirSync(dataDirectory, { recursive: true });
  const database = new Database(path.join(dataDirectory, "quickops.sqlite"));
  database.pragma("journal_mode = WAL");
  database.pragma("foreign_keys = ON");
  database.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      skills TEXT NOT NULL,
      capacity_points INTEGER NOT NULL CHECK (capacity_points >= 0)
    );

    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL CHECK (length(title) BETWEEN 3 AND 120),
      priority INTEGER NOT NULL CHECK (priority IN (1, 2, 3)),
      skill TEXT NOT NULL CHECK (skill IN ('api', 'ui', 'data', 'security')),
      effort_points INTEGER NOT NULL CHECK (effort_points BETWEEN 1 AND 5),
      created_at TEXT NOT NULL,
      assigned_agent_id TEXT REFERENCES agents(id),
      unassigned_reason TEXT CHECK (unassigned_reason IN ('no_matching_skill', 'no_capacity'))
    );
  `);

  const seedIfEmpty = database.transaction(() => {
    const agentCount = database
      .prepare("SELECT COUNT(*) AS count FROM agents")
      .get() as { count: number };
    const requestCount = database
      .prepare("SELECT COUNT(*) AS count FROM requests")
      .get() as { count: number };

    if (agentCount.count === 0 && requestCount.count === 0) {
      insertSeed(database);
    }
  });
  seedIfEmpty();

  globalDatabase.quickOpsDatabase = database;
  return database;
}

export function listAgents(): Agent[] {
  const rows = getDatabase()
    .prepare("SELECT id, name, skills, capacity_points FROM agents ORDER BY id")
    .all() as AgentRow[];
  return rows.map(mapAgent);
}

export function listRequests(): QueueRequest[] {
  const rows = getDatabase()
    .prepare(
      `SELECT id, title, priority, skill, effort_points, created_at,
        assigned_agent_id, unassigned_reason
      FROM requests
      ORDER BY priority ASC, created_at ASC, id ASC`,
    )
    .all() as RequestRow[];
  return rows.map(mapRequest);
}

export function createRequest(input: NewRequest): QueueRequest {
  const request: QueueRequest = {
    id: `R-${randomUUID()}`,
    ...input,
    createdAt: new Date().toISOString(),
    assignedAgentId: null,
    unassignedReason: null,
  };

  getDatabase()
    .prepare(
      `INSERT INTO requests
        (id, title, priority, skill, effort_points, created_at, assigned_agent_id, unassigned_reason)
      VALUES (?, ?, ?, ?, ?, ?, NULL, NULL)`,
    )
    .run(
      request.id,
      request.title,
      request.priority,
      request.skill,
      request.effortPoints,
      request.createdAt,
    );

  return request;
}

export function runAssignment(): AssignmentSummary {
  const database = getDatabase();
  const run = database.transaction(() => {
    const agents = listAgents();
    const requests = listRequests();
    const result = assignRequests(agents, requests);
    const update = database.prepare(
      `UPDATE requests
      SET assigned_agent_id = ?, unassigned_reason = ?
      WHERE id = ? AND assigned_agent_id IS NULL`,
    );

    for (const request of result.requests) {
      if (request.assignedAgentId === null) {
        update.run(null, request.unassignedReason, request.id);
      } else if (requests.find((current) => current.id === request.id)?.assignedAgentId === null) {
        update.run(request.assignedAgentId, null, request.id);
      }
    }

    return result.summary;
  });

  return run();
}
