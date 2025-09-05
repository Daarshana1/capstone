const express = require("express");
const bodyParser = require("body-parser");
const bcrypt = require("bcrypt");
const admin = require("firebase-admin");
const path = require("path");

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));
app.set("view engine", "ejs");

// Firebase setup
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
const usersCollection = db.collection("users");

// 🔹 Test Firestore connection
db.collection("test").doc("hello").set({ msg: "ok" })
  .then(() => console.log("Firestore is ready!"))
  .catch(err => console.error("Firestore connection error:", err));

// Routes
app.get("/", (req, res) => res.redirect("/login"));
app.get("/signup", (req, res) => res.render("signup", { message: "" }));
app.get("/login", (req, res) => res.render("login", { message: "" }));

// Signup
app.post("/signup", async (req, res) => {
  const { email, password } = req.body;

  try {
    const userDoc = await usersCollection.doc(email).get();
    if (userDoc.exists) {
      return res.render("signup", { message: "Email already exists!" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await usersCollection.doc(email).set({ email, password: hashedPassword });
    res.render("login", { message: "Signup successful! Please login." });
  } catch (error) {
    console.error("Signup error:", error);
    res.send("Error creating account. Make sure Firestore API is enabled!");
  }
});

// Login
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const userDoc = await usersCollection.doc(email).get();
    if (!userDoc.exists) {
      return res.render("login", { message: "Invalid email or password!" });
    }

    const userData = userDoc.data();
    const match = await bcrypt.compare(password, userData.password);
    if (match) {
      res.render("dashboard", { email });
    } else {
      res.render("login", { message: "Invalid email or password!" });
    }
  } catch (error) {
    console.error("Login error:", error);
    res.send("Error logging in.");
  }
});

// Dashboard
app.get("/dashboard", (req, res) => {
  res.render("dashboard", { email: "User" });
});

// Start server
app.listen(3000, () => console.log("Server running on http://localhost:3000"));
