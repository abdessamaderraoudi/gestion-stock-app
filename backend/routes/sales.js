const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Get all sales
router.get('/', authMiddleware, async (req, res) => {
  try {
    const [sales] = await pool.query(
      `SELECT s.*, p.name as product_name 
      FROM sales s
      JOIN products p ON s.product_id = p.id
      WHERE s.merchant_id = ?
      ORDER BY s.sale_date DESC
      LIMIT 100`,
      [req.user.id]
    );
    res.json(sales);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la récupération des ventes' });
  }
});

// Create sale
router.post('/',
  authMiddleware,
  [
    body('product_id').isInt(),
    body('quantity').isInt({ min: 1 })
  ],
  async (req, res) => {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        await connection.rollback();
        return res.status(400).json({ errors: errors.array() });
      }

      const { product_id, quantity } = req.body;

      // Get product
      const [products] = await connection.query(
        'SELECT * FROM products WHERE id = ? AND merchant_id = ?',
        [product_id, req.user.id]
      );

      if (products.length === 0) {
        await connection.rollback();
        return res.status(404).json({ error: 'Produit non trouvé' });
      }

      const product = products[0];

      if (product.stock_quantity < quantity) {
        await connection.rollback();
        return res.status(400).json({ error: 'Stock insuffisant' });
      }

      const total_price = product.price * quantity;

      // Create sale
      const [saleResult] = await connection.query(
        `INSERT INTO sales (merchant_id, product_id, quantity, unit_price, total_price) 
        VALUES (?, ?, ?, ?, ?)`,
        [req.user.id, product_id, quantity, product.price, total_price]
      );

      // Update stock
      const new_stock = product.stock_quantity - quantity;
      await connection.query(
        'UPDATE products SET stock_quantity = ? WHERE id = ?',
        [new_stock, product_id]
      );

      // Add stock movement
      await connection.query(
        `INSERT INTO stock_movements (product_id, movement_type, quantity, reason) 
        VALUES (?, 'OUT', ?, 'Vente')`,
        [product_id, quantity]
      );

      // Check for alerts
      if (new_stock <= product.min_stock_alert) {
        const alertType = new_stock === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK';
        const message = new_stock === 0 
          ? `Rupture de stock pour ${product.name}`
          : `Stock faible pour ${product.name}`;

        await connection.query(
          `INSERT INTO alerts (merchant_id, product_id, alert_type, message) 
          VALUES (?, ?, ?, ?)`,
          [req.user.id, product_id, alertType, message]
        );
      }

      await connection.commit();
      res.status(201).json({ 
        id: saleResult.insertId,
        message: 'Vente enregistrée avec succès',
        new_stock
      });
    } catch (error) {
      await connection.rollback();
      console.error(error);
      res.status(500).json({ error: 'Erreur lors de l\'enregistrement de la vente' });
    } finally {
      connection.release();
    }
  }
);

// Get sales by date range
router.get('/range', authMiddleware, async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    
    const [sales] = await pool.query(
      `SELECT s.*, p.name as product_name 
      FROM sales s
      JOIN products p ON s.product_id = p.id
      WHERE s.merchant_id = ? 
      AND s.sale_date BETWEEN ? AND ?
      ORDER BY s.sale_date DESC`,
      [req.user.id, start_date, end_date]
    );
    
    res.json(sales);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la récupération des ventes' });
  }
});

module.exports = router;