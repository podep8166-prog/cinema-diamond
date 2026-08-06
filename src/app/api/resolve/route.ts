import { NextResponse } from "next/server";
import { resolveStreamingSources } from "@/lib/streamingResolver";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const type = searchParams.get("type") as "movie" | "tv" | "anime";
  const season = searchParams.get("season") ? parseInt(searchParams.get("season")!) : 1;
  const episode = searchParams.get("episode") ? parseInt(searchParams.get("episode")!) : 1;
  const preferred = searchParams.get("preferred"); // Personal Preference
  
  if (!id || !type) {
    return NextResponse.json({ error: "Missing id or type" }, { status: 400 });
  }

  try {
    const data = await resolveStreamingSources(id, type, season, episode, preferred || undefined);
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
