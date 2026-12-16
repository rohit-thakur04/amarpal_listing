import mongoose from "mongoose";

export const ENQUIRY_STATUSES = ["new", "contacted", "closed"];

const enquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    interest: { type: String, trim: true, maxlength: 120, default: "" },
    message: { type: String, trim: true, maxlength: 2000, default: "" },
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
    status: { type: String, enum: ENQUIRY_STATUSES, default: "new", index: true },
  },
  { timestamps: true }
);

enquirySchema.index({ createdAt: -1 });

export const Enquiry = mongoose.model("Enquiry", enquirySchema);
