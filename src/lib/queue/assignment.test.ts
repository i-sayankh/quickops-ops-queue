import { describe, expect, it } from "vitest";
import { assignRequests } from "./assignment";
import { seedAgents, seedRequests } from "./seed";
import type { Agent, QueueRequest } from "./types";

function makeRequest(
  overrides: Partial<QueueRequest> = {},
): QueueRequest {
  return {
    id: "R200",
    title: "Test request",
    priority: 1,
    skill: "api",
    effortPoints: 1,
    createdAt: "2026-11-10T12:00:00.000Z",
    assignedAgentId: null,
    unassignedReason: null,
    ...overrides,
  };
}

function makeAgent(overrides: Partial<Agent> = {}): Agent {
  return {
    id: "A1",
    name: "Anika",
    skills: ["api"],
    capacityPoints: 4,
    ...overrides,
  };
}

describe("assignRequests", () => {
  it("records a skill mismatch when no agent has the skill", () => {
    const result = assignRequests(
      [makeAgent()],
      [makeRequest({ skill: "security" })],
    );

    expect(result.requests[0]).toMatchObject({
      assignedAgentId: null,
      unassignedReason: "no_matching_skill",
    });
    expect(result.summary.unassignedIds).toEqual(["R200"]);
  });

  it("records insufficient capacity when skilled agents cannot fit the effort", () => {
    const result = assignRequests(
      [makeAgent({ capacityPoints: 2 })],
      [makeRequest({ effortPoints: 3 })],
    );

    expect(result.requests[0]).toMatchObject({
      assignedAgentId: null,
      unassignedReason: "no_capacity",
    });
  });

  it("chooses the agent with the most capacity left, then the lowest ID on a tie", () => {
    const mostRemaining = assignRequests(
      [
        makeAgent({ id: "A1", capacityPoints: 5 }),
        makeAgent({ id: "A2", capacityPoints: 4 }),
      ],
      [makeRequest()],
    );
    expect(mostRemaining.requests[0].assignedAgentId).toBe("A1");

    const agents = [
      makeAgent({ id: "A2", name: "Dev", capacityPoints: 4 }),
      makeAgent({ id: "A1", name: "Anika", capacityPoints: 4 }),
    ];
    const result = assignRequests(agents, [makeRequest()]);

    expect(result.requests[0].assignedAgentId).toBe("A1");
  });

  it("processes the supplied seed in priority, time, and ID order", () => {
    const result = assignRequests(seedAgents, seedRequests);

    expect(result.summary).toEqual({
      assignedCount: 6,
      unassignedIds: ["R105", "R106", "R108"],
    });
    expect(result.requests.find((request) => request.id === "R105")?.unassignedReason)
      .toBe("no_matching_skill");
    expect(result.requests.find((request) => request.id === "R108")?.unassignedReason)
      .toBe("no_capacity");
  });

  it("leaves existing assignments unchanged and produces the same state on a second run", () => {
    const first = assignRequests(seedAgents, seedRequests);
    const second = assignRequests(seedAgents, first.requests);

    expect(second.summary.assignedCount).toBe(0);
    expect(second).toEqual({
      requests: first.requests,
      summary: {
        assignedCount: 0,
        unassignedIds: first.summary.unassignedIds,
      },
    });
  });
});
