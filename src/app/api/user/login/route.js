
// REFERENCE: This file is provided as a user login example.
// Students must implement authentication and role-based logic as required in the exam.
import corsHeaders from "@/lib/cors";
import { getClientPromise } from "@/lib/mongodb";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";

const JWT_SECRET = process.env.JWT_SECRET || "mydefaulyjwtsecret";
const DB_NAME = process.env.DB_NAME || "librarydb";

export async function OPTIONS(req) {
  return new Response(null, {
    status: 200,
    headers: corsHeaders,
  });
}

export async function POST(req) {
  const data = await req.json();
  const { email, password } = data;

  if (!email || !password) {
    return NextResponse.json({
      message: "Missing email or password"
    }, {
      status: 400,
      headers: corsHeaders
    });
  }

  try {
    const client = await getClientPromise();
    const db = client.db(DB_NAME);
    const user = await db.collection("users").findOne({ email });
    if (!user) {
      return NextResponse.json({
        message: "Invalid email or password"
      }, {
        status: 401,
        headers: corsHeaders
      });
    }
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return NextResponse.json({
        message: "Invalid email or password"
      }, {
        status: 401,
        headers: corsHeaders
      });
    }
    // Generate JWT including role
    const token = jwt.sign({
      id: user._id.toString(),
      email: user.email,
      username: user.username,
      role: user.role || "USER"
    }, JWT_SECRET, { expiresIn: "7d" });

    // Set JWT as HTTP-only cookie and return user info
    const response = NextResponse.json({
      message: "Login successful",
      email: user.email,
      username: user.username,
      role: user.role || "USER",
      id: user._id.toString()
    }, {
      status: 200,
      headers: corsHeaders
    });
    response.cookies.set("token", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      secure: process.env.NODE_ENV === "production"
    });
    return response;
  } catch (exception) {
    return NextResponse.json({
      message: "Internal server error"
    }, {
      status: 500,
      headers: corsHeaders
    });
  }
}
