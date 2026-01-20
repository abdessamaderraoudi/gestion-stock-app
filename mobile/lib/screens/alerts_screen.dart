import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../providers/alert_provider.dart';

class AlertsScreen extends StatefulWidget {
  const AlertsScreen({super.key});

  @override
  State<AlertsScreen> createState() => _AlertsScreenState();
}

class _AlertsScreenState extends State<AlertsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<AlertProvider>(context, listen: false).loadAlerts();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Alertes'),
      ),
      body: Consumer<AlertProvider>(
        builder: (context, provider, _) {
          if (provider.isLoading) {
            return const Center(child: CircularProgressIndicator());
          }

          if (provider.alerts.isEmpty) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.notifications_none, size: 64, color: Colors.grey[400]),
                  const SizedBox(height: 16),
                  Text(
                    'Aucune alerte',
                    style: TextStyle(fontSize: 18, color: Colors.grey[600]),
                  ),
                ],
              ),
            );
          }

          return RefreshIndicator(
            onRefresh: () => provider.loadAlerts(),
            child: ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: provider.alerts.length,
              itemBuilder: (context, index) {
                final alert = provider.alerts[index];
                return _buildAlertCard(alert, provider);
              },
            ),
          );
        },
      ),
    );
  }

  Widget _buildAlertCard(Map<String, dynamic> alert, AlertProvider provider) {
    final dateFormatter = DateFormat('dd/MM/yyyy HH:mm');
    final isRead = alert['is_read'] == 1;
    final isOutOfStock = alert['alert_type'] == 'OUT_OF_STOCK';

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      color: isRead ? null : Colors.blue[50],
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: isOutOfStock ? Colors.red : Colors.orange,
          child: Icon(
            isOutOfStock ? Icons.error : Icons.warning,
            color: Colors.white,
          ),
        ),
        title: Text(
          alert['message'],
          style: TextStyle(
            fontWeight: isRead ? FontWeight.normal : FontWeight.bold,
          ),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Produit: ${alert['product_name']}'),
            Text('Stock actuel: ${alert['stock_quantity']}'),
            Text(dateFormatter.format(DateTime.parse(alert['created_at']))),
          ],
        ),
        trailing: !isRead
            ? IconButton(
                icon: const Icon(Icons.check_circle_outline),
                onPressed: () async {
                  await provider.markAsRead(alert['id']);
                },
              )
            : const Icon(Icons.check_circle, color: Colors.green),
      ),
    );
  }
}