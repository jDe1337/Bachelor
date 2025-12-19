import React, { useState, useEffect, useCallback } from 'react'; 
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import ProductList from './components/ProductList'; 
import Cart from './components/Cart'; 
import Checkout from './components/Checkout';
import Register from './components/Register';
import './App.css';
import Login from './components/Login';

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]); // State to hold cart items
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null); // null means not logged in

  // 1. Check if user is already logged in on load
  useEffect(() => {
    // 1. Check URL for token (from Google Login redirect)
    const query = new URLSearchParams(window.location.search);
    const urlToken = query.get('token');
    const urlName = query.get('name');

    if (urlToken && urlName) {
      // Save to storage
      localStorage.setItem('token', urlToken);
      localStorage.setItem('firstName', urlName);
      
      // Clear URL 
      window.history.replaceState({}, document.title, "/");
      
      // Set state
      setUser({ firstName: urlName });
    } 
    
    else {
        const token = localStorage.getItem('token');
        const firstName = localStorage.getItem('firstName');
        if (token && firstName) {
          setUser({ firstName: firstName });
        }
    }
  }, []);

  // 2. Handler for when a user logs in (passed to Login/Register)
  const handleLogin = (firstName) => {
    setUser({ firstName: firstName });
  };

  // 3. Handler for Logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('firstName');
    setUser(null);
    // Clear cart on logout
    setCart([]); 
    window.location.href = '/'; // Force redirect to home
  };

  // Function to empty the cart after checkout
  const handleEmptyCart = useCallback(() => {
    setCart([]);
  }, []);

  // Function to handle updating an item's quantity (including removing if quantity is 0)
  const handleUpdateQuantity = useCallback((id, newQuantity) => {
    if (newQuantity < 1) {
      // Remove item if quantity is set to 0 or less
      setCart(cart.filter(item => item.id !== id));
    } else {
      // Update quantity
      setCart(cart.map(item =>
        item.id === id ? { ...item, quantity: newQuantity } : item
      ));
    }
  }, [cart]);

  // Function to remove an item entirely
  const handleRemoveItem = useCallback((id) => {
    setCart(cart.filter(item => item.id !== id));
  }, [cart]);

  // Function to handle adding items to the cart
  const addToCart = useCallback((product) => {
    // Ensure price is a number when entering the cart state
    const numericPrice = parseFloat(product.price); 
    
    const existingItem = cart.find(item => item.id === product.id);

    if (existingItem) {
      setCart(cart.map(item =>
        item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
      ));
    } else {
      setCart([...cart, { ...product, quantity: 1, price: numericPrice }]); 
    }
  }, [cart]); // Dependency array: Re-create function only if cart changes

  // Fetching logic with error handling
  useEffect(() => {
    fetch('/api/products')
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .then(data => {
        setProducts(data);
        setError(null);
      })
      .catch(err => {
        console.error("Fetch error: ", err);
        setError("Failed to fetch products. Is the backend server running?");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div className="App">Loading products...</div>;
  }

  if (error) {
    return <div className="App" style={{color: 'red'}}>Error: {error}</div>;
  }

  // Main App render
  return (
    <BrowserRouter>
      <div className="App">
        <header className="App-header">
          <h1>
            <Link to="/" style={{ color: 'white', textDecoration: 'none' }}>Online Store</Link>
          </h1>
            <nav>
              {/* CONDITIONAL RENDERING FOR AUTH */}
              {user ? (
                <>
                  <span style={{ marginRight: '15px' }}>Hello, {user.firstName}!</span>
                  <button 
                    onClick={handleLogout} 
                    style={{ background: 'transparent', border: '1px solid white', color: 'white', padding: '5px 10px', cursor: 'pointer', borderRadius: '4px' }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" style={{ color: 'white', margin: '0 15px' }}>Login</Link>
                  <Link to="/register" style={{ color: 'white' }}>Register</Link>
                </>
              )}
            </nav>
        </header>
        
        <main className="store-layout">
          
          <Routes>
            <Route path="/" element={
              <section className="product-section">
                <h2>Featured Products</h2>
                <ProductList products={products} addToCart={addToCart} />
              </section>
            }/>
            
            <Route path="/checkout" element={
              <Checkout cart={cart} onEmptyCart={handleEmptyCart} />
            }/>
            <Route path="/register" element={<Register onLogin={handleLogin} />} />
            <Route path="/login" element={<Login onLogin={handleLogin} />} />
          </Routes>

          {/* Renders the cart on all of the pages, including Checkout, as an aside */}
          <aside className="cart-aside">
            <Cart 
              cart={cart} 
              onUpdateQuantity={handleUpdateQuantity}
              onRemove={handleRemoveItem}
            /> 
          </aside>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;