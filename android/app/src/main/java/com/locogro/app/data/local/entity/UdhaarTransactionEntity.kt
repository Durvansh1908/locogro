package com.locogro.app.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

/**
 * Immutable Append-Only Udhaar Ledger Entity
 * Reversal or corrections link to parentTransactionId, never edit/delete.
 */
@Entity(tableName = "udhaar_transactions")
data class UdhaarTransactionEntity(
    @PrimaryKey
    val transactionId: String,
    val customerId: String,
    val type: String, // "DEBIT" = Aap Diye (Owed), "CREDIT" = Aap Paye (Paid)
    val amount: Double,
    val description: String,
    val status: String = "COMPLETED", // "COMPLETED" or "ADJUSTED"
    val parentTransactionId: String? = null, // Links reversing entry to original
    val timestamp: String
)
