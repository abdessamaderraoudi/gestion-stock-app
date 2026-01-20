import 'package:flutter/material.dart';
import '../services/api_service.dart';

class ProductProvider with ChangeNotifier {
  final ApiService _api = ApiService();
  
  List<dynamic> _products = [];
  List<dynamic> _sales = [];
  Map<String, dynamic>? _stats;
  List<dynamic> _chartData = [];
  bool _isLoading = false;
  
  List<dynamic> get products => _products;
  List<dynamic> get sales => _sales;
  Map<String, dynamic>? get stats => _stats;
  List<dynamic> get chartData => _chartData;
  bool get isLoading => _isLoading;
  
  Future<void> loadProducts() async {
    _isLoading = true;
    notifyListeners();
    
    try {
      _products = await _api.getProducts();
      _isLoading = false;
      notifyListeners();
    } catch (e) {
      _isLoading = false;
      notifyListeners();
      rethrow;
    }
  }
  
  Future<void> addProduct(Map<String, dynamic> product) async {
    await _api.createProduct(product);
    await loadProducts();
  }
  
  Future<void> updateProduct(int id, Map<String, dynamic> product) async {
    await _api.updateProduct(id, product);
    await loadProducts();
  }
  
  Future<void> deleteProduct(int id) async {
    await _api.deleteProduct(id);
    await loadProducts();
  }
  
  Future<void> loadSales() async {
    try {
      _sales = await _api.getSales();
      notifyListeners();
    } catch (e) {
      rethrow;
    }
  }
  
  Future<void> createSale(int productId, int quantity) async {
    await _api.createSale(productId, quantity);
    await loadProducts();
    await loadSales();
  }
  
  Future<void> loadStats() async {
    try {
      _stats = await _api.getDashboardStats();
      notifyListeners();
    } catch (e) {
      rethrow;
    }
  }
  
  Future<void> loadChartData() async {
    try {
      _chartData = await _api.getSalesChart();
      notifyListeners();
    } catch (e) {
      rethrow;
    }
  }
}