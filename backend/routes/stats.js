const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Dashboard statistics
router.get('/dashboard', authMiddleware, async (req, res) => {
  try {
    // Total products
    const [totalProducts] = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE merchant_id = ?',
      [req.user.id]
    );

    // Low stock products
    const [lowStock] = await pool.query(
      `SELECT COUNT(*) as count FROM products 
      WHERE merchant_id = ? AND stock_quantity <= min_stock_alert`,
      [req.user.id]
    );

    // Total sales today
    const [salesToday] = await pool.query(
      `SELECT COUNT(*) as count, COALESCE(SUM(total_price), 0) as total 
      FROM sales 
      WHERE merchant_id = ? AND DATE(sale_date) = CURDATE()`,
      [req.user.id]
    );

    // Total sales this month
    const [salesMonth] = await pool.query(
      `SELECT COUNT(*) as count, COALESCE(SUM(total_price), 0) as total 
      FROM sales 
      WHERE merchant_id = ? 
      AND MONTH(sale_date) = MONTH(CURDATE()) 
      AND YEAR(sale_date) = YEAR(CURDATE())`,
      [req.user.id]
    );

    // Total stock value
    const [stockValue] = await pool.query(
      `SELECT COALESCE(SUM(price * stock_quantity), 0) as value 
      FROM products 
      WHERE merchant_id = ?`,
      [req.user.id]
    );

    res.json({
      total_products: totalProducts[0].count,
      low_stock_count: lowStock[0].count,
      sales_today: {
        count: salesToday[0].count,
        total: parseFloat(salesToday[0].total)
      },
      sales_month: {
        count: salesMonth[0].count,
        total: parseFloat(salesMonth[0].total)
      },
      stock_value: parseFloat(stockValue[0].value)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la récupération des statistiques' });
  }
});

// Sales chart data (last 7 days)
router.get('/sales-chart', authMiddleware, async (req, res) => {
  try {
    const [data] = await pool.query(
      `SELECT 
        DATE(sale_date) as date,
        COUNT(*) as sales_count,
        SUM(total_price) as total_revenue
      FROM sales
      WHERE merchant_id = ?
      AND sale_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(sale_date)
      ORDER BY date ASC`,
      [req.user.id]
    );

    res.json(data.map(row => ({
      date: row.date,
      sales_count: row.sales_count,
      total_revenue: parseFloat(row.total_revenue)
    })));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la récupération des données du graphique' });
  }
});

// Top selling products
router.get('/top-products', authMiddleware, async (req, res) => {
  try {
    const limit = req.query.limit || 5;
    
    const [products] = await pool.query(
      `SELECT 
        p.id,
        p.name,
        p.price,
        SUM(s.quantity) as total_sold,
        SUM(s.total_price) as total_revenue
      FROM products p
      JOIN sales s ON p.id = s.product_id
      WHERE p.merchant_id = ?
      GROUP BY p.id, p.name, p.price
      ORDER BY total_sold DESC
      LIMIT ?`,
      [req.user.id, parseInt(limit)]
    );

    res.json(products.map(p => ({
      ...p,
      total_revenue: parseFloat(p.total_revenue)
    })));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la récupération des meilleurs produits' });
  }
});

// Sales by category
router.get('/sales-by-category', authMiddleware, async (req, res) => {
  try {
    const [data] = await pool.query(
      `SELECT 
        p.category,
        COUNT(s.id) as sales_count,
        SUM(s.total_price) as total_revenue
      FROM sales s
      JOIN products p ON s.product_id = p.id
      WHERE s.merchant_id = ?
      GROUP BY p.category
      ORDER BY total_revenue DESC`,
      [req.user.id]
    );

    res.json(data.map(row => ({
      category: row.category || 'Non catégorisé',
      sales_count: row.sales_count,
      total_revenue: parseFloat(row.total_revenue)
    })));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la récupération des ventes par catégorie' });
  }
});

module.exports = router;