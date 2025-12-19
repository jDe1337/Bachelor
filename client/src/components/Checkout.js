import React from 'react';
import { Link } from 'react-router-dom';
import './Checkout.css'; 

function Checkout({ cart, onEmptyCart }) {
    if (cart.length === 0) {
        return (
            <div className="checkout-container">
                <h2>Your Cart is Empty!</h2>
                <p>Add some items to your cart to proceed to checkout.</p>

                <Link to="/"> 
                    <button className="purchase-button" style={{ backgroundColor: '#6c757d' }}>
                        Return to Store
                    </button>
                </Link>
            </div>
        );
    }

    // Calculate totals
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const taxRate = 0.08; // 8% tax 
    const tax = subtotal * taxRate;
    const total = subtotal + tax;

    // Handler for a dummy purchase action
    const handlePurchase = () => {
        alert(`Order placed successfully! Total charged: $${total.toFixed(2)}`);
        onEmptyCart(); // Clear the cart after purchase
        // TODO: maybe this will send data to the backend?
    };

    // Main render
    return (
        <div className="checkout-container">
            <h2>📦 Order Summary</h2>
            
            <div className="summary-details">
                <ul className="summary-list">
                    {cart.map(item => (
                        <li key={item.id} className="summary-item">
                            <span>{item.name} (x{item.quantity})</span>
                            <span className="item-price-total">${(item.price * item.quantity).toFixed(2)}</span>
                        </li>
                    ))}
                </ul>
            </div>

            <div className="summary-totals">
                <p>Subtotal: <span>${subtotal.toFixed(2)}</span></p>
                <p>Tax (8%): <span>${tax.toFixed(2)}</span></p>
                <hr/>
                <h3>Grand Total: <span>${total.toFixed(2)}</span></h3>
            </div>

            <button onClick={handlePurchase} className="purchase-button">
                Complete Purchase
            </button>
            <Link to="/" className="continue-shopping-link">
                <p>← Continue Shopping</p>
            </Link>
        </div>
    );
}

export default Checkout;