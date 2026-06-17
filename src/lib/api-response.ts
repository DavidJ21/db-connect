import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function success<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ success: true, data }, { status });
}

export function error(message: string, status = 400): NextResponse {
  return NextResponse.json({ success: false, error: message }, { status });
}

export function zodError(err: ZodError): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: "Validation failed",
      fields: err.flatten().fieldErrors,
    },
    { status: 422 }
  );
}
