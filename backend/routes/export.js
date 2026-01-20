const express = require('express');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Export products to Excel
router.get('/products/excel', authMiddleware, async (req, res) => {
  try {
    const [products] = await pool.query(
      'SELECT * FROM products WHERE merchant_id = ?',
      [req.user.id]
    );

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Produits');

    worksheet.columns = [
      { header: 'ID', key: 'id', width: 10 },
      { header: 'Nom', key: 'name', width: 30 },
      { header: 'SKU', key: 'sku', width: 15 },
      { header: 'Catégorie', key: 'category', width: 20 },
      { header: 'Prix', key: 'price', width: 12 },
      { header: 'Stock', key: 'stock_quantity', width: 10 },
      { header: 'Alerte Min', key: 'min_stock_alert', width: 12 }
    ];

    products.forEach(product => {
      worksheet.addRow(product);
    });

    // Style header
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=produits.xlsx');

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de l\'export Excel' });
  }
});

// Export sales to Excel
router.get('/sales/excel', authMiddleware, async (req, res) => {
  try {
    const [sales] = await pool.query(
      `SELECT s.*, p.name as product_name 
      FROM sales s
      JOIN products p ON s.product_id = p.id
      WHERE s.merchant_id = ?
      ORDER BY s.sale_date DESC`,
      [req.user.id]
    );

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Ventes');

    worksheet.columns = [
      { header: 'ID', key: 'id', width: 10 },
      { header: 'Date', key: 'sale_date', width: 20 },
      { header: 'Produit', key: 'product_name', width: 30 },
      { header: 'Quantité', key: 'quantity', width: 12 },
      { header: 'Prix Unitaire', key: 'unit_price', width: 15 },
      { header: 'Total', key: 'total_price', width: 15 }
    ];

    sales.forEach(sale => {
      worksheet.addRow({
        ...sale,
        sale_date: new Date(sale.sale_date).toLocaleString('fr-FR')
      });
    });

    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=ventes.xlsx');

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de l\'export Excel' });
  }
});

// Export report to PDF
router.get('/report/pdf', authMiddleware, async (req, res) => {
  try {
    // Get statistics
    const [stats] = await pool.query(
      `SELECT 
        COUNT(DISTINCT p.id) as total_products,
        SUM(p.stock_quantity) as total_stock,
        SUM(p.price * p.stock_quantity) as stock_value,
        COUNT(DISTINCT s.id) as total_sales,
        COALESCE(SUM(s.total_price), 0) as total_revenue
      FROM products p
      LEFT JOIN sales s ON p.id = s.product_id AND s.merchant_id = ?
      WHERE p.merchant_id = ?`,
      [req.user.id, req.user.id]
    );

    const [topProducts] = await pool.query(
      `SELECT p.name, SUM(s.quantity) as total_sold, SUM(s.total_price) as revenue
      FROM products p
      JOIN sales s ON p.id = s.product_id
      WHERE p.merchant_id = ?
      GROUP BY p.id, p.name
      ORDER BY total_sold DESC
      LIMIT 5`,
      [req.user.id]
    );

    const doc = new PDFDocument({ margin: 50 });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=rapport.pdf');
    
    doc.pipe(res);

    // Title
    doc.fontSize(20).text('Rapport de Gestion de Stock', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Date: ${new Date().toLocaleDateString('fr-FR')}`, { align: 'center' });
    doc.moveDown(2);

    // Statistics
    doc.fontSize(16).text('Statistiques Générales', { underline: true });
    doc.moveDown();
    doc.fontSize(12);
    doc.text(`Nombre total de produits: ${stats[0].total_products}`);
    doc.text(`Stock total: ${stats[0].total_stock} unités`);
    doc.text(`Valeur du stock: ${parseFloat(stats[0].stock_value).toFixed(2)} MAD`);
    doc.text(`Nombre de ventes: ${stats[0].total_sales}`);
    doc.text(`Revenu total: ${parseFloat(stats[0].total_revenue).toFixed(2)} MAD`);
    doc.moveDown(2);

    // Top products
    if (topProducts.length > 0) {
      doc.fontSize(16).text('Top 5 Produits', { underline: true });
      doc.moveDown();
      doc.fontSize(12);
      
      topProducts.forEach((product, index) => {
        doc.text(`${index + 1}. ${product.name}`);
        doc.text(`   Vendus: ${product.total_sold} | Revenu: ${parseFloat(product.revenue).toFixed(2)} MAD`);
        doc.moveDown(0.5);
      });
    }

    doc.end();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur lors de la génération du PDF' });
  }
});

module.exports = router;