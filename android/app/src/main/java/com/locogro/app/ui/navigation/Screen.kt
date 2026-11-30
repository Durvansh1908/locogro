package com.locogro.app.ui.navigation

sealed class Screen(val route: String, val title: String) {
    object Dashboard : Screen("dashboard", "Home")
    object OrdersQueue : Screen("orders", "Orders")
    object OrderDetail : Screen("order_detail/{orderId}", "Order Details") {
        fun createRoute(orderId: String) = "order_detail/$orderId"
    }
    object UdhaarKhata : Screen("udhaar", "Udhaar Khata")
    object CustomerDetail : Screen("customer_detail/{customerId}", "Customer Ledger") {
        fun createRoute(customerId: String) = "customer_detail/$customerId"
    }
    object Inventory : Screen("inventory", "Inventory")
    object ScanInvoice : Screen("scan_invoice", "Scan Invoice")
    object ExpiryTracker : Screen("expiry", "Expiry")
    object VoicePOS : Screen("voice_pos", "Voice Billing")
}
