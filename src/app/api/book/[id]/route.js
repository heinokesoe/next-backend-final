import corsHeaders from "@/lib/cors";
import { getClientPromise } from "@/lib/mongodb";
import { NextResponse } from "next/server";
import { requireAuth, requireAdmin } from "@/lib/auth";
import { ObjectId } from "mongodb";

const DB_NAME = process.env.DB_NAME || "librarydb";

export async function OPTIONS(req) {
  return new Response(null, { status: 200, headers: corsHeaders });
}

export async function GET(req, { params }) {
  const { user, error } = requireAuth(req);
  if (error) return error;

  try {
    const { id } = await params;
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const book = await db.collection("books").findOne({ _id: new ObjectId(id) });

    if (!book) {
      return NextResponse.json({ message: "Book not found" }, { status: 404, headers: corsHeaders });
    }
    // Non-admin users cannot see deleted books
    if (book.status === "DELETED" && user.role !== "ADMIN") {
      return NextResponse.json({ message: "Book not found" }, { status: 404, headers: corsHeaders });
    }
    return NextResponse.json(book, { headers: corsHeaders });
  } catch (err) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}

export async function PATCH(req, { params }) {
  const { user, error } = requireAdmin(req);
  if (error) return error;

  try {
    const { id } = await params;
    const data = await req.json();
    const { title, author, quantity, location, status } = data;

    const updateFields = {};
    if (title !== undefined) updateFields.title = title;
    if (author !== undefined) updateFields.author = author;
    if (quantity !== undefined) updateFields.quantity = quantity;
    if (location !== undefined) updateFields.location = location;
    if (status !== undefined) updateFields.status = status;

    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const result = await db.collection("books").updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ message: "Book not found" }, { status: 404, headers: corsHeaders });
    }
    return NextResponse.json({ message: "Book updated" }, { headers: corsHeaders });
  } catch (err) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}

export async function DELETE(req, { params }) {
  const { user, error } = requireAdmin(req);
  if (error) return error;

  try {
    const { id } = await params;
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    // Soft delete: set status to DELETED
    const result = await db.collection("books").updateOne(
      { _id: new ObjectId(id) },
      { $set: { status: "DELETED" } }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ message: "Book not found" }, { status: 404, headers: corsHeaders });
    }
    return NextResponse.json({ message: "Book deleted" }, { headers: corsHeaders });
  } catch (err) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}
