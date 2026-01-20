const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Get all alerts
router.get('/', authMiddleware, async (req, res) => {
  try {
    const [alerts] = await pool.query(
      `SELECT a.*, p.name as product_name, p.stock_quantity
      FROM alerts a
      JOIN products p ON a.product_id = p.id
      WHERE a.merchant_id = ?
      ORDER BY a.created_at DESC
      LIMIT 50`,
      [req.user.id]
    );
    res.json(alerts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la récupération des alertes' });
  }
});

// Get unread alerts
router.get('/unread', authMiddleware, async (req, res) => {
  try {
    const [alerts] = await pool.query(
      `SELECT a.*, p.name as product_name, p.stock_quantity
      FROM alerts a
      JOIN products p ON a.product_id = p.id
      WHERE a.merchant_id = ? AND a.is_read = FALSE
      ORDER BY a.created_at DESC`,
      [req.user.id]
    );
    res.json(alerts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la récupération des alertes non lues' });
  }
});

// Mark alert as read
router.put('/:id/read', authMiddleware, async (req, res) => {
  try {
    const [result] = await pool.query(
      'UPDATE alerts SET is_read = TRUE WHERE id = ? AND merchant_id = ?',
      [req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Alerte non trouvée' });
    }

    res.json({ message: 'Alerte marquée comme lue' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour de l\'alerte' });
  }
});

// Mark all alerts as read
router.put('/read-all', authMiddleware, async (req, res) => {
  try {
    await pool.query(
      'UPDATE alerts SET is_read = TRUE WHERE merchant_id = ? AND is_read = FALSE',
      [req.user.id]
    );

    res.json({ message: 'Toutes les alertes ont été marquées comme lues' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour des alertes' });
  }
});

// Delete alert
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const [result] = await pool.query(
      'DELETE FROM alerts WHERE id = ? AND merchant_id = ?',
      [req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Alerte non trouvée' });
    }

    res.json({ message: 'Alerte supprimée avec succès' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la suppression de l\'alerte' });
  }
});

module.exports = router;