import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    name: "Daymark",
    description: "Chrome DevTools discovery metadata",
  });
}
