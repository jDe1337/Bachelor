const express = require('express');
const path = require('path');
const dotenv = require('dotenv');
const https = require('https');
const fs = require('fs');
const { Client } = require('pg'); 
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const ldap = require('ldapjs');

dotenv.config();

const app = express(); // Initialize Express App
const PORT = process.env.PORT || 5000; 

// Initialize the PostgreSQL Client
const dbClient = new Client(); 

// Connect to the database
dbClient.connect()
    .then(() => console.log('Successfully connected to PostgreSQL database'))
    .catch(err => console.error('Connection error to PostgreSQL:', err.stack));

// Set EJS as the view engine and views directory
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views')); 

// Middleware
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Passport Strategy for Google OAuth
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "/auth/google/callback"
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
        const email = profile.emails[0].value;
        const googleId = profile.id;
        const firstName = profile.name.givenName;
        const lastName = profile.name.familyName;

        // 1. Check if user exists
        const result = await dbClient.query('SELECT * FROM users WHERE email = $1', [email]);

        let user;
        if (result.rows.length > 0) {
            // User exists - update their google_id if it's missing
            user = result.rows[0];
            if (!user.google_id) {
                await dbClient.query('UPDATE users SET google_id = $1 WHERE email = $2', [googleId, email]);
            }
        } else {
            // User doesn't exist - create them (password is null)
            const newUser = await dbClient.query(
                'INSERT INTO users (email, google_id, first_name, last_name) VALUES ($1, $2, $3, $4) RETURNING *',
                [email, googleId, firstName, lastName]
            );
            user = newUser.rows[0];
        }
        return done(null, user);
    } catch (err) {
        return done(err, null);
    }
  }
));

app.get('/api/products', async (req, res) => {
    try {
        // SQL query to select all products
        const result = await dbClient.query('SELECT id, name, price, imageurl FROM products');
        
        // Send the rows of products back to the frontend
        res.json(result.rows);
    } catch (err) {
        console.error('Error executing query for products:', err.stack);
        // Respond with a 500 error if the query fails
        res.status(500).json({ error: 'Failed to retrieve products from database.' });
    }
});

