/*
COMBINED JAVASCRIPT SOURCE: EXPERIMENTS 8–12
Each section preserves the original program, folder, and filename.
Split each section back into its original file before running projects.
*/

// ==============================================================================
// Program 8 | Folder: Lab ABA Projects Files/Program 8 FSD | File: app.js
// Original path: Lab ABA Projects Files/Program 8 FSD/app.js
// ==============================================================================

const express = require("express");
const mongoose = require("mongoose");
const app = express();

app.use(express.json());

mongoose
  .connect("mongodb://127.0.0.1:27017/Program8")
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log(err));

app.use("/auth", require("./routes/auth"));

app.listen(3000, () => console.log("Server running on port 3000"));


// ==============================================================================
// Program 8 | Folder: Lab ABA Projects Files/Program 8 FSD/models | File: User.js
// Original path: Lab ABA Projects Files/Program 8 FSD/models/User.js
// ==============================================================================

const mongoose = require("mongoose");

const User = mongoose.model("User", {
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});

module.exports = User;


// ==============================================================================
// Program 8 | Folder: Lab ABA Projects Files/Program 8 FSD/routes | File: auth.js
// Original path: Lab ABA Projects Files/Program 8 FSD/routes/auth.js
// ==============================================================================

const express = require("express");
const bcrypt = require("bcrypt");
const User = require("../models/User");
const router = express.Router();

// Register
router.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (await User.findOne({ username }))
      return res.status(400).json({ message: "Username already exists" });

    const user = new User({
      username,
      password: await bcrypt.hash(password, 10),
    });

    await user.save();
    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    res.status(500).json({ message: "Registration failed" });
  }
});

// Login
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });

    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: "Invalid username or password" });

    res.status(200).json({ message: "Login successful" });
  } catch (err) {
    res.status(500).json({ message: "Login failed" });
  }
});

module.exports = router;


// ==============================================================================
// Program 9 | Folder: Lab ABA Projects Files/Program 9 FSD | File: app.js
// Original path: Lab ABA Projects Files/Program 9 FSD/app.js
// ==============================================================================

const express = require("express");
const mongoose = require("mongoose");
const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const session = require("express-session");
const bcrypt = require("bcrypt");
const User = require("./models/User");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

mongoose
  .connect("mongodb://127.0.0.1:27017/PassportDB")
  .then(() => console.log("MongoDB Connected"));

app.use(
  session({
    secret: "secret",
    resave: false,
    saveUninitialized: false,
  }),
);

app.use(passport.initialize());
app.use(passport.session());

// Local Strategy
passport.use(
  new LocalStrategy(async (username, password, done) => {
    const user = await User.findOne({ username });

    if (!user || !(await bcrypt.compare(password, user.password)))
      return done(null, false);

    done(null, user);
  }),
);

// Session
passport.serializeUser((user, done) => done(null, user.id));

passport.deserializeUser(async (id, done) => {
  done(null, await User.findById(id));
});

// Register
app.post("/register", async (req, res) => {
  const { username, password } = req.body;

  if (await User.findOne({ username }))
    return res.status(409).json({ message: "Username already exists" });

  await new User({
    username,
    password: await bcrypt.hash(password, 10),
  }).save();

  res.status(201).json({ message: "User registered successfully" });
});

// Login
app.post("/login", (req, res, next) => {
  passport.authenticate("local", (err, user) => {
    if (err) return next(err);
    if (!user) return res.status(401).json({ status: "Unauthorized" });

    req.logIn(user, (err) => {
      if (err) return next(err);
      res.json({
        message: "Login successful",
        username: user.username,
      });
    });
  })(req, res, next);
});

// Protected Home
app.get("/home", (req, res) => {
  if (!req.isAuthenticated())
    return res.status(401).json({
      message: "Unauthorized. Please login first.",
    });

  res.json({
    message: "Welcome to Home Page",
    username: req.user.username,
  });
});

// Logout
app.post("/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.json({ message: "Logout successful" });
  });
});

app.listen(3001, () => console.log("Server running on port 3001"));


// ==============================================================================
// Program 9 | Folder: Lab ABA Projects Files/Program 9 FSD/models | File: User.js
// Original path: Lab ABA Projects Files/Program 9 FSD/models/User.js
// ==============================================================================

