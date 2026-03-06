import corsHeaders from "@/lib/cors";
import { getClientPromise } from "@/lib/mongodb";
import { NextResponse } from "next/server";
import { requireAuth, requireAdmin } from "@/lib/auth";

const DB_NAME = process.env.DB_NAME || "librarydb";

export async function OPTIONS(req) {
  return new Response(null, { status: 200, headers: corsHeaders });
}

export async function GET(req) {
  const { user, error } = requireAuth(req);
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const title = searchParams.get("title");
  const author = searchParams.get("author");

  const query = {};
  // ADMIN can see deleted books; normal users cannot
  if (user.role !== "ADMIN") {
    query.status = { $ne: "DELETED" };
  }
  if (title) query.title = { $regex: title, $options: "i" };
  if (author) query.author = { $regex: author, $options: "i" };

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const books = await db.collection("books").find(query).toArray();
    return NextResponse.json(books, { headers: corsHeaders });
  } catch (err) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}

export async function POST(req) {
  const { user, error } = requireAdmin(req);
  if (error) return error;

  const data = await req.json();
  const { title, author, quantity, location } = data;

  if (!title || !author) {
    return NextResponse.json({ message: "Title and author are required" }, { status: 400, headers: corsHeaders });
  }

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const result = await db.collection("books").insertOne({
      title,
      author,
      quantity: quantity !== undefined ? quantity : 1,
      location: location || "",
      status: "ACTIVE"
    });
    return NextResponse.json({ id: result.insertedId }, { status: 201, headers: corsHeaders });
  } catch (err) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}
