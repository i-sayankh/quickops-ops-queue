import { describe, expect, it } from "vitest";
import { validateNewRequest } from "./validation";

describe("validateNewRequest", () => {
  it("accepts a valid request and trims its title", () => {
    expect(
      validateNewRequest({
        title: "  Fix API timeout  ",
        priority: 1,
        skill: "api",
        effortPoints: 3,
      }),
    ).toEqual({
      success: true,
      data: {
        title: "Fix API timeout",
        priority: 1,
        skill: "api",
        effortPoints: 3,
      },
    });
  });

  it("rejects malformed objects and invalid field values", () => {
    expect(validateNewRequest(null)).toMatchObject({
      success: false,
      errors: { form: expect.any(String) },
    });

    const result = validateNewRequest({
      title: "x",
      priority: 4,
      skill: "network",
      effortPoints: 0,
    });

    expect(result).toMatchObject({
      success: false,
      errors: {
        title: expect.any(String),
        priority: expect.any(String),
        skill: expect.any(String),
        effortPoints: expect.any(String),
      },
    });
  });
});
