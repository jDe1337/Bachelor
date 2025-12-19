import React from 'react';
import './CartItem.css';

function CartItem({ item, onUpdateQuantity, onRemove }) {
  // Always parse the price before calculation for safety
  const numericPrice = parseFloat(item.price);
  const totalItemPrice = (numericPrice * item.quantity).toFixed(2);

  return (
    <li className="cart-item">
      <div className="item-details">
        {item.name}
      </div>
      
      {/* Controls for quantity adjustment and removal */}
      <div className="item-controls">
        <button 
          className="quantity-btn" 
          onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
          disabled={item.quantity === 1}
        >
          -
        </button>
        <span className="item-quantity">{item.quantity}</span>
        <button 
          className="quantity-btn" 
          onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
        >
          +
        </button>
        <button 
          className="remove-btn" 
          onClick={() => onRemove(item.id)}
        >
          Remove
        </button>
      </div>
      
      <div className="item-price">
        ${totalItemPrice}
      </div>
    </li>
  );
}

export default CartItem;