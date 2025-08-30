// server.js
const express = require('express');
const path = require('path');
const products = require('./products-data');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static frontend
app.use(express.static(path.join(__dirname, 'public')));

// API endpoint: list of products
app.get('/api/products', (req, res) => {
  // In a real app you might pull from database. Here we serve the static array.
  res.json(products);
});

// Fallback to index.html for other GET requests (useful if you add client routing)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
