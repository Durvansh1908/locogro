package com.locogro.app.data.repository

import com.locogro.app.data.local.dao.ProductDao
import com.locogro.app.data.local.entity.ProductEntity
import com.locogro.app.data.remote.InvoiceLineDto
import com.locogro.app.data.remote.LocoGroApiService
import kotlinx.coroutines.flow.Flow
import java.text.SimpleDateFormat
import java.util.*

class InventoryRepository(
    private val productDao: ProductDao,
    private val apiService: LocoGroApiService? = null
) {
    val allProducts: Flow<List<ProductEntity>> = productDao.getAllProducts()

    fun getProductsByCategory(category: String): Flow<List<ProductEntity>> {
        return productDao.getProductsByCategory(category)
    }

    suspend fun updateStock(skuId: String, delta: Int) {
        productDao.updateStock(skuId, delta)
    }

    suspend fun commitApprovedInvoiceLines(lines: List<InvoiceLineDto>) {
        val dateFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US)
        val nowIso = dateFormat.format(Date())

        for (line in lines) {
            if (line.matched_sku_id != null) {
                productDao.updateStock(line.matched_sku_id, line.quantity)
            } else {
                // Auto-create new SKU
                val newEntity = ProductEntity(
                    skuId = "SKU-AUTO-${System.currentTimeMillis().toString().takeLast(4)}",
                    shopkeeperId = "shop_12345",
                    name = line.name,
                    category = line.category,
                    unit = line.unit,
                    packSize = line.pack_size,
                    costPrice = line.cost_price,
                    mrp = line.mrp,
                    sellingPrice = line.suggested_selling_price,
                    stockQty = line.quantity,
                    shelfLifeMonths = 6,
                    batchId = line.batch_id,
                    purchaseDate = nowIso,
                    expiryDate = line.scanned_expiry ?: nowIso
                )
                productDao.insertProduct(newEntity)
            }
        }
    }

    suspend fun addProductManually(
        name: String,
        category: String,
        unit: String,
        packSize: String,
        costPrice: Double,
        mrp: Double,
        sellingPrice: Double,
        stockQty: Int
    ) {
        val dateFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US)
        val nowIso = dateFormat.format(Date())

        val product = ProductEntity(
            skuId = "SKU-MANUAL-${System.currentTimeMillis().toString().takeLast(6)}",
            shopkeeperId = "shop_12345",
            name = name,
            category = category,
            unit = unit,
            packSize = packSize,
            costPrice = costPrice,
            mrp = mrp,
            sellingPrice = sellingPrice,
            stockQty = stockQty,
            shelfLifeMonths = 12,
            purchaseDate = nowIso,
            expiryDate = nowIso
        )
        productDao.insertProduct(product)
    }

    suspend fun logBulkArrival(name: String, category: String, qty: Int, unit: String, shelfLifeMonths: Int) {
        val calendar = Calendar.getInstance()
        val dateFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US)
        val purchaseDateIso = dateFormat.format(calendar.time)

        calendar.add(Calendar.MONTH, shelfLifeMonths)
        val expiryDateIso = dateFormat.format(calendar.time)

        val product = ProductEntity(
            skuId = "SKU-BULK-${System.currentTimeMillis().toString().takeLast(4)}",
            shopkeeperId = "shop_12345",
            name = name,
            category = category,
            unit = unit,
            packSize = "$qty$unit",
            costPrice = 45.0,
            mrp = 60.0,
            sellingPrice = 55.0,
            stockQty = qty,
            shelfLifeMonths = shelfLifeMonths,
            purchaseDate = purchaseDateIso,
            expiryDate = expiryDateIso,
            isBulkUndated = true
        )
        productDao.insertProduct(product)
    }
}
