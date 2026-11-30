package com.locogro.app.ui.dashboard

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.locogro.app.data.local.entity.CustomerEntity
import com.locogro.app.data.local.entity.OrderEntity
import com.locogro.app.data.local.entity.ProductEntity
import com.locogro.app.data.repository.InventoryRepository
import com.locogro.app.data.repository.OrderRepository
import com.locogro.app.data.repository.UdhaarRepository
import kotlinx.coroutines.flow.*

data class DashboardUiState(
    val pendingOrdersCount: Int = 0,
    val totalUdhaarDue: Double = 0.0,
    val lowStockCount: Int = 0,
    val totalSkus: Int = 0,
    val recentOrders: List<OrderEntity> = emptyList(),
    val topDebtors: List<CustomerEntity> = emptyList()
)

class DashboardViewModel(
    private val orderRepository: OrderRepository,
    private val udhaarRepository: UdhaarRepository,
    private val inventoryRepository: InventoryRepository
) : ViewModel() {

    val uiState: StateFlow<DashboardUiState> = combine(
        orderRepository.allOrders,
        udhaarRepository.allCustomers,
        inventoryRepository.allProducts
    ) { orders, customers, products ->
        val pendingOrders = orders.filter { it.status == "RECEIVED" || it.status == "PACKED" }
        val totalDue = customers.sumOf { maxOf(0.0, it.currentBalance) }
        val lowStock = products.filter { it.stockQty <= 5 }.size

        DashboardUiState(
            pendingOrdersCount = pendingOrders.size,
            totalUdhaarDue = totalDue,
            lowStockCount = lowStock,
            totalSkus = products.size,
            recentOrders = orders.take(5),
            topDebtors = customers.filter { it.currentBalance > 0 }.sortedByDescending { it.currentBalance }.take(4)
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = DashboardUiState()
    )
}
