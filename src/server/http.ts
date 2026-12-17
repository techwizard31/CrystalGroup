import { NextResponse } from "next/server";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch (error) {
    console.warn("[API 400] Invalid JSON body", error);
    throw new HttpError(400, "Invalid JSON body");
  }
}

// Runs a route action and converts any failure into a clean JSON error response.
export async function handle(
  fn: () => Promise<Response | unknown>,
): Promise<Response> {
  try {
    const result = await fn();
    if (result instanceof Response) {
      return result;
    }
    return NextResponse.json(result ?? { ok: true });
  } catch (error) {
    if (error instanceof HttpError) {
      console.warn(`[API ${error.status}] ${error.message}`);
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("[API 500] Unhandled error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}