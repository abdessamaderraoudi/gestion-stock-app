import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/alert_provider.dart';
import 'dashboard_screen.dart';
import 'products_screen.dart';
import 'sales_screen.dart';
import 'alerts_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _currentIndex = 0;

  final List<Widget> _screens = [
    const DashboardScreen(),
    const ProductsScreen(),
    const SalesScreen(),
    const AlertsScreen(),
  ];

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
      body: _screens[_currentIndex],
      bottomNavigationBar: Consumer<AlertProvider>(
        builder: (context, alertProvider, _) {
          return NavigationBar(
            selectedIndex: _currentIndex,
            onDestinationSelected: (index) {
              setState(() {
                _currentIndex = index;
              });
            },
            destinations: [
              const NavigationDestination(
                icon: Icon(Icons.dashboard),
                label: 'Tableau de bord',
              ),
              const NavigationDestination(
                icon: Icon(Icons.inventory),
                label: 'Produits',
              ),
              const NavigationDestination(
                icon: Icon(Icons.shopping_cart),
                label: 'Ventes',
              ),
              NavigationDestination(
                icon: Badge(
                  label: Text('${alertProvider.unreadCount}'),
                  isLabelVisible: alertProvider.unreadCount > 0,
                  child: const Icon(Icons.notifications),
                ),
                label: 'Alertes',
              ),
            ],
          );
        },
      ),
    );
  }
}