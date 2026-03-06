import corsHeaders from "@/lib/cors";
import { getClientPromise } from "@/lib/mongodb";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { ObjectId } from "mongodb";

const DB_NAME = process.env.DB_NAME || "librarydb";

export async function OPTIONS(req) {
  return new Response(null, { status: 200, headers: corsHeaders });
}

export async function GET(req) {
  const { user, error } = requireAuth(req);
  if (error) return error;

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);

    // ADMIN sees all requests; USER sees only their own
    const query = user.role === "ADMIN" ? {} : { userId: user.id };
    const borrows = await db.collection("borrows").find(query).sort({ createdAt: -1 }).toArray();
    return NextResponse.json(borrows, { headers: corsHeaders });
  } catch (err) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}

export async function POST(req) {
  const { user, error } = requireAuth(req);
  if (error) return error;

  // Only USER role can submit borrow requests
  if (user.role !== "USER") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403, headers: corsHeaders });
  }

  const data = await req.json();
  const { bookId, targetDate } = data;

  if (!bookId || !targetDate) {
    return NextResponse.json({ message: "bookId and targetDate are required" }, { status: 400, headers: corsHeaders });
  }

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);

    const book = await db.collection("books").findOne({
      _id: new ObjectId(bookId),
      status: { $ne: "DELETED" }
    });
    if (!book) {
      return NextResponse.json({ message: "Book not found" }, { status: 404, headers: corsHeaders });
    }

    const status = book.quantity > 0 ? "INIT" : "CLOSE-NO-AVAILABLE-BOOK";

    const result = await db.collection("borrows").insertOne({
      userId: user.id,
      userEmail: user.email,
      bookId: bookId,
      bookTitle: book.title,
      createdAt: new Date(),
      targetDate: new Date(targetDate),
      status: status
    });

    return NextResponse.json({ id: result.insertedId, status }, { status: 201, headers: corsHeaders });
  } catch (err) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}

export async function PATCH(req) {
  const { user, error } = requireAuth(req);
  if (error) return error;

  const data = await req.json();
  const { borrowId, status } = data;

  if (!borrowId || !status) {
    return NextResponse.json({ message: "borrowId and status are required" }, { status: 400, headers: corsHeaders });
  }

  const adminStatuses = ["ACCEPTED", "CANCEL-ADMIN", "CLOSE-NO-AVAILABLE-BOOK"];
  const userStatuses = ["CANCEL-USER"];

  if (user.role === "ADMIN") {
    if (!adminStatuses.includes(status)) {
      return NextResponse.json({ message: "Invalid status" }, { status: 400, headers: corsHeaders });
    }
  } else {
    if (!userStatuses.includes(status)) {
      return NextResponse.json({ message: "Invalid status" }, { status: 400, headers: corsHeaders });
    }
  }

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);

    const query = { _id: new ObjectId(borrowId) };
    // Regular users can only update their own requests
    if (user.role !== "ADMIN") query.userId = user.id;

    const result = await db.collection("borrows").updateOne(query, { $set: { status } });
    if (result.matchedCount === 0) {
      return NextResponse.json({ message: "Borrow request not found or unauthorized" }, { status: 404, headers: corsHeaders });
    }
    return NextResponse.json({ message: "Status updated" }, { headers: corsHeaders });
  } catch (err) {
    return NextResponse.json({ message: "Internal server error" }, { status: 500, headers: corsHeaders });
  }
}