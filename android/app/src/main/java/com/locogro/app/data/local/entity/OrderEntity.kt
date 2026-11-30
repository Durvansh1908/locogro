package com.locogro.app.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "orders")
data class OrderEntity(
    @PrimaryKey
    val orderId: String,
    val shopkeeperId: String,
    val customerId: String? = null,
    val customerName: String,
    val customerPhone: String,
    val customerAddress: String,
    val source: String, // "WHATSAPP", "WEB", "VOICE"
    val deliveryType: String = "DELIVERY",
    val itemsJson: String, // Serialized list of items
    val status: String, // "RECEIVED", "PACKED", "BILLED", "DELIVERED"
    val total: Double,
    val createdAt: String
)
