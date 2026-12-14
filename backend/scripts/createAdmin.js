import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../src/models/User.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.includes("replace_this")) {
  console.error("Set a unique JWT_SECRET in backend/.env before creating an admin.");
  process.exit(1);
}
if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env.");
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI);
  const email = process.env.ADMIN_EMAIL.toLowerCase().trim();
  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`An account already exists for ${email}. No changes made.`);
  } else {
    const password = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    await User.create({
      name: process.env.ADMIN_NAME || "Placement Administrator",
      email,
      password,
      role: "admin"
    });
    console.log(`Admin account created: ${email}`);
    console.log("Sign in with the password configured in backend/.env.");
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
