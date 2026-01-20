import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  static const String baseUrl = 'http://localhost:3000/api';
  
  String? _token;
  
  Future<void> loadToken() async {
    final prefs = await SharedPreferences.getInstance();
    _token = prefs.getString('token');
  }
  
  Future<void> saveToken(String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('token', token);
    _token = token;
  }
  
  Future<void> clearToken() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('token');
    _token = null;
  }
  
  Map<String, String> get headers => {
    'Content-Type': 'application/json',
    if (_token != null) 'Authorization': 'Bearer $_token',
  };
  
  // Auth
  Future<Map<String, dynamic>> login(String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email, 'password': password}),
    );
    
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      await saveToken(data['token']);
      return data;
    } else {
      throw Exception(jsonDecode(response.body)['error'] ?? 'Erreur de connexion');
    }
  }
  
  Future<Map<String, dynamic>> register(String name, String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/register'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'name': name, 'email': email, 'password': password}),
    );
    
    if (response.statusCode == 201) {
      final data = jsonDecode(response.body);
      await saveToken(data['token']);
      return data;
    } else {
      throw Exception(jsonDecode(response.body)['error'] ?? 'Erreur d\'inscription');
    }
  }
  
  // Products
  Future<List<dynamic>> getProducts() async {
    await loadToken();
    final response = await http.get(
      Uri.parse('$baseUrl/products'),
      headers: headers,
    );
    
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Erreur de récupération des produits');
    }
  }
  
  Future<Map<String, dynamic>> createProduct(Map<String, dynamic> product) async {
    await loadToken();
    final response = await http.post(
      Uri.parse('$baseUrl/products'),
      headers: headers,
      body: jsonEncode(product),
    );
    
    if (response.statusCode == 201) {
      return jsonDecode(response.body);
    } else {
      throw Exception(jsonDecode(response.body)['error'] ?? 'Erreur de création');
    }
  }
  
  Future<void> updateProduct(int id, Map<String, dynamic> product) async {
    await loadToken();
    final response = await http.put(
      Uri.parse('$baseUrl/products/$id'),
      headers: headers,
      body: jsonEncode(product),
    );
    
    if (response.statusCode != 200) {
      throw Exception(jsonDecode(response.body)['error'] ?? 'Erreur de mise à jour');
    }
  }
  
  Future<void> deleteProduct(int id) async {
    await loadToken();
    final response = await http.delete(
      Uri.parse('$baseUrl/products/$id'),
      headers: headers,
    );
    
    if (response.statusCode != 200) {
      throw Exception('Erreur de suppression');
    }
  }
  
  // Sales
  Future<List<dynamic>> getSales() async {
    await loadToken();
    final response = await http.get(
      Uri.parse('$baseUrl/sales'),
      headers: headers,
    );
    
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Erreur de récupération des ventes');
    }
  }
  
  Future<Map<String, dynamic>> createSale(int productId, int quantity) async {
    await loadToken();
    final response = await http.post(
      Uri.parse('$baseUrl/sales'),
      headers: headers,
      body: jsonEncode({'product_id': productId, 'quantity': quantity}),
    );
    
    if (response.statusCode == 201) {
      return jsonDecode(response.body);
    } else {
      throw Exception(jsonDecode(response.body)['error'] ?? 'Erreur de vente');
    }
  }
  
  // Alerts
  Future<List<dynamic>> getAlerts() async {
    await loadToken();
    final response = await http.get(
      Uri.parse('$baseUrl/alerts'),
      headers: headers,
    );
    
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Erreur de récupération des alertes');
    }
  }
  
  Future<void> markAlertAsRead(int id) async {
    await loadToken();
    await http.put(
      Uri.parse('$baseUrl/alerts/$id/read'),
      headers: headers,
    );
  }
  
  // Stats
  Future<Map<String, dynamic>> getDashboardStats() async {
    await loadToken();
    final response = await http.get(
      Uri.parse('$baseUrl/stats/dashboard'),
      headers: headers,
    );
    
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Erreur de récupération des statistiques');
    }
  }
  
  Future<List<dynamic>> getSalesChart() async {
    await loadToken();
    final response = await http.get(
      Uri.parse('$baseUrl/stats/sales-chart'),
      headers: headers,
    );
    
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Erreur de récupération du graphique');
    }
  }
  
  // Export
  String getExportProductsUrl() => '$baseUrl/export/products/excel';
  String getExportSalesUrl() => '$baseUrl/export/sales/excel';
  String getExportReportUrl() => '$baseUrl/export/report/pdf';
}