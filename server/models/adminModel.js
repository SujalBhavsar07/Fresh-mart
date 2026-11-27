import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    adminId: {
      type: String,
      default: () => 'ADM_' + Math.random().toString(36).substring(2, 9),
      unique: true,
      immutable: true,
    },

    name: {
      type: String,
      default: "Fresh Mart Admin",
    },

    email: {
      type: String,
      required: true,
      unique: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      default: "admin",
      immutable: true,
    },

    mustChangePassword: {
      type: Boolean,
      default: true,
    },

    lastPasswordChange: {
      type: Date,
      default: null,
    },

    activeSessionId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Admin", adminSchema);