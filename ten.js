Experiment 10
Design and implement role-based routing access in an Express.js application using middleware, enabling authorization of users based on their roles (such as admin and user) to control access to specific routes and ensure secure resource handling.
Step 1: Create new project
Step 2: Install
npm install express mongoose passport passport-local express-session bcrypt
Step 3: 	
NewProject/
├── models/
               └── User.js
               └── Student.js
├── middleware/
               └── authorize.js
├── config/
               └── passport.js
├── app.js
 └── package.json
Step 4: Create User Model
Create models/User.js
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
    },
    role: {
        type: String,
        enum: ['admin', 'user'],    
        default: 'user'
    }
});

module.exports = mongoose.model('User', userSchema);

// In Mongoose, enum (Enumeration) is a validation property used to restrict a field to a predefined set of allowed values.

Student.js
Create models/Student.js

const mongoose = require('mongoose');
const studentSchema = new mongoose.Schema({
    usn: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true
    },
    branch: {
        type: String,
        required: true
    },
    semester: {
        type: Number,
        required: true
    }
});
module.exports = mongoose.model('Student', studentSchema);


Step 5: Configure Passport Authentication
Create config/passport.js.
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcrypt');
const User = require('../models/User');

module.exports = function(passport) { passport.use(new LocalStrategy(
        async (username, password, done) => {
            try {
                const user = await User.findOne({ username });
                if (!user) {
                    return done(null, false);
                }
                const match = await bcrypt.compare(password, user.password );
                if (!match) {
                    return done(null, false);
                }
                return done(null, user);
            } catch (err) {
                return done(err);
            }
        }
    ));
    passport.serializeUser((user, done) => {
        done(null, user.id);
    });
    passport.deserializeUser(async (id, done) => {
        try {
            const user = await User.findById(id);
            done(null, user);
        } catch (err) {
            done(err);
        }
    });
};

Step 6: Create Authorization Middleware
Create middleware/authorize.js.
// The rest parameter (…) collects multiple arguments into a single array.
function authorize(...allowedRoles) 
{
    return function(req, res, next) 
     {
        if (!req.isAuthenticated()) 
        {
            return res.status(401).json({ message: "Please login first" });
        }
        if (!allowedRoles.includes(req.user.role)) {
           return res.status(403).json({ message: "Access denied. Insufficient permissions"});
        }
        next();
    };
}
module.exports = authorize;

Step 7: in app.js implement express routes

const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const passport = require('passport');
const bcrypt = require('bcrypt');

const User = require('./models/User');
const Student = require('./models/Student');
const authorize = require('./middleware/authorize');
const app = express();
// MongoDB connection
mongoose.connect('mongodb://127.0.0.1:27017/CollegeDB')
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log(err));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'collegeSecret123',
    resave: false,
    saveUninitialized: false
}));

// Passport configuration

require('./config/passport')(passport); 

// Go to the passport.js configuration file, take the exported function, and execute it by //passing the Passport object so that authentication strategies can be configured.

app.use(passport.initialize());
app.use(passport.session());

// User registration
app.post('/register', async (req, res) => {
    try {
        const hashedPassword = await bcrypt.hash( req.body.password, 10 );
        const user = new User({
            username: req.body.username,
            password: hashedPassword,
            role: 'user'   
         //role: req.body.role
        });
        await user.save();
        res.json({
            message: "User registered successfully"
        });
    } catch (err) {
        res.status(400).json({ message: "Registration failed" });
    }
});

// Login
app.post('/login', passport.authenticate('local'), (req, res) => {
        res.json({
            message: "Login successful",
            username: req.user.username,
            role: req.user.role
        });
    }
);


// Public route
app.get('/', (req, res) => { res.send("Welcome to College Management System");});

// Admin-only route
app.get('/admin', authorize('admin'), (req, res) => {
    res.json({message: "Welcome Admin. You can manage student records." });

});

// Add Student admin only
app.post('/students', authorize('admin'), async (req, res) => {
    try {
        const student = new Student({
            usn: req.body.usn,
            name: req.body.name,
            branch: req.body.branch,
            semester: req.body.semester
        });
        await student.save();
        res.json({
            message: "Student added successfully",
            student: student
        });
    } catch (err) {
        res.status(400).json({
            message: "Student insertion failed"
        });
    }
});

// View all students - Admin and User
app.get('/students', authorize('admin', 'user'), async (req, res) => {
    try {
        const students = await Student.find();
        res.json({
            message: "Student records retrieved successfully",
            students: students
        });
    } catch (err) {
        res.status(500).json({
            message: "Error retrieving student records"
        });

    }
});





// Delete Student - Admin only
app.delete('/students/:id', authorize('admin'), async (req, res) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);
        if (!student) {
            return res.status(404).json({
                message: "Student not found"
            });
        }
        res.json({
            message: "Student record deleted successfully",
            deletedStudent: student
        });
    } catch (err) {
        res.status(500).json({
            message: "Error deleting student record"
        });
    }
});

// Logout
app.post('/logout', (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }
        req.session.destroy(() => {
            res.json({
                message: "Logged out successfully" });
        });
    });
});
// Start server
app.listen(3000, () => {
    console.log("Server running at http://localhost:3000");
});
module.exports = app;



Output:
Testing Using Postman
Register a normal user:
POST : http://localhost:3000/register
Body → raw → JSON:
{
    "username": "rkr",
    "password": "student123"
}
Login:
POST: http://localhost:3000/login
{
    "username": "rkr",
    "password": "student123"
}
Postman should retain the session cookie after successful login.

Test : Add a student
POST
http://localhost:3000/students
Body → raw → JSON:
{
    "usn": "4VV23IS001",
    "name": "Ravi",
    "branch": "ISE",
    "semester": 6
}
Expected response:
{
    "message": "Student added successfully"
}

Test View students
GET
http://localhost:3000/students
Expected response:
{
    "message": "Student records retrieved successfully",
    "students": [
        {
            "_id": "674abc123456789012345678",
            "usn": "4VV23IS001",
            "name": "Ravi",
            "branch": "ISE",
            "semester": 6
        }
    ]
}

Now test the following routes (After register, & login):
Test	HTTP method	URL	Expected result
1	GET	/	Welcome message
2	GET	/admin	403 for user
3	GET	/students	Access granted
4	DELETE	/students/101	403 for user
5	GET	/admin	Access granted for admin
6	DELETE	/students/101	Access granted for admin
7	GET	/admin	401 without login
Try for ADMIN related HTTP methods.
Delete the student records, upload the student records
