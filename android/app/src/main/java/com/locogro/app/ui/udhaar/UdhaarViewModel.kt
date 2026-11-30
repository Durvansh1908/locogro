package com.locogro.app.ui.udhaar

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.locogro.app.data.local.entity.CustomerEntity
import com.locogro.app.data.local.entity.UdhaarTransactionEntity
import com.locogro.app.data.repository.UdhaarRepository
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch

data class UdhaarUiState(
    val customers: List<CustomerEntity> = emptyList(),
    val totalOwed: Double = 0.0,
    val activeDebtorsCount: Int = 0,
    val selectedCustomer: CustomerEntity? = null,
    val customerTransactions: List<UdhaarTransactionEntity> = emptyList(),
    val reminderMessagePreview: Pair<String, String>? = null // Message, UPI Link
)

class UdhaarViewModel(
    private val repository: UdhaarRepository
) : ViewModel() {

    private val _selectedCustomerId = MutableStateFlow<String?>(null)
    private val _reminderPreview = MutableStateFlow<Pair<String, String>?>(null)

    val uiState: StateFlow<UdhaarUiState> = combine(
        repository.allCustomers,
        _selectedCustomerId,
        _reminderPreview
    ) { customers, selectedId, reminder ->
        val totalOwed = customers.sumOf { maxOf(0.0, it.currentBalance) }
        val activeDebtors = customers.count { it.currentBalance > 0 }
        val selectedCustomer = customers.find { it.customerId == selectedId }

        UdhaarUiState(
            customers = customers,
            totalOwed = totalOwed,
            activeDebtorsCount = activeDebtors,
            selectedCustomer = selectedCustomer,
            reminderMessagePreview = reminder
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = UdhaarUiState()
    )

    fun selectCustomer(customerId: String) {
        _selectedCustomerId.value = customerId
    }

    fun getTransactionsForCustomer(customerId: String): Flow<List<UdhaarTransactionEntity>> {
        return repository.getTransactionsForCustomer(customerId)
    }

    fun logTransaction(customerId: String, type: String, amount: Double, desc: String) {
        viewModelScope.launch {
            repository.addTransaction(customerId, type, amount, desc)
        }
    }

    fun createAdjustment(parentTransactionId: String, reason: String) {
        viewModelScope.launch {
            repository.addAdjustmentEntry(parentTransactionId, reason)
        }
    }

    fun buildReminder(customer: CustomerEntity, storeName: String, vpa: String) {
        val reminder = repository.buildWhatsAppReminder(
            storeName = storeName,
            shopkeeperVpa = vpa,
            customerName = customer.name,
            balanceDue = customer.currentBalance
        )
        _reminderPreview.value = reminder
    }

    fun clearReminderPreview() {
        _reminderPreview.value = null
    }
}
