import mongoose from "mongoose";

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  company: { type: String, required: true, trim: true, maxlength: 120 },
  location: { type: String, required: true, trim: true },
  description: { type: String, required: true, maxlength: 5000 },
  requirements: [{ type: String, trim: true }],
  eligibleDepartments: [{ type: String, trim: true }],
  minCgpa: { type: Number, min: 0, max: 10, default: 0 },
  graduationYear: { type: Number, min: 2000, max: 2100 },
  packageLpa: { type: Number, min: 0, default: 0 },
  employmentType: { type: String, enum: ["Full-time", "Internship", "Part-time"], default: "Full-time" },
  deadline: { type: Date, required: true },
  status: { type: String, enum: ["open", "closed"], default: "open" },
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

export default mongoose.model("Job", jobSchema);
