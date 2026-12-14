import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
  status: {
    type: String,
    enum: ["Applied", "Under Review", "Shortlisted", "Interview", "Selected", "Rejected"],
    default: "Applied"
  },
  recruiterNote: { type: String, default: "", maxlength: 1000 }
}, { timestamps: true });

applicationSchema.index({ student: 1, job: 1 }, { unique: true });
export default mongoose.model("Application", applicationSchema);