const mongoose = require("mongoose");

module.exports = mongoose.model("User", {
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});


// ==============================================================================
// Program 10 | Folder: Lab ABA Projects Files/Program 10 FSD | File: app.js
// Original path: Lab ABA Projects Files/Program 10 FSD/app.js
// ==============================================================================

const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const passport = require("passport");
const bcrypt = require("bcrypt");

const User = require("./models/User");
const Student = require("./models/Student");
const authorize = require("./middleware/authorize");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// MongoDB
mongoose
  .connect("mongodb://127.0.0.1:27017/Program10")
  .then(() => console.log("MongoDB Connected"));

// Session
app.use(
  session({
    secret: "collegeSecret123",
    resave: false,
    saveUninitialized: false,
  }),
);

// Passport
require("./config/passport")(passport);
app.use(passport.initialize());
app.use(passport.session());

// Register
app.post("/register", async (req, res) => {
  try {
    const user = new User({
      username: req.body.username,
      password: await bcrypt.hash(req.body.password, 10),
      role: "user",
    });

    await user.save();
    res.json({ message: "User registered successfully" });
  } catch (err) {
    res.status(400).json({ message: "Registration failed" });
  }
});

// Login
app.post("/login", passport.authenticate("local"), (req, res) => {
  res.json({
    message: "Login successful",
    username: req.user.username,
    role: req.user.role,
  });
});

// Public route
app.get("/", (req, res) => {
  res.send("Welcome to College Management System");
});

// Admin only
app.get("/admin", authorize("admin"), (req, res) => {
  res.json({ message: "Welcome Admin. You can manage student records." });
});

// Add student - Admin only
app.post("/students", authorize("admin"), async (req, res) => {
  try {
    const student = await Student.create(req.body);

    res.json({
      message: "Student added successfully",
      student,
    });
  } catch (err) {
    res.status(400).json({ message: "Student insertion failed" });
  }
});

// View students - Admin and User
app.get("/students", authorize("admin", "user"), async (req, res) => {
  try {
    res.json({
      message: "Student records retrieved successfully",
      students: await Student.find(),
    });
  } catch (err) {
    res.status(500).json({ message: "Error retrieving student records" });
  }
});

// Delete student - Admin only
app.delete("/students/:id", authorize("admin"), async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);

    if (!student) return res.status(404).json({ message: "Student not found" });

    res.json({
      message: "Student record deleted successfully",
      deletedStudent: student,
    });
  } catch (err) {
    res.status(500).json({ message: "Error deleting student record" });
  }
});

// Logout
app.post("/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);

    req.session.destroy(() => {
      res.json({ message: "Logged out successfully" });
    });
  });
});

// Start server
app.listen(3000, () => console.log("Server running at http://localhost:3000"));


// ==============================================================================
// Program 10 | Folder: Lab ABA Projects Files/Program 10 FSD/config | File: passport.js
// Original path: Lab ABA Projects Files/Program 10 FSD/config/passport.js
// ==============================================================================

const LocalStrategy = require("passport-local").Strategy;
const bcrypt = require("bcrypt");
const User = require("../models/User");

module.exports = (passport) => {
  passport.use(
    new LocalStrategy(async (username, password, done) => {
      const user = await User.findOne({ username });

      if (!user || !(await bcrypt.compare(password, user.password)))
        return done(null, false);

      done(null, user);
    }),
  );

  passport.serializeUser((user, done) => done(null, user.id));

  passport.deserializeUser(async (id, done) => {
    done(null, await User.findById(id));
  });
};


// ==============================================================================
// Program 10 | Folder: Lab ABA Projects Files/Program 10 FSD/middleware | File: authorize.js
// Original path: Lab ABA Projects Files/Program 10 FSD/middleware/authorize.js
// ==============================================================================

module.exports =
  (...roles) =>
  (req, res, next) => {
    if (!req.isAuthenticated())
      return res.status(401).json({ message: "Please login first" });

    if (!roles.includes(req.user.role))
      return res
        .status(403)
        .json({ message: "Access denied. Insufficient permissions" });

    next();
  };


