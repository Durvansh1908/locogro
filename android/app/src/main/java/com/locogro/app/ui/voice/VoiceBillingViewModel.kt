package com.locogro.app.ui.voice

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.locogro.app.data.local.entity.ProductEntity
import com.locogro.app.data.repository.InventoryRepository
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch

data class VoiceBillItem(
    val product: ProductEntity,
    var qty: Int
)

data class VoiceBillingUiState(
    val isListening: Boolean = false,
    val spokenText: String = "",
    val billItems: List<VoiceBillItem> = emptyList(),
    val totalAmount: Double = 0.0
)

class VoiceBillingViewModel(
    private val repository: InventoryRepository
) : ViewModel() {

    private val _isListening = MutableStateFlow(false)
    private val _spokenText = MutableStateFlow("")
    private val _billItems = MutableStateFlow<List<VoiceBillItem>>(emptyList())
    private var allProducts: List<ProductEntity> = emptyList()

    init {
        viewModelScope.launch {
            repository.allProducts.collect { allProducts = it }
        }
    }

    val uiState: StateFlow<VoiceBillingUiState> = combine(
        _isListening,
        _spokenText,
        _billItems
    ) { listening, text, items ->
        val total = items.sumOf { it.product.sellingPrice * it.qty }
        VoiceBillingUiState(
            isListening = listening,
            spokenText = text,
            billItems = items,
            totalAmount = total
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = VoiceBillingUiState()
    )

    /**
     * Speech-to-Billing Trigger Word Filter & Fuzzy Matcher (P1)
     * Detects "add ...", matches Hinglish terms (chini, namak, atta, tel)
     */
    fun processSpokenSpeech(phrase: String) {
        viewModelScope.launch {
            _isListening.value = true
            _spokenText.value = phrase
            kotlinx.coroutines.delay(500)

            val pLower = phrase.toLowerCase()
            val newItems = _billItems.value.toMutableList()

            // Trigger word check: "add"
            if (pLower.contains("add")) {
                if (pLower.contains("salt") || pLower.contains("namak")) {
                    allProducts.find { it.name.contains("Salt", ignoreCase = true) }?.let { prod ->
                        val existing = newItems.find { it.product.skuId == prod.skuId }
                        if (existing != null) existing.qty += 2 else newItems.add(VoiceBillItem(prod, 2))
                    }
                }
                if (pLower.contains("sugar") || pLower.contains("chini")) {
                    allProducts.find { it.name.contains("Sugar", ignoreCase = true) }?.let { prod ->
                        val existing = newItems.find { it.product.skuId == prod.skuId }
                        if (existing != null) existing.qty += 1 else newItems.add(VoiceBillItem(prod, 1))
                    }
                }
                if (pLower.contains("atta")) {
                    allProducts.find { it.name.contains("Atta", ignoreCase = true) && it.stockQty > 0 }?.let { prod ->
                        val existing = newItems.find { it.product.skuId == prod.skuId }
                        if (existing != null) existing.qty += 1 else newItems.add(VoiceBillItem(prod, 1))
                    }
                }
            }

            _billItems.value = newItems
            _isListening.value = false
        }
    }

    fun clearBill() {
        _billItems.value = emptyList()
        _spokenText.value = ""
    }
}
