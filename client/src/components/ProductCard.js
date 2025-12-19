import React from 'react';
import './ProductCard.css';

function ProductCard({ product, addToCart }) {
  const numericPrice = parseFloat(product.price);
  
  return (
    <div className="product-card">
      <img 
        src={require(`../assets/${product.imageurl}`)} 
        alt={product.name} 
        className="product-image"
      />
      <div className="product-details">
        <h3 className="product-name">{product.name}</h3>
        <p className="product-price">${numericPrice.toFixed(2)}</p>
        {/* Call the addToCart function when the button is clicked */}
        <button 
            className="add-to-cart"
            onClick={() => addToCart(product)} 
        >
            Add to Cart
        </button>
      </div>
    </div>
  );
}

export default ProductCard;