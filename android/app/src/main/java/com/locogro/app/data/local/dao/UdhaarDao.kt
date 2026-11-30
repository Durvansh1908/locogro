package com.locogro.app.data.local.dao

import androidx.room.*
import com.locogro.app.data.local.entity.UdhaarTransactionEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface UdhaarDao {
    @Query("SELECT * FROM udhaar_transactions WHERE customerId = :customerId ORDER BY timestamp DESC")
    fun getTransactionsForCustomer(customerId: String): Flow<List<UdhaarTransactionEntity>>

    @Query("SELECT * FROM udhaar_transactions ORDER BY timestamp DESC LIMIT 50")
    fun getAllTransactions(): Flow<List<UdhaarTransactionEntity>>

    @Query("SELECT * FROM udhaar_transactions WHERE transactionId = :transactionId LIMIT 1")
    suspend fun getTransactionById(transactionId: String): UdhaarTransactionEntity?

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insertTransaction(transaction: UdhaarTransactionEntity)

    @Query("UPDATE udhaar_transactions SET status = 'ADJUSTED' WHERE transactionId = :transactionId")
    suspend fun markAsAdjusted(transactionId: String)
}
