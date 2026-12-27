import { SKILLS, type NewRequest, type Priority, type Skill } from "./types";

export type ValidationResult =
  | { success: true; data: NewRequest }
  | { success: false; errors: Record<string, string> };

export function validateNewRequest(value: unknown): ValidationResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { success: false, errors: { form: "Request body must be an object." } };
  }

  const input = value as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const title = typeof input.title === "string" ? input.title.trim() : "";

  if (title.length < 3 || title.length > 120) {
    errors.title = "Title must be between 3 and 120 characters.";
  }

  const priority = input.priority;
  if (priority !== 1 && priority !== 2 && priority !== 3) {
    errors.priority = "Priority must be 1, 2, or 3.";
  }

  const skill = input.skill;
  if (typeof skill !== "string" || !SKILLS.includes(skill as Skill)) {
    errors.skill = "Choose api, ui, data, or security.";
  }

  const effortPoints = input.effortPoints;
  if (
    typeof effortPoints !== "number" ||
    !Number.isInteger(effortPoints) ||
    effortPoints < 1 ||
    effortPoints > 5
  ) {
    errors.effortPoints = "Effort must be a whole number from 1 to 5.";
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      title,
      priority: priority as Priority,
      skill: skill as Skill,
      effortPoints: effortPoints as number,
    },
  };
}