app.post('/api/register', async (req, res) => {
    // 1. Get data from the frontend
    const { email, password, firstName, lastName } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
    }

    try {
        // 2. Check if user already exists
        const userCheck = await dbClient.query('SELECT * FROM users WHERE email = $1', [email]);
        if (userCheck.rows.length > 0) {
            return res.status(400).json({ error: 'User already exists.' });
        }

        // 3. Hash the password 
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // 4. Insert into Database
        const newUser = await dbClient.query(
            'INSERT INTO users (email, password_hash, first_name, last_name) VALUES ($1, $2, $3, $4) RETURNING id, email, first_name',
            [email, hashedPassword, firstName, lastName]
        );

        // 5. Create a Session Token (JWT)
        const token = jwt.sign(
            { userId: newUser.rows[0].id, email: newUser.rows[0].email },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        // 6. Send back the user info and the token
        res.status(201).json({
            message: 'User registered successfully',
            user: newUser.rows[0],
            token: token
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error during registration' });
    }
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
    }

    try {
        // 1. Find user by email
        const result = await dbClient.query('SELECT * FROM users WHERE email = $1', [email]);
        
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = result.rows[0];

        // 2. Compare provided password with stored hash
        const isMatch = await bcrypt.compare(password, user.password_hash);

        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // 3. Generate Session Token (JWT)
        const token = jwt.sign(
            { userId: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        // 4. Send success response
        res.json({
            message: 'Login successful',
            token: token,
            user: { id: user.id, email: user.email, firstName: user.first_name }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error during login' });
    }
});

// 1. Trigger Google Login
app.get('/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

// 2. Handle the Callback from Google
app.get('/auth/google/callback', 
  passport.authenticate('google', { session: false, failureRedirect: '/login' }),
  (req, res) => {
    // Successful authentication
    const user = req.user;
    
    // Generate our standard JWT
    const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
    );

    // Redirect back to Frontend with the token in the URL
    res.redirect(`https://localhost:3000?token=${token}&name=${user.first_name}`);
  }
);

// Root Route
app.get('/', (req, res) => {
    res.render('index', { title: 'Online Store' });
});

// Client Certificate Login Route
app.get('/api/login/cert', (req, res) => {
    // 1. Pass 'true' to get the full certificate details 
    const cert = req.socket.getPeerCertificate(true);

    // 2. Check if the client is authorized (Cert signed by our CA)
    if (req.socket.authorized) { 
        
        // 3. Safety Check: Ensure the cert has a Subject and CN
        if (!cert.subject || !cert.subject.CN) {
            return res.status(403).send('Certificate verified but missing Common Name (CN).');
        }

        const commonName = cert.subject.CN; 

        // Login Logic
        const token = jwt.sign(
            { userId: 'cert-user', email: commonName },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        return res.redirect(`https://localhost:3000?token=${token}&name=${commonName}`);
        
    } else if (cert && Object.keys(cert).length > 0) {
        // Cert presented but invalid 
        // Safely log the issuer if available
        const issuer = cert.issuer ? cert.issuer.CN : 'Unknown';
        return res.status(403).send(`Certificate rejected. Issuer: ${issuer}`);
    } else {
        // No cert presented 
        return res.status(401).send("No certificate provided. Please install your user certificate.");
    }
});

// LDAP Login Route
app.post('/api/login/ldap', (req, res) => {
    const { dn, password } = req.body; // LDAP uses "DN" (Distinguished Name) instead of Email

    if (!dn || !password) {
        return res.status(400).json({ error: 'DN and password are required.' });
    }

    // 1. Create a temporary client to talk to the LDAP server
    const client = ldap.createClient({
        url: 'ldap://localhost:1389'
    });

    // 2. Attempt to "Bind" (Log in)
    client.bind(dn, password, async (err) => {
        // Always unbind (disconnect) after the attempt
        client.unbind();

        if (err) {
            console.error('LDAP Error:', err.message);
            return res.status(401).json({ error: 'Invalid LDAP credentials' });
        }

        // 3. Login Success 
        try {
            // Check if user exists
            const result = await dbClient.query('SELECT * FROM users WHERE email = $1', [dn]);
            
            let user;
            if (result.rows.length > 0) {
                user = result.rows[0];
            } else {
                // Create new "Enterprise" user (no password stored locally)
                const newUser = await dbClient.query(
                    'INSERT INTO users (email, first_name, last_name) VALUES ($1, $2, $3) RETURNING *',
                    [dn, 'Enterprise', 'Admin']
                );
                user = newUser.rows[0];
            }

            // 4. Issue Token
            const token = jwt.sign(
                { userId: user.id, email: user.email },
                process.env.JWT_SECRET,
                { expiresIn: '1h' }
            );

            res.json({
                message: 'LDAP Login successful',
                token: token,
                user: { id: user.id, email: user.email, firstName: user.first_name }
            });

        } catch (dbErr) {
            console.error(dbErr);
            res.status(500).json({ error: 'Database error after LDAP auth' });
        }
    });
});

// HTTPS Setup
const sslOptions = {
    key: fs.readFileSync(path.join(__dirname, 'cert', 'server.key')),
    cert: fs.readFileSync(path.join(__dirname, 'cert', 'server.cert')),
    requestCert: true,                  // Ask the browser for a certificate
    rejectUnauthorized: false,          // Don't crash if they don't have one 
    ca: fs.readFileSync(path.join(__dirname, 'cert', 'ca.crt')) // Trust only certs signed by OUR CA
};

// Create HTTPS Server
https.createServer(sslOptions, app).listen(PORT, () => {
    console.log(`Secure Server running on https://localhost:${PORT}`);
});