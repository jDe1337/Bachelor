import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import './Login.css'; 

function Login({ onLogin }) {
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [error, setError] = useState(null);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Login failed');
            }

            // Store token and redirect
            localStorage.setItem('token', data.token);
            if (onLogin) {
                onLogin(data.user.firstName);
            }
            
            navigate('/'); 

        } catch (err) {
            setError(err.message);
        }
    };

    // Handler for Enterprise Login
    const handleLDAPLogin = async () => {
        const dn = prompt("Enter your Enterprise DN:", "cn=admin,dc=retrostore,dc=com");
        const password = prompt("Enter your Enterprise Password:", "password123");

        if (!dn || !password) return;

        try {
            const response = await fetch('/api/login/ldap', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ dn, password })
            });

            const data = await response.json();

            if (!response.ok) throw new Error(data.error);

            localStorage.setItem('token', data.token);
            localStorage.setItem('firstName', data.user.firstName);
            if (onLogin) onLogin(data.user.firstName);
            navigate('/');

        } catch (err) {
            alert("LDAP Login Failed: " + err.message);
        }
    };

    return (
        <div className="auth-container">
            <h2>Login</h2>
            {error && <p className="error-message">{error}</p>}
            
            <form onSubmit={handleSubmit} className="auth-form">
                <div className="form-group">
                    <label>Email</label>
                    <input 
                        type="email" 
                        name="email" 
                        value={formData.email} 
                        onChange={handleChange} 
                        required 
                    />
                </div>
                <div className="form-group">
                    <label>Password</label>
                    <input 
                        type="password" 
                        name="password" 
                        value={formData.password} 
                        onChange={handleChange} 
                        required 
                    />
                </div>
                <button type="submit" className="auth-button">Log In</button>
            </form>
            <div className="google-login" style={{textAlign: 'center', marginTop: '15px'}}>
                <a href="https://localhost:5000/auth/google" style={{textDecoration: 'none'}}>
                    <button 
                        type="button" 
                        className="auth-button" 
                        style={{backgroundColor: '#db4437', width: '100%'}}
                    >
                        Log in with Google
                    </button>
                </a>
            </div>
            <div className="cert-login" style={{textAlign: 'center', marginTop: '10px'}}>
                <a href="https://localhost:5000/api/login/cert" style={{textDecoration: 'none'}}>
                    <button 
                        type="button" 
                        className="auth-button" 
                        style={{backgroundColor: '#28a745', width: '100%'}} 
                    >
                        Log in with Certificate
                    </button>
                </a>
            </div>
            <div className="ldap-login" style={{textAlign: 'center', marginTop: '10px'}}>
                <button 
                    type="button" 
                    className="auth-button" 
                    style={{backgroundColor: '#0056b3', width: '100%'}} 
                    onClick={handleLDAPLogin}
                >
                    Enterprise Login (AD/LDAP)
                </button>
            </div>
            <p style={{marginTop: '15px', textAlign: 'center'}}>
                Don't have an account? <Link to="/register">Register here</Link>
            </p>
        </div>
    );
}

export default Login;