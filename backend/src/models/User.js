import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ["student", "recruiter", "admin"], default: "student" },
  phone: { type: String, default: "", trim: true },
  department: { type: String, default: "", trim: true },
  graduationYear: { type: Number, min: 2000, max: 2100 },
  cgpa: { type: Number, min: 0, max: 10 },
  skills: [{ type: String, trim: true }],
  company: { type: String, default: "", trim: true },
  resumePath: { type: String, default: "" }
}, { timestamps: true });

export default mongoose.model("User", userSchema);
