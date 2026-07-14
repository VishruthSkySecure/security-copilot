export type DataSourceMode = "mock" | "api";

function getPositiveNumber(value: string | undefined, fallback: number): number {
  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : fallback;
}

const mode: DataSourceMode =
  process.env.NEXT_PUBLIC_DATA_MODE === "api" ? "api" : "mock";

export const dataSourceConfig = Object.freeze({
  mode,
  apiBaseUrl: (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api").replace(
    /\/$/,
    "",
  ),
  pollIntervalMs: getPositiveNumber(
    process.env.NEXT_PUBLIC_POLL_INTERVAL_MS,
    5000,
  ),
});

