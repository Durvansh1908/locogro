package com.locogro.app

import android.app.Application
import com.locogro.app.data.local.LocoGroDatabase
import com.locogro.app.data.repository.InventoryRepository
import com.locogro.app.data.repository.OrderRepository
import com.locogro.app.data.repository.UdhaarRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.SupervisorJob

class LocoGroApplication : Application() {
    val applicationScope = CoroutineScope(SupervisorJob())

    val database by lazy { LocoGroDatabase.getDatabase(this, applicationScope) }
    val inventoryRepository by lazy { InventoryRepository(database.productDao()) }
    val udhaarRepository by lazy { UdhaarRepository(database.customerDao(), database.udhaarDao()) }
    val orderRepository by lazy { OrderRepository(database.orderDao()) }
}
