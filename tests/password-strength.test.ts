import { describe, expect, test } from "vitest";
import { passwordStrength } from "@/services/auth/password-strength";

describe("password strength", () => {
  test("rates by length and kinds of character", () => {
    expect(passwordStrength("")).toEqual({ bars: 0, label: "" });
    expect(passwordStrength("Ab1!")).toEqual({ bars: 1, label: "Weak" });
    expect(passwordStrength("abcdefgh")).toEqual({ bars: 1, label: "Weak" });
    expect(passwordStrength("password1")).toEqual({ bars: 2, label: "Fair" });
    expect(passwordStrength("Password1")).toEqual({ bars: 3, label: "Strong" });
    expect(passwordStrength("Password1-long")).toEqual({ bars: 4, label: "Strong" });
  });
});
