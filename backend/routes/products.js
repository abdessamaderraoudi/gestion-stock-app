const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Get all products
router.get('/', authMiddleware, async (req, res) => {
  try {
    const [products] = await pool.query(
      'SELECT * FROM products WHERE merchant_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la récupération des produits' });
  }
});

// Get single product
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [products] = await pool.query(
      'SELECT * FROM products WHERE id = ? AND merchant_id = ?',
      [req.params.id, req.user.id]
    );

    if (products.length === 0) {
      return res.status(404).json({ error: 'Produit non trouvé' });
    }

    res.json(products[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la récupération du produit' });
  }
});

// Create product
router.post('/',
  authMiddleware,
  [
    body('name').notEmpty().trim(),
    body('price').isFloat({ min: 0 }),
    body('stock_quantity').isInt({ min: 0 })
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, description, sku, category, price, stock_quantity, min_stock_alert } = req.body;

      const [result] = await pool.query(
        `INSERT INTO products 
        (merchant_id, name, description, sku, category, price, stock_quantity, min_stock_alert) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.user.id, name, description, sku, category, price, stock_quantity, min_stock_alert || 5]
      );

      // Check for low stock alert
      if (stock_quantity <= (min_stock_alert || 5)) {
        await pool.query(
          `INSERT INTO alerts (merchant_id, product_id, alert_type, message) 
          VALUES (?, ?, ?, ?)`,
          [req.user.id, result.insertId, 'LOW_STOCK', `Stock faible pour ${name}`]
        );
      }

      res.status(201).json({ id: result.insertId, ...req.body });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Erreur lors de la création du produit' });
    }
  }
);

// Update product
router.put('/:id',
  authMiddleware,
  [
    body('name').optional().notEmpty().trim(),
    body('price').optional().isFloat({ min: 0 }),
    body('stock_quantity').optional().isInt({ min: 0 })
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, description, sku, category, price, stock_quantity, min_stock_alert } = req.body;

      const [result] = await pool.query(
        `UPDATE products 
        SET name = COALESCE(?, name), 
            description = COALESCE(?, description),
            sku = COALESCE(?, sku),
            category = COALESCE(?, category),
            price = COALESCE(?, price),
            stock_quantity = COALESCE(?, stock_quantity),
            min_stock_alert = COALESCE(?, min_stock_alert)
        WHERE id = ? AND merchant_id = ?`,
        [name, description, sku, category, price, stock_quantity, min_stock_alert, req.params.id, req.user.id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Produit non trouvé' });
      }

      // Check for alerts
      if (stock_quantity !== undefined) {
        const [product] = await pool.query(
          'SELECT name, min_stock_alert FROM products WHERE id = ?',
          [req.params.id]
        );

        if (product.length > 0) {
          const minAlert = product[0].min_stock_alert || 5;
          
          if (stock_quantity <= minAlert) {
            const alertType = stock_quantity === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK';
            const message = stock_quantity === 0 
              ? `Rupture de stock pour ${product[0].name}`
              : `Stock faible pour ${product[0].name}`;

            await pool.query(
              `INSERT INTO alerts (merchant_id, product_id, alert_type, message) 
              VALUES (?, ?, ?, ?)`,
              [req.user.id, req.params.id, alertType, message]
            );
          }
        }
      }

      res.json({ message: 'Produit mis à jour avec succès' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Erreur lors de la mise à jour du produit' });
    }
  }
);

// Delete product
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const [result] = await pool.query(
      'DELETE FROM products WHERE id = ? AND merchant_id = ?',
      [req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Produit non trouvé' });
    }

    res.json({ message: 'Produit supprimé avec succès' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la suppression du produit' });
  }
});

// Get low stock products
router.get('/alerts/low-stock', authMiddleware, async (req, res) => {
  try {
    const [products] = await pool.query(
      `SELECT * FROM products 
      WHERE merchant_id = ? AND stock_quantity <= min_stock_alert 
      ORDER BY stock_quantity ASC`,
      [req.user.id]
    );
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la récupération des alertes' });
  }
});

module.exports = router;