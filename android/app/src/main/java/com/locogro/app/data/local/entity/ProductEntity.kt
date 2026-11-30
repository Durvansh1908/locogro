package com.locogro.app.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "products")
data class ProductEntity(
    @PrimaryKey
    val skuId: String,
    val shopkeeperId: String,
    val name: String,
    val category: String,
    val unit: String,
    val packSize: String,
    val costPrice: Double,
    val mrp: Double,
    val sellingPrice: Double,
    val stockQty: Int,
    val shelfLifeMonths: Int,
    val batchId: String? = null,
    val purchaseDate: String,
    val expiryDate: String,
    val isBulkUndated: Boolean = false,
    val imageUrl: String? = null
)
