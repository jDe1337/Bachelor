const ldap = require('ldapjs');

const server = ldap.createServer();

// 1. Define our "Corporate User"
// In a real AD, this would be a database entry.
const SYSTEM_USER = {
    dn: 'cn=admin,dc=retrostore,dc=com', // The "Distinguished Name" (User ID)
    password: 'password123'
};

// 2. Handle the "Bind" (Login) Request
server.bind('dc=retrostore,dc=com', (req, res, next) => {
    const username = req.dn.toString();
    const password = req.credentials;

    console.log(`[LDAP] Authentication attempt for: ${username}`);

    // Check credentials
    if (username === SYSTEM_USER.dn && password === SYSTEM_USER.password) {
        console.log('[LDAP] Success!');
        res.end(); 
    } else {
        console.log('[LDAP] Failed: Invalid credentials');
        return next(new ldap.InvalidCredentialsError());
    }
});

// 3. Start the Server
server.listen(1389, () => {
    console.log('LDAP Mock Server listening at ldap://localhost:1389');
    console.log('Valid User DN: cn=admin,dc=retrostore,dc=com');
    console.log('Valid Password: password123');
});