package com.locogro.app.ui.expiry

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.locogro.app.data.local.entity.ProductEntity
import com.locogro.app.data.repository.InventoryRepository
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch

data class ExpiryUiState(
    val products: List<ProductEntity> = emptyList(),
    val urgentCount: Int = 0,
    val warningCount: Int = 0,
    val arrivalLoggedSuccess: Boolean = false
)

class ExpiryViewModel(
    private val repository: InventoryRepository
) : ViewModel() {

    val uiState: StateFlow<ExpiryUiState> = repository.allProducts.map { products ->
        // Sort by expiry date ascending (FIFO tracking)
        val sorted = products.sortedBy { it.expiryDate }
        ExpiryUiState(
            products = sorted,
            urgentCount = sorted.count { it.shelfLifeMonths <= 3 },
            warningCount = sorted.count { it.shelfLifeMonths in 4..6 }
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = ExpiryUiState()
    )

    fun logArrival(name: String, category: String, qty: Int, unit: String) {
        viewModelScope.launch {
            // Default shelf life table
            val shelfLife = when {
                category.contains("Atta", ignoreCase = true) -> 3
                category.contains("Sugar", ignoreCase = true) -> 24
                category.contains("Dal", ignoreCase = true) -> 12
                category.contains("Oil", ignoreCase = true) -> 12
                else -> 6
            }
            repository.logBulkArrival(name, category, qty, unit, shelfLife)
        }
    }
}
