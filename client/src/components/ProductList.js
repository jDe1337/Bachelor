import React from 'react';
import ProductCard from './ProductCard';
import './ProductList.css';

function ProductList({ products, addToCart }) {
  return (
    <div className="product-list">
      {products.map(product => (
        // Pass addToCart to the individual ProductCard
        <ProductCard 
            key={product.id} 
            product={product} 
            addToCart={addToCart} 
        />
      ))}
    </div>
  );
}

export default ProductList;