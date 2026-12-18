Experiment 8:
Implement an authentication API using Express.js, with passwords stored as one-way-encrypted hash values. Return an appropriate message as a response.
1. Install required packages
npm install express mongoose bcrypt
2. Create the project structure
├── app.js
├── models/
             └── User.js
 └── routes/
              └── auth.js
3. Create User Model (models/User.js)
Use Mongoose to define the user schema.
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

4. Create Authentication Routes (routes/auth.js)
Use bcrypt to hash passwords during registration and compare passwords during login.
const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const User = require('../models/User');

// User Registration
router.post('/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        const existingUser = await User.findOne({ username });
        if (existingUser)
        {
            return res.status(400).json({
                message: 'Username already exists'
            });
        }
   // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({
            username,
            password: hashedPassword
        });

        await newUser.save();

        res.status(201).json({
            message: 'User registered successfully'
        });
    } catch (error) {
        res.status(500).json({
            message: 'Registration failed'
        });
    }
});

// User Login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(401).json({
                message: 'Invalid username or password'
            });
        }

   // Compare entered password with stored hash
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch)
        {
            return res.status(401).json({
                message: 'Invalid username or password'
            });
        }
        res.status(200).json({
            message: 'Login successful'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Login failed'
        });
    }
});
module.exports = router;

5. Create the main application (app.js)
const express = require('express');
const mongoose = require('mongoose');
const app = express();

// Middleware to parse JSON data
app.use(express.json());

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/AuthDB')
    .then(() => console.log('MongoDB connected'))
    .catch(err => console.log(err));

// Authentication routes
const authRoutes = require('./routes/auth');
app.use('/auth', authRoutes);
// Start server
app.listen(3000, () => { console.log('Server running on port 3000'); });

6. Execute the application
node app.js
Expected output
MongoDB connected
Server running on port 3000

7. Test the API using Postman
API 1: User Registration
•	Method: POST
•	URL: http://localhost:3000/auth/register
•	Body → raw → JSON
{
    "username": "student1",
    "password": "12345"
}
Response:
{
    "message": "User registered successfully"
}

API 2: User Login
•	Method: POST
•	URL: http://localhost:3000/auth/login
•	Body → raw → JSON

{
    "username": "student1",
    "password": "12345"
}
Response:
{
    "message": "Login successful"
}
If an incorrect password is entered:
{
    "message": "Invalid username or password"
}

Note:
•	Verify password hashing in MongoDB
•	Mongoose automatically converts the model name User into the plural, lowercase collection name users.
Database name: AuthDB
Collection name: users


