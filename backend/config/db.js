import mongoose from "mongoose";

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("Database connection error: MONGODB_URI is not defined in environment variables.");
    return false;
  }

  try {
    await mongoose.connect(uri);
    console.log("MongoDB connected successfully");

    mongoose.connection.on("error", (err) => {
      console.error("MongoDB runtime error:", err?.message || err);
    });
    mongoose.connection.on("disconnected", () => {
      console.warn("MongoDB disconnected");
    });

    return true;
  } catch (err) {
    console.error("Database connection failed:", err?.message || err);
    if (err?.code === "ENOTFOUND" || err?.code === "ECONNREFUSED") {
      console.error(
        "Check that MONGODB_URI is correct, your MongoDB Atlas cluster is active, and DNS/network access is available."
      );
    }
    return false;
  }
};
