import mongoose from "mongoose";

// 1. Connect to MongoDB
try {
  await mongoose.connect("mongodb://127.0.0.1:27017/first-db");
  console.log("✅ MongoDB connected");
} catch (err) {
  console.error("❌ Connection error:", err);
}

// 2. Define schema
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  age: Number,
});

// 3. Create model
const User = mongoose.model("User", userSchema);

// 4. Insert sample data
async function runDemo() {
  const newUser = new User({
    name: "Alice ES6",
    email: "alice.es6@example.com",
    age: 30,
  });

  await newUser.save();
  console.log("✅ User saved:", newUser);
  mongoose.connection.close();
}

await runDemo();
