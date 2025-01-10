const express = require("express");
const cors = require("cors");
const { MongoClient, ObjectId } = require("mongodb");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection URL
const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

async function run() {
  try {
    // Connect to MongoDB
    await client.connect();
    console.log("Connected to MongoDB");

    const db = client.db("expenseTracker");
    const expenseCollection = db.collection("expenses");
    const usersCollection = db.collection("users");

    app.post("/api/v1/register", async (req, res) => {
      const { name, email, password } = req.body;
      const existingUser = await usersCollection.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "User already exists",
        });
      }
      await usersCollection.insertOne({
        name,
        email,
        password,
      });

      res.status(201).json({
        success: true,
        message: "User registered successfully",
      });
    });

    // User Login
    app.post("/api/v1/login", async (req, res) => {
      const { email, password } = req.body;

      const user = await usersCollection.findOne({ email });
      if (!user) {
        return res.status(401).json({ message: "user not found" });
      }

      const isPasswordValid = user.password == password;
      if (!isPasswordValid) {
        return res.status(401).json({ message: "password is wrong" });
      }

      res.json({
        success: true,
        message: "Login successful",
        email: req.body.email,
        name: user.name,
      });
    });

    app.post("/api/v1/expense", async (req, res) => {
      const expense = req.body;
      await expenseCollection.insertOne(expense);
      res.json({
        success: true,
        message: "Expense Added successfully",
        expense: expense,
      });
    });

    //get all listings
    app.get("/api/v1/all-tasks", async (req, res) => {
      try {
        const email = req.query.email;
        const type = req.query.type;
        const search = req.query.search;
        let query = {};

        if (email) {
          query.sellerEmail = email;
        }

        if (type) {
          query.type = type;
        }

        if (search) {
          query.address = { $regex: search, $options: "i" };
        }

        const result = await taskCollection.find(query).toArray();
        res.send(result);
      } catch (error) {
        console.error("Error fetching tasks:", error);
        res.status(500).send("An error occurred while fetching tasks");
      }
    });

    //get single listing
    app.get("/api/v1/task/:id", async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const result = await taskCollection.find(filter).toArray();
      res.send(result);
    });

    app.delete("/api/v1/task/:id", async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      try {
        const result = await taskCollection.deleteOne(filter);
        res.send(result);
      } catch (error) {
        res
          .status(500)
          .send({ error: "An error occurred while deleting the task" });
      }
    });

    app.put("/api/v1/task/:id", async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const update = { $set: { status: "Deal Confirmed" } };
      const result = await taskCollection.updateOne(filter, update);
      res.send({ message: "Sale status updated to accepted", result });
    });

    // Start the server
    app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
    });
  } finally {
  }
}

run().catch(console.dir);

// Test route
app.get("/", (req, res) => {
  const serverStatus = {
    message: "Server is running smoothly",
    timestamp: new Date(),
  };
  res.json(serverStatus);
});
