Experiment 9:
To design and implement user authentication in an Express.js application using the Local Strategy of Passport.js, enabling secure verification of user credentials (username and password) through middleware-based authentication.
Step 1:
Create Project
Step 2:
Install Passport and bcrypt
npm install express passport passport-local express-session bcrypt
Step 3: Create file……    /models/User.js
const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    }
});
module.exports = mongoose.model('User', userSchema);

Step 4: 
Import required modules
Create app.js and include:
const express = require('express');
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const session = require('express-session');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const app = express();

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Connect MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/PassportDB')
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.log(err));

//A session maintains the login status of a user across multiple HTTP requests.
app.use(session({
    secret: 'collegeSecret123',
    resave: false,
    saveUninitialized: false
}));

app.use(passport.initialize());
app.use(passport.session());

//Understanding:
//express-session: Creates and manages user sessions.
//passport.initialize(): Initializes Passport middleware.
//passport.session(): Restores authenticated user information from the session.
//Configure Passport Local Strategy
passport.use(new LocalStrategy(
    async (username, password, done) => {
        try {
            const user = await User.findOne({ username });

            if (!user) {
                return done(null, false);
            }
            const valid = await bcrypt.compare(password, user.password);
            if (!valid) {
                return done(null, false);
            }
            return done(null, user);
        } catch (err) {
            return done(err);
        }
    }
));

//In Passport.js, done() is a callback function used to communicate the result of //authentication from a Passport Strategy (such as Local Strategy) back to Passport.

//Configure serialization and deserialization
// serializeUser() → Stores user identification in the session.
// deserializeUser() → Retrieves user details from the stored identification

passport.serializeUser((user, done) => {
    done(null, user.id);
});
passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user || false);
    } catch (err) {
        done(err);
    }
});

//Create User Registration API
app.post('/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.status(409).json({
                message: 'Username already exists'
            });
        }
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            username,
            password: hashedPassword
        });

        await newUser.save();

        res.status(201).json({
            message: 'User registered successfully'
        });
    } catch (err) {
        res.status(500).json({
            message: 'Registration failed'
        });
    }
});
//Create Login API
app.post('/login', passport.authenticate('local'), (req, res) => {
        res.json({
            message: 'Login successful',
            username: req.user.username
        });
    }
);





//Create Protected Route
// req.isAuthenticated() is a method provided by Passport.js to check whether the //current user is authenticated (logged in) or not.
app.get('/home', (req, res) => {
    if (req.isAuthenticated()) {
        return res.json({
            message: 'Welcome to Home Page',
            username: req.user.username
        });
    }
    res.status(401).json({
        message: 'Unauthorized. Please login first.'
    });
});

//Create Logout API
app.post('/logout', (req, res, next) => {
    req.logout(err => {
        if (err) {
            return next(err);
        }
        res.json({
            message: 'Logout successful'
        });
    });
});
app.listen(3001, () => {
    console.log('Server running on port 3001');
});

module.exports = app;


O/P:
Test Case 1: Register a new user
POST
 http://localhost:3000/register

In Postman, select Body → raw → JSON.

Request:
{
    "username": "student1",
    "password": "123456"
}

Expected response:
{
    "message": "User registered successfully"
}

201 Created
Test Case 2: Verify MongoDB
Open MongoDB Compass and connect to:

mongodb://127.0.0.1:27017

Navigate to:
PassportDB
users

Stored document
{
  "_id": "MongoDB generated ID",
  "username": "student1",
  "password": "$2b$10$..."
}

Password is stored as a hash, not plain text.

Test Case 3: Login with correct credentials
POST
 http://localhost:3000/login

Request:
{
    "username": "student1",
    "password": "123456"
}

Expected response:
{
    "message": "Login successful",
    "username": "student1"
}
200 OK
Postman automatically stores the session cookie. Use the same Postman cookie jar for subsequent requests.

Test Case 4: Login with incorrect password
POST
 http://localhost:3000/login
Request:
{
    "username": "student1",
    "password": "wrong123"
}
Expected response:
{
    "status": "Unauthorized"
}

401 Unauthorized
Note: Passport's default failure response is a 401 status with an empty response body. To obtain the JSON shown above, configure a custom authentication callback or failure handler. The status code is the important expected result.
Test Case 5: Access protected route
GET
 http://localhost:3000/home
Use the same Postman session after successful login.

Expected response:
{
    "message": "Welcome to Home Page",
    "username": "student1"
}

Test Case 6: Logout
POST
 http://localhost:3000/logout

Expected response:
{
    "message": "Logout successful"
}

Test Case 7: Access home after logout
GET
 http://localhost:3000/home

Expected response:
{
    "message": "Unauthorized. Please login first."
}
