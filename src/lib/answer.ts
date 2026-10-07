export function displayAnswer(answer: string) {
  const value = Number(answer);
  if (!Number.isFinite(value) || answer.trim() === "") return answer;
  if (Number.isInteger(value)) return String(value);
  for (let denominator = 2; denominator <= 120; denominator++) {
    const numerator = Math.round(value * denominator);
    if (Math.abs(numerator / denominator - value) < 1e-10)
      return `${numerator}/${denominator}`;
  }
  return answer;
}
