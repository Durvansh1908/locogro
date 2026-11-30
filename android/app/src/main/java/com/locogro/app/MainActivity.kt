package com.locogro.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.*
import com.locogro.app.ui.dashboard.DashboardScreen
import com.locogro.app.ui.dashboard.DashboardViewModel
import com.locogro.app.ui.expiry.ExpiryTrackerScreen
import com.locogro.app.ui.expiry.ExpiryViewModel
import com.locogro.app.ui.inventory.InventoryScreen
import com.locogro.app.ui.inventory.InventoryViewModel
import com.locogro.app.ui.inventory.ScanInvoiceScreen
import com.locogro.app.ui.navigation.Screen
import com.locogro.app.ui.orders.OrderDetailScreen
import com.locogro.app.ui.orders.OrdersQueueScreen
import com.locogro.app.ui.orders.OrdersViewModel
import com.locogro.app.ui.theme.KiranaGreenPrimary
import com.locogro.app.ui.theme.LocoGroTheme
import com.locogro.app.ui.udhaar.CustomerDetailScreen
import com.locogro.app.ui.udhaar.UdhaarKhataScreen
import com.locogro.app.ui.udhaar.UdhaarViewModel
import com.locogro.app.ui.voice.VoiceBillingScreen
import com.locogro.app.ui.voice.VoiceBillingViewModel

data class BottomNavItem(
    val screen: Screen,
    val icon: ImageVector
)

class MainActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val app = application as LocoGroApplication
        val dashboardViewModel = DashboardViewModel(app.orderRepository, app.udhaarRepository, app.inventoryRepository)
        val inventoryViewModel = InventoryViewModel(app.inventoryRepository)
        val udhaarViewModel = UdhaarViewModel(app.udhaarRepository)
        val ordersViewModel = OrdersViewModel(app.orderRepository)
        val expiryViewModel = ExpiryViewModel(app.inventoryRepository)
        val voiceBillingViewModel = VoiceBillingViewModel(app.inventoryRepository)

        setContent {
            LocoGroTheme {
                MainAppScaffold(
                    dashboardViewModel,
                    inventoryViewModel,
                    udhaarViewModel,
                    ordersViewModel,
                    expiryViewModel,
                    voiceBillingViewModel
                )
            }
        }
    }
}

@Composable
fun MainAppScaffold(
    dashboardViewModel: DashboardViewModel,
    inventoryViewModel: InventoryViewModel,
    udhaarViewModel: UdhaarViewModel,
    ordersViewModel: OrdersViewModel,
    expiryViewModel: ExpiryViewModel,
    voiceBillingViewModel: VoiceBillingViewModel
) {
    val navController = rememberNavController()

    val bottomNavItems = listOf(
        BottomNavItem(Screen.Dashboard, Icons.Default.Home),
        BottomNavItem(Screen.OrdersQueue, Icons.Default.ShoppingBag),
        BottomNavItem(Screen.UdhaarKhata, Icons.Default.Receipt),
        BottomNavItem(Screen.Inventory, Icons.Default.Inventory)
    )

    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route

    Scaffold(
        bottomBar = {
            val showBottomBar = bottomNavItems.any { it.screen.route == currentRoute }
            if (showBottomBar) {
                NavigationBar(
                    containerColor = Color.White
                ) {
                    bottomNavItems.forEach { item ->
                        val isSelected = currentRoute == item.screen.route
                        NavigationBarItem(
                            icon = { Icon(item.icon, contentDescription = item.screen.title) },
                            label = { Text(item.screen.title) },
                            selected = isSelected,
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = KiranaGreenPrimary,
                                selectedTextColor = KiranaGreenPrimary,
                                indicatorColor = Color(0xFFDCFCE7)
                            ),
                            onClick = {
                                navController.navigate(item.screen.route) {
                                    popUpTo(navController.graph.findStartDestination().id) {
                                        saveState = true
                                    }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            }
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = Screen.Dashboard.route,
            modifier = Modifier.padding(innerPadding)
        ) {
            composable(Screen.Dashboard.route) {
                DashboardScreen(
                    viewModel = dashboardViewModel,
                    onNavigate = { route -> navController.navigate(route) }
                )
            }
            composable(Screen.OrdersQueue.route) {
                OrdersQueueScreen(
                    viewModel = ordersViewModel,
                    onOrderClick = { orderId -> navController.navigate(Screen.OrderDetail.createRoute(orderId)) }
                )
            }
            composable(Screen.OrderDetail.route) { backStackEntry ->
                val orderId = backStackEntry.arguments?.getString("orderId") ?: ""
                OrderDetailScreen(
                    orderId = orderId,
                    viewModel = ordersViewModel,
                    onNavigateBack = { navController.popBackStack() }
                )
            }
            composable(Screen.UdhaarKhata.route) {
                UdhaarKhataScreen(
                    viewModel = udhaarViewModel,
                    onNavigateToCustomer = { customerId ->
                        navController.navigate(Screen.CustomerDetail.createRoute(customerId))
                    }
                )
            }
            composable(Screen.CustomerDetail.route) { backStackEntry ->
                val customerId = backStackEntry.arguments?.getString("customerId") ?: ""
                CustomerDetailScreen(
                    customerId = customerId,
                    viewModel = udhaarViewModel,
                    onNavigateBack = { navController.popBackStack() }
                )
            }
            composable(Screen.Inventory.route) {
                InventoryScreen(
                    viewModel = inventoryViewModel,
                    onNavigate = { route -> navController.navigate(route) }
                )
            }
            composable(Screen.ScanInvoice.route) {
                ScanInvoiceScreen(
                    viewModel = inventoryViewModel,
                    onNavigateBack = { navController.popBackStack() }
                )
            }
            composable(Screen.ExpiryTracker.route) {
                ExpiryTrackerScreen(viewModel = expiryViewModel)
            }
            composable(Screen.VoicePOS.route) {
                VoiceBillingScreen(
                    viewModel = voiceBillingViewModel,
                    onNavigateBack = { navController.popBackStack() }
                )
            }
        }
    }
}