// ==============================================================================
// Program 10 | Folder: Lab ABA Projects Files/Program 10 FSD/models | File: Student.js
// Original path: Lab ABA Projects Files/Program 10 FSD/models/Student.js
// ==============================================================================

const mongoose = require("mongoose");

module.exports = mongoose.model("Student", {
  usn: { type: String, required: true, unique: true },
  name: String,
  branch: String,
  semester: Number,
});


// ==============================================================================
// Program 10 | Folder: Lab ABA Projects Files/Program 10 FSD/models | File: User.js
// Original path: Lab ABA Projects Files/Program 10 FSD/models/User.js
// ==============================================================================

const mongoose = require("mongoose");

module.exports = mongoose.model("User", {
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["admin", "user"], default: "user" },
});


// ==============================================================================
// Program 11 | Folder: Lab ABA Projects Files/Program 11 FSD | File: app.js
// Original path: Lab ABA Projects Files/Program 11 FSD/app.js
// ==============================================================================

const express = require("express");
const session = require("express-session");

const app = express();

app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(
  session({
    secret: "mySecretKey",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 60000, httpOnly: true },
  }),
);

// Login page
app.get("/", (req, res) => {
  res.send(`
        <h2>Login</h2>
        <form method="POST" action="/login">
            <input name="username" placeholder="Username" required>
            <input name="password" type="password" placeholder="Password" required>
            <button>Login</button>
        </form>
    `);
});

// Login
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (username === "admin" && password === "1234") {
    req.session.regenerate((err) => {
      if (err) return res.send("Session error");

      req.session.username = username;
      req.session.visits = 0;
      res.redirect("/dashboard");
    });
  } else {
    res.send("Invalid username or password");
  }
});

// Dashboard
app.get("/dashboard", (req, res) => {
  if (!req.session.username)
    return res.send('Please login first. <a href="/">Login</a>');

  req.session.visits++;

  res.send(`
        <h2>Welcome ${req.session.username}</h2>
        <p>Visits: ${req.session.visits}</p>
        <a href="/dashboard">Refresh</a>
        <a href="/logout">Logout</a>
    `);
});

// Logout
app.get("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) return res.send("Unable to logout");

    res.clearCookie("connect.sid");
    res.send("Logged out successfully");
  });
});

app.listen(3000, () => console.log("Server running on port 3000"));


// ==============================================================================
// Program 12 | Folder: Lab ABA Projects Files/Program 12 FSD | File: app.js
// Original path: Lab ABA Projects Files/Program 12 FSD/app.js
// ==============================================================================

const express = require("express");
const authRoutes = require("./routes/authRoutes");

const app = express();

app.use(express.json());
app.use("/", authRoutes);

app.listen(3000, () => console.log("Server running on port 3000"));


// ==============================================================================
// Program 12 | Folder: Lab ABA Projects Files/Program 12 FSD/middleware | File: authMiddleware.js
// Original path: Lab ABA Projects Files/Program 12 FSD/middleware/authMiddleware.js
// ==============================================================================

const jwt = require("jsonwebtoken");
const SECRET_KEY = "mySecretKeyVVCE";

module.exports = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token)
    return res.status(401).json({
      message: "Access denied. Token missing.",
    });

  try {
    req.user = jwt.verify(token, SECRET_KEY);
    next();
  } catch (err) {
    res.status(403).json({
      message: "Invalid or expired token",
    });
  }
};


// ==============================================================================
// Program 12 | Folder: Lab ABA Projects Files/Program 12 FSD/routes | File: authRoutes.js
// Original path: Lab ABA Projects Files/Program 12 FSD/routes/authRoutes.js
// ==============================================================================

const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
const SECRET_KEY = "mySecretKeyVVCE";

let users = [];

// Register
router.post("/register", async (req, res) => {
  const { username, password } = req.body;

  users.push({
    username,
    password: await bcrypt.hash(password, 10),
  });

  res.json({ message: "User registered successfully" });
});

// Login
router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = users.find((u) => u.username === username);

  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({
      message: "Invalid username or password",
    });

  const token = jwt.sign({ username }, SECRET_KEY, { expiresIn: "1h" });

  res.json({ message: "Login successful", token });
});

// Protected route
router.get("/profile", authMiddleware, (req, res) => {
  res.json({ message: "Access granted", user: req.user });
});

module.exports = router;


