export const SKILLS = ["api", "ui", "data", "security"] as const;

export type Skill = (typeof SKILLS)[number];
export type Priority = 1 | 2 | 3;
export type UnassignedReason = "no_matching_skill" | "no_capacity";

export type Agent = {
  id: string;
  name: string;
  skills: Skill[];
  capacityPoints: number;
};

export type QueueRequest = {
  id: string;
  title: string;
  priority: Priority;
  skill: Skill;
  effortPoints: number;
  createdAt: string;
  assignedAgentId: string | null;
  unassignedReason: UnassignedReason | null;
};

export type NewRequest = Pick<
  QueueRequest,
  "title" | "priority" | "skill" | "effortPoints"
>;

export type AssignmentSummary = {
  assignedCount: number;
  unassignedIds: string[];
};

export type AssignmentResult = {
  requests: QueueRequest[];
  summary: AssignmentSummary;
};
