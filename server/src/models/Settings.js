import mongoose from "mongoose";

const statSchema = new mongoose.Schema(
  {
    value: { type: String, trim: true, maxlength: 12, default: "" }, // "15+", "200", "1:1"
    label: { type: String, trim: true, maxlength: 60, default: "" },
  },
  { _id: false }
);

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "site", unique: true, immutable: true },
    phonePrimary: { type: String, trim: true, default: "" },
    phoneSecondary: { type: String, trim: true, default: "" },
    whatsappNumber: { type: String, trim: true, default: "" }, // digits only, with country code
    email: { type: String, trim: true, default: "" },
    officeAddress: { type: String, trim: true, default: "" },
    mapUrl: { type: String, trim: true, default: "" },
    officeHours: { type: String, trim: true, default: "" },
    social: {
      instagram: { type: String, trim: true, default: "" },
      youtube: { type: String, trim: true, default: "" },
      linkedin: { type: String, trim: true, default: "" },
      facebook: { type: String, trim: true, default: "" },
    },
    yearsExperience: { type: Number, min: 0, max: 99, default: 15 },
    stats: { type: [statSchema], default: [] },
    websiteUrl: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

settingsSchema.statics.get = async function get() {
  return (await this.findOne({ key: "site" })) || this.create({ key: "site" });
};

export const Settings = mongoose.model("Settings", settingsSchema);
