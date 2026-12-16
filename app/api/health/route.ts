import { supabase } from "@/lib/supabase";

export async function GET() {
  const startedAt = performance.now();

  try {
    // Use standard GET (no head: true) so PostgREST returns the full error body if something fails
    const { error, status } = await supabase
      .from("test")
      .select("id")
      .limit(1);

    const latencyMs = Math.round(performance.now() - startedAt);

    if (error) {
      return Response.json(
        {
          status: "unhealthy",
          database: "error",
          httpStatus: status,
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
          latencyMs,
        },
        {
          status: 503,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    return Response.json(
      {
        status: "ok",
        database: "connected",
        latencyMs,
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (err) {
    return Response.json(
      {
        status: "unhealthy",
        database: "unreachable",
        message: err instanceof Error ? err.message : "Unknown error",
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
