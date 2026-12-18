Experiment 12
To design and develop a secure session management system using JSON Web Tokens (JWT) in Express.js, enabling user authentication, token generation, and validation for protected routes without maintaining server-side session data.
Solution
STEP 1: Create a New Express.js Project
STEP 2: Install Dependencies
npm install express jsonwebtoken bcrypt
STEP 3:
App.js
const express = require('express');
const authRoutes = require('./routes/authRoutes');

const app = express();

app.use(express.json());

app.use('/', authRoutes);

app.listen(3000, () => {
    console.log('Server running on port 3000');
});
module.exports = app;

Step 4: Create routes/authRoutes.js
This file handles user registration, login, JWT generation, and protected route access.

authRoutes.js
const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const router = express.Router();

const SECRET_KEY = 'mySecretKeyVVCE';

// Temporary user storage in array
let users = [];


// User Registration
router.post('/register', async (req, res) => {
    const { username, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    users.push({
        username,
        password: hashedPassword
    });
// stores the user details in the array
    res.json({ message: 'User registered successfully' });
});

// User Login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username);

// u.username represents the username stored in current user object (or) in users array
// u → Represents the current user object.
// u.username → Username stored in the array.
// username → Username entered during login.
// === → Compares two values.
// user → Stores the matching user object

    if (!user) {
        return res.status(401).json({
            message: 'Invalid username or password'
        });
    }
    const validPassword = await bcrypt.compare(
        password,
        user.password //matched user password encrypted
    );
    if (!validPassword) {
        return res.status(401).json({
            message: 'Invalid username or password'
        });
    }
    // Generate JWT
    const token = jwt.sign(
        { username: user.username },
        SECRET_KEY,
        { expiresIn: '1h' }
    );
    res.json({
        message: 'Login successful',
        token: token
    });
});

// Protected Route
const authMiddleware = require('../middleware/authMiddleware');
router.get('/profile', authMiddleware, (req, res) => {
    res.json({
        message: 'Access granted',
        user: req.user
    });
});
module.exports = router;

Step 5: Create middleware/authMiddleware.js
This middleware validates the JWT before allowing access to protected routes.

authMiddleware.js
const jwt = require('jsonwebtoken');
const SECRET_KEY = 'mySecretKeyVVCE';

function authMiddleware(req, res, next) {
    const authHeader = req.headers['authorization'];
//result is variable takes value..[Authorization: Bearer eyJhbGciOiJIUzI1Ni….
    const token = authHeader && authHeader.split(' ')[1];
//split(' ') separates the word Bearer and the token.
//[1] extracts the actual JWT.
//If the header is missing, the token becomes undefined.

    if (!token) {
        return res.status(401).json({
            message: 'Access denied. Token missing.'
        });
    }
    try {
        const decoded = jwt.verify(token, SECRET_KEY);
      //Verifies the token using the secret key.
     //Checks the token signature and expiration.
   //Returns decoded payload if verification succeeds.
        req.user = decoded;
//Stores the decoded user information in request object and can access it by req.user

        next();

    } catch (error) {
        res.status(403).json({
            message: 'Invalid or expired token'
        });
    }
}
module.exports = authMiddleware;



OUTPUT:
1. User Registration
POST
http://localhost:3000/register
Select Body → raw → JSON.
{
    "username": "admin",
    "password": "admin123"
}
Expected response:
{
    "message": "User registered successfully"
}
2. User Login
POST
http://localhost:3000/login
Body → raw → JSON.
{
    "username": "admin",
    "password": "admin123"
}
Expected response:
{
    "message": "Login successful",
    "token": "eyJhbGciOiJIUzI1NiIs..."
}
Copy the generated JWT token.
3. Access Protected Route
GET
http://localhost:3000/profile
•	Select Authorization.
•	Choose Bearer Token.
•	Paste the JWT token generated during login.
Expected response:
{
    "message": "Access granted",
    "user": {
        "username": "admin",
        "iat": 1796460000,
        "exp": 1796463600
    }
}
The iat and exp values represent token issue time and expiry time.
4. Access Without Token
GET
http://localhost:3000/profile
Do not provide any token.
Expected response:
{
    "message": "Access denied. Token missing."
}
5. Access With Invalid Token
Provide an incorrect token under Authorization → Bearer Token.
Expected response:
{
    "message": "Invalid or expired token"
}

