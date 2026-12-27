import type { Agent, AssignmentResult, QueueRequest } from "./types";

function compareRequests(a: QueueRequest, b: QueueRequest) {
  return (
    a.priority - b.priority ||
    a.createdAt.localeCompare(b.createdAt) ||
    a.id.localeCompare(b.id)
  );
}

export function assignRequests(
  agents: Agent[],
  currentRequests: QueueRequest[],
): AssignmentResult {
  const remainingCapacity = new Map(
    agents.map((agent) => [agent.id, agent.capacityPoints]),
  );

  for (const request of currentRequests) {
    if (request.assignedAgentId === null) continue;
    const remaining = remainingCapacity.get(request.assignedAgentId);
    if (remaining !== undefined) {
      remainingCapacity.set(
        request.assignedAgentId,
        remaining - request.effortPoints,
      );
    }
  }

  const requests = currentRequests.map((request) => ({ ...request }));
  const unassigned = requests
    .filter((request) => request.assignedAgentId === null)
    .sort(compareRequests);
  let assignedCount = 0;

  for (const request of unassigned) {
    const skilledAgents = agents.filter((agent) =>
      agent.skills.includes(request.skill),
    );

    if (skilledAgents.length === 0) {
      request.unassignedReason = "no_matching_skill";
      continue;
    }

    const eligibleAgents = skilledAgents
      .filter(
        (agent) =>
          (remainingCapacity.get(agent.id) ?? 0) >= request.effortPoints,
      )
      .sort((a, b) => {
        const afterA = (remainingCapacity.get(a.id) ?? 0) - request.effortPoints;
        const afterB = (remainingCapacity.get(b.id) ?? 0) - request.effortPoints;
        return afterB - afterA || a.id.localeCompare(b.id);
      });

    const agent = eligibleAgents[0];
    if (!agent) {
      request.unassignedReason = "no_capacity";
      continue;
    }

    request.assignedAgentId = agent.id;
    request.unassignedReason = null;
    remainingCapacity.set(
      agent.id,
      (remainingCapacity.get(agent.id) ?? 0) - request.effortPoints,
    );
    assignedCount += 1;
  }

  return {
    requests,
    summary: {
      assignedCount,
      unassignedIds: requests
        .filter((request) => request.assignedAgentId === null)
        .sort(compareRequests)
        .map((request) => request.id),
    },
  };
}
