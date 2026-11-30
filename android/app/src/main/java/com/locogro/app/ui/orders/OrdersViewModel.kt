package com.locogro.app.ui.orders

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.locogro.app.data.local.entity.OrderEntity
import com.locogro.app.data.repository.OrderRepository
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch

data class OrdersUiState(
    val orders: List<OrderEntity> = emptyList(),
    val selectedStatusFilter: String = "ALL"
)

class OrdersViewModel(
    private val repository: OrderRepository
) : ViewModel() {

    private val _statusFilter = MutableStateFlow("ALL")

    val uiState: StateFlow<OrdersUiState> = combine(
        repository.allOrders,
        _statusFilter
    ) { orders, filter ->
        val filtered = if (filter == "ALL") orders else orders.filter { it.status == filter }
        OrdersUiState(orders = filtered, selectedStatusFilter = filter)
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = OrdersUiState()
    )

    fun setFilter(status: String) {
        _statusFilter.value = status
    }

    fun updateOrderStatus(orderId: String, newStatus: String) {
        viewModelScope.launch {
            repository.updateStatus(orderId, newStatus)
        }
    }
}
