package com.locogro.app.ui.inventory

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.locogro.app.data.local.entity.ProductEntity
import com.locogro.app.data.remote.InvoiceLineDto
import com.locogro.app.data.repository.InventoryRepository
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch

data class InventoryUiState(
    val products: List<ProductEntity> = emptyList(),
    val selectedCategory: String = "All",
    val searchQuery: String = "",
    val isScanning: Boolean = false,
    val extractedLines: List<InvoiceLineDto> = emptyList(),
    val scanApprovedMessage: String? = null
)

class InventoryViewModel(
    private val repository: InventoryRepository
) : ViewModel() {

    private val _categoryFilter = MutableStateFlow("All")
    private val _searchQuery = MutableStateFlow("")
    private val _isScanning = MutableStateFlow(false)
    private val _extractedLines = MutableStateFlow<List<InvoiceLineDto>>(emptyList())
    private val _scanApprovedMessage = MutableStateFlow<String?>(null)

    val uiState: StateFlow<InventoryUiState> = combine(
        repository.allProducts,
        _categoryFilter,
        _searchQuery,
        _isScanning,
        _extractedLines,
        _scanApprovedMessage
    ) { products, cat, query, scanning, lines, msg ->
        val filtered = products.filter { p ->
            val matchesCategory = (cat == "All" || p.category.equals(cat, ignoreCase = true))
            val matchesQuery = (query.isEmpty() || p.name.contains(query, ignoreCase = true) || p.category.contains(query, ignoreCase = true))
            matchesCategory && matchesQuery
        }

        InventoryUiState(
            products = filtered,
            selectedCategory = cat,
            searchQuery = query,
            isScanning = scanning,
            extractedLines = lines,
            scanApprovedMessage = msg
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = InventoryUiState()
    )

    fun setCategory(category: String) {
        _categoryFilter.value = category
    }

    fun setSearchQuery(query: String) {
        _searchQuery.value = query
    }

    fun simulateInvoiceScan() {
        viewModelScope.launch {
            _isScanning.value = true
            _scanApprovedMessage.value = null
            kotlinx.coroutines.delay(1200) // Vision LLM simulated latency

            // High-fidelity extraction from wholesale bill
            _extractedLines.value = listOf(
                InvoiceLineDto("L1", "Fortune Sunlite Refined Oil 1L Pouch", "Oils & Ghee", 30, "pack", "1L", 126.50, 150.00, 142.00, "FTN-SEP-88", "2027-08-15", "SKU-OIL-001", false, 0.98),
                InvoiceLineDto("L2", "Tata Salt Vacuum Evaporated 1kg", "Spices & Essentials", 50, "pack", "1kg", 23.20, 28.00, 28.00, "TAT-SLT-94", "2028-09-01", "SKU-SLT-001", false, 0.99),
                InvoiceLineDto("L3", "Haldiram's Nagpur Aloo Bhujia 400g", "Packaged Snacks", 24, "pack", "400g", 82.00, 105.00, 98.00, "HLD-BHJ-09", "2027-03-10", null, true, 0.94),
                InvoiceLineDto("L4", "Loose Madhur Sugar S-30 50kg Sack", "Spices & Essentials", 2, "kg", "50kg", 1850.00, 2250.00, 2100.00, "SGR-BULK-26", null, "SKU-SGR-001", false, 0.91)
            )
            _isScanning.value = false
        }
    }

    fun approveScannedInvoice() {
        viewModelScope.launch {
            val lines = _extractedLines.value
            if (lines.isNotEmpty()) {
                repository.commitApprovedInvoiceLines(lines)
                _scanApprovedMessage.value = "✅ Approved ${lines.size} wholesale line items into stock!"
                _extractedLines.value = emptyList()
            }
        }
    }

    fun clearScannedLines() {
        _extractedLines.value = emptyList()
    }

    fun addProductManually(
        name: String,
        category: String,
        unit: String,
        packSize: String,
        costPrice: Double,
        mrp: Double,
        sellingPrice: Double,
        stockQty: Int
    ) {
        viewModelScope.launch {
            repository.addProductManually(name, category, unit, packSize, costPrice, mrp, sellingPrice, stockQty)
        }
    }
}
