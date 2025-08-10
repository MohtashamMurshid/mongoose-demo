import express from "express";
import cors from "cors";
import morgan from "morgan";
import mongoose from "mongoose";

/**
 * Node.js + Express + Mongoose: Basic CRUD Tutorial API
 *
 * What you'll learn:
 * - How to connect to MongoDB with Mongoose
 * - How to define a schema and create a model
 * - How to build classic CRUD HTTP endpoints
 * - How to use JSDoc to document your API
 *
 * Base path: /api/users
 * Endpoints:
 * - GET    /            List all users
 * - GET    /:id         Get a single user by id
 * - POST   /            Create a new user
 * - PUT    /:id         Replace a user (full update)
 * - PATCH  /:id         Partially update a user
 * - DELETE /:id         Delete a user
 *
 * Quickstart:
 * 1) Start MongoDB locally or set MONGODB_URI
 * 2) npm start
 * 3) Try the API with curl:
 *    curl -X POST http://localhost:3000/api/users \
 *      -H "Content-Type: application/json" \
 *      -d '{"name":"Alice","email":"alice@example.com","age":30}'
 *
 *    curl http://localhost:3000/api/users
 *    curl http://localhost:3000/api/users/<id>
 *    curl -X PATCH http://localhost:3000/api/users/<id> \
 *      -H "Content-Type: application/json" -d '{"age":31}'
 *    curl -X DELETE http://localhost:3000/api/users/<id>
 */

// ----- App setup
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// ----- Database setup
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/first-db";

// Connect on boot and start server only when DB is ready
try {
  await mongoose.connect(MONGODB_URI);
  console.log("✅ MongoDB connected");
} catch (err) {
  console.error("❌ MongoDB connection error:", err);
  process.exit(1);
}

/**
 * @typedef {object} UserInput
 * @property {string} name - Full name (2-100 chars)
 * @property {string} email - Unique email address
 * @property {number} [age=18] - Age between 0 and 130
 *
 * @typedef {UserInput & {
 *   _id: import('mongoose').Types.ObjectId,
 *   createdAt: string,
 *   updatedAt: string,
 * }} User
 */
/**
 * User schema/model with simple constraints and timestamps.
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /.+@.+\..+/,
    },
    age: {
      type: Number,
      min: 0,
      max: 130,
      default: 18,
    },
  },
  { timestamps: true }
);

/** @type {import('mongoose').Model} */
const User = mongoose.model("User", userSchema);

// ----- Helpers
/**
 * Wrap an async route handler and forward errors to Express.
 * @param {import('express').RequestHandler} handler
 * @returns {import('express').RequestHandler}
 */
function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// ----- Routes
/**
 * GET /api/health
 * Quick health endpoint.
 */
app.get("/api/health", (req, res) => res.status(200).json({ status: "ok" }));

/**
 * List all users
 *
 * GET /api/users
 *
 * @example
 * // curl http://localhost:3000/api/users
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
app.get(
  "/api/users",
  asyncHandler(async (req, res) => {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users);
  })
);

/**
 * Get a single user by id
 *
 * GET /api/users/:id
 *
 * @example
 * // curl http://localhost:3000/api/users/<id>
 */
app.get(
  "/api/users/:id",
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  })
);

/**
 * Create a new user
 *
 * POST /api/users
 * Body: { name, email, age }
 *
 * @example
 * // curl -X POST http://localhost:3000/api/users \
 * //   -H "Content-Type: application/json" \
 * //   -d '{"name":"Alice","email":"alice@example.com","age":30}'
 */
app.post(
  "/api/users",
  asyncHandler(async (req, res) => {
    /** @type {UserInput} */
    const payload = req.body;
    const user = new User(payload);
    await user.save();
    res.status(201).json(user);
  })
);

/**
 * Replace a user (full update)
 *
 * PUT /api/users/:id
 *
 * Provide the full object: { name, email, age }
 */
app.put(
  "/api/users/:id",
  asyncHandler(async (req, res) => {
    const replaced = await User.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
      overwrite: true,
    });
    if (!replaced) return res.status(404).json({ message: "User not found" });
    res.json(replaced);
  })
);

/**
 * Partially update a user
 *
 * PATCH /api/users/:id
 */
app.patch(
  "/api/users/:id",
  asyncHandler(async (req, res) => {
    const updated = await User.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ message: "User not found" });
    res.json(updated);
  })
);

/**
 * Delete a user
 *
 * DELETE /api/users/:id
 */
app.delete(
  "/api/users/:id",
  asyncHandler(async (req, res) => {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "User not found" });
    res.status(204).send();
  })
);
// (Optional) Add HEAD/OPTIONS routes if you want to teach those too

// ----- Not found handler
app.use((req, res, next) => {
  res.status(404).json({ message: "Route not found" });
});

// ----- Error handler
// Centralized error response with minimal leakage in prod
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error("❌ Error:", err);
  if (err?.name === "ValidationError") {
    return res
      .status(400)
      .json({ message: "Validation error", details: err.errors });
  }
  res.status(500).json({ message: "Internal server error" });
});

// ----- Start server
app.listen(PORT, () => {
  console.log(`🚀 Server listening on http://localhost:${PORT}`);
});
