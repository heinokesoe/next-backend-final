// Students must implement authentication and role-based logic as required in the exam.
import corsHeaders from "@/lib/cors";
import { getClientPromise } from "@/lib/mongodb";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";

const DB_NAME = process.env.DB_NAME || "librarydb";

export async function OPTIONS(req) {
  return new Response(null, {
    status: 200,
    headers: corsHeaders,
  });
}

export async function GET (req) {
  const { user, error } = requireAuth(req);
  if (error) return error;

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const profile = await db.collection("users").findOne(
      { email: user.email },
      { projection: { password: 0 } }
    );
    if (!profile) {
      return NextResponse.json({ message: "User not found" }, { status: 404, headers: corsHeaders });
    }
    return NextResponse.json(profile, { headers: corsHeaders });
  } catch(error) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}