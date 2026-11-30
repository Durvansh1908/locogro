package com.locogro.app.data.repository

import android.net.Uri
import com.locogro.app.data.local.dao.CustomerDao
import com.locogro.app.data.local.dao.UdhaarDao
import com.locogro.app.data.local.entity.CustomerEntity
import com.locogro.app.data.local.entity.UdhaarTransactionEntity
import kotlinx.coroutines.flow.Flow
import java.net.URLEncoder
import java.text.SimpleDateFormat
import java.util.*

class UdhaarRepository(
    private val customerDao: CustomerDao,
    private val udhaarDao: UdhaarDao
) {
    val allCustomers: Flow<List<CustomerEntity>> = customerDao.getAllCustomers()

    fun getTransactionsForCustomer(customerId: String): Flow<List<UdhaarTransactionEntity>> {
        return udhaarDao.getTransactionsForCustomer(customerId)
    }

    /**
     * Immutable append-only transaction entry
     */
    suspend fun addTransaction(
        customerId: String,
        type: String, // "DEBIT" or "CREDIT"
        amount: Double,
        description: String
    ) {
        val dateFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US)
        val now = dateFormat.format(Date())

        val tx = UdhaarTransactionEntity(
            transactionId = "tx_${System.currentTimeMillis()}",
            customerId = customerId,
            type = type,
            amount = amount,
            description = description,
            status = "COMPLETED",
            parentTransactionId = null,
            timestamp = now
        )
        udhaarDao.insertTransaction(tx)

        // Update customer running balance
        val customer = customerDao.getCustomerById(customerId) ?: return
        val updatedBalance = if (type == "DEBIT") {
            customer.currentBalance + amount
        } else {
            maxOf(0.0, customer.currentBalance - amount)
        }
        customerDao.updateBalance(customerId, updatedBalance, now)
    }

    /**
     * Linked Adjustment Entry: Reversing entry linked to parentTransactionId
     * Never edit or delete existing ledger rows (audit trail).
     */
    suspend fun addAdjustmentEntry(parentTransactionId: String, reason: String) {
        val originalTx = udhaarDao.getTransactionById(parentTransactionId) ?: return
        if (originalTx.status == "ADJUSTED") return

        val dateFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US)
        val now = dateFormat.format(Date())

        // Mark original as adjusted
        udhaarDao.markAsAdjusted(parentTransactionId)

        // The adjustment is the inverse type
        val inverseType = if (originalTx.type == "DEBIT") "CREDIT" else "DEBIT"

        val adjTx = UdhaarTransactionEntity(
            transactionId = "tx_adj_${System.currentTimeMillis()}",
            customerId = originalTx.customerId,
            type = inverseType,
            amount = originalTx.amount,
            description = "Adjustment for ${originalTx.transactionId}: $reason",
            status = "COMPLETED",
            parentTransactionId = originalTx.transactionId,
            timestamp = now
        )
        udhaarDao.insertTransaction(adjTx)

        // Update running balance
        val customer = customerDao.getCustomerById(originalTx.customerId) ?: return
        val updatedBalance = if (inverseType == "DEBIT") {
            customer.currentBalance + originalTx.amount
        } else {
            maxOf(0.0, customer.currentBalance - originalTx.amount)
        }
        customerDao.updateBalance(customer.customerId, updatedBalance, now)
    }

    /**
     * Generates NPCI UPI deep link & WhatsApp reminder message
     */
    fun buildWhatsAppReminder(
        storeName: String,
        shopkeeperVpa: String,
        customerName: String,
        balanceDue: Double
    ): Pair<String, String> {
        val encodedVpa = URLEncoder.encode(shopkeeperVpa.trim(), "UTF-8")
        val encodedName = URLEncoder.encode(storeName.trim(), "UTF-8")
        val formattedAmount = String.format(Locale.US, "%.2f", balanceDue)
        val note = URLEncoder.encode("Udhaar payment for $storeName", "UTF-8")

        val upiLink = "upi://pay?pa=$encodedVpa&pn=$encodedName&am=$formattedAmount&tn=$note&cu=INR"

        val message = """
            Namaste $customerName ji 🙏,
            This is a gentle reminder from *$storeName*.
            
            Your pending balance is: *₹$formattedAmount*
            
            Pay in 1 tap via GPay / PhonePe / Paytm:
            👉 $upiLink
            
            Thank you!
        """.trimIndent()

        return Pair(message, upiLink)
    }
}
