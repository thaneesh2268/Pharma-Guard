export async function readJsonResponse<T = any>(
  response: Response,
  fallbackError: string
): Promise<T> {
  const rawText = await response.text();
  if (!rawText || !rawText.trim()) {
    throw new Error(fallbackError);
  }

  let parsed: any;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(fallbackError);
  }

  if (!response.ok) {
    const serverError =
      parsed && typeof parsed.error === 'string' && parsed.error.trim()
        ? parsed.error.trim()
        : fallbackError;
    throw new Error(serverError);
  }

  return parsed as T;
}

export async function readOptionalJson<T = any>(response: Response): Promise<T | null> {
  if (!response.ok) return null;
  const rawText = await response.text();
  if (!rawText || !rawText.trim()) return null;
  try {
    return JSON.parse(rawText) as T;
  } catch {
    return null;
  }
}
