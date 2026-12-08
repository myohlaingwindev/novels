// A hint for the sign-up form only. The one rule enforced is the 8-character minimum in signUp.
export function passwordStrength(password: string): { bars: number; label: "" | "Weak" | "Fair" | "Strong" } {
  if (!password) return { bars: 0, label: "" };
  if (password.length < 8) return { bars: 1, label: "Weak" };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z\d]/].filter((kind) => kind.test(password)).length;
  const bars = 1 + Number(password.length >= 12) + Number(kinds >= 2) + Number(kinds >= 3);
  return { bars, label: bars === 1 ? "Weak" : bars === 2 ? "Fair" : "Strong" };
}
