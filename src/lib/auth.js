import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";
import corsHeaders from "@/lib/cors";

const JWT_SECRET = process.env.JWT_SECRET || "mydefaulyjwtsecret";

export function verifyToken(req) {
  const cookieHeader = req.headers.get("cookie") || "";
  const tokenMatch = cookieHeader.match(/(?:^|;\s*)token=([^;]+)/);
  const token = tokenMatch ? decodeURIComponent(tokenMatch[1]) : null;
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

export function requireAuth(req) {
  const user = verifyToken(req);
  if (!user) {
    return { error: NextResponse.json({ message: "Unauthorized" }, { status: 401, headers: corsHeaders }) };
  }
  return { user };
}

export function requireAdmin(req) {
  const { user, error } = requireAuth(req);
  if (error) return { error };
  if (user.role !== "ADMIN") {
    return { error: NextResponse.json({ message: "Forbidden" }, { status: 403, headers: corsHeaders }) };
  }
  return { user };
}
