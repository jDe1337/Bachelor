import React from 'react';
import { Link } from 'react-router-dom';
import CartItem from './CartItem'; 

function Cart({ cart, onUpdateQuantity, onRemove }) { // <-- Accept new props
    const total = cart.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
    
    // Render cart items and total
    return (
        <div className="cart-container">
            <h3>🛒 Shopping Cart ({cart.length} unique items)</h3>
            {cart.length === 0 ? (
                <p>Your cart is empty.</p>
            ) : (
                <>
                    <ul className="cart-list">
                        {cart.map(item => (
                            <CartItem 
                                key={item.id} 
                                item={item}
                                onUpdateQuantity={onUpdateQuantity} // Pass down
                                onRemove={onRemove} // Pass down
                            />
                        ))}
                    </ul>
                    <hr />
                    <h4>Total: ${total.toFixed(2)}</h4>
                    <Link to="/checkout">
                        <button className="checkout-button">Proceed to Checkout</button>
                    </Link>
                </>
            )}
        </div>
    );
}

export default Cart;