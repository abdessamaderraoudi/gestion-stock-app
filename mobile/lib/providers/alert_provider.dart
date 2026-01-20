import 'package:flutter/material.dart';
import '../services/api_service.dart';

class AlertProvider with ChangeNotifier {
  final ApiService _api = ApiService();
  
  List<dynamic> _alerts = [];
  bool _isLoading = false;
  
  List<dynamic> get alerts => _alerts;
  bool get isLoading => _isLoading;
  int get unreadCount => _alerts.where((a) => a['is_read'] == 0).length;
  
  Future<void> loadAlerts() async {
    _isLoading = true;
    notifyListeners();
    
    try {
      _alerts = await _api.getAlerts();
      _isLoading = false;
      notifyListeners();
    } catch (e) {
      _isLoading = false;
      notifyListeners();
      rethrow;
    }
  }
  
  Future<void> markAsRead(int id) async {
    await _api.markAlertAsRead(id);
    await loadAlerts();
  }
}