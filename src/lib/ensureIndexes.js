
import { getClientPromise } from "@/lib/mongodb";
import bcrypt from "bcrypt";

const DB_NAME = process.env.DB_NAME || "librarydb";

export async function ensureIndexes() {
  const client = await getClientPromise();
  const db = client.db(DB_NAME);

  // User indexes
  const userCollection = db.collection("users");
  await userCollection.createIndex({ email: 1 }, { unique: true });

  // Book indexes
  const bookCollection = db.collection("books");
  await bookCollection.createIndex({ title: 1 });
  await bookCollection.createIndex({ author: 1 });

  // Seed required test users
  const adminExists = await userCollection.findOne({ email: "admin@test.com" });
  if (!adminExists) {
    await userCollection.insertOne({
      username: "admin",
      email: "admin@test.com",
      password: await bcrypt.hash("admin123", 10),
      firstname: "Admin",
      lastname: "User",
      role: "ADMIN",
      status: "ACTIVE"
    });
  }

  const userExists = await userCollection.findOne({ email: "user@test.com" });
  if (!userExists) {
    await userCollection.insertOne({
      username: "testuser",
      email: "user@test.com",
      password: await bcrypt.hash("user123", 10),
      firstname: "Test",
      lastname: "User",
      role: "USER",
      status: "ACTIVE"
    });
  }

  return { message: "Indexes ensured and test users seeded" };
}