package com.locogro.app.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "customers")
data class CustomerEntity(
    @PrimaryKey
    val customerId: String,
    val shopkeeperId: String,
    val name: String,
    val phone: String,
    val currentBalance: Double, // Positive = Aap Diye (Owed), Negative/0 = Settled
    val address: String? = null,
    val lastUpdated: String
)
