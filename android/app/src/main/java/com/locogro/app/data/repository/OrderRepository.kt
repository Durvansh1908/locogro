package com.locogro.app.data.repository

import com.locogro.app.data.local.dao.OrderDao
import com.locogro.app.data.local.entity.OrderEntity
import kotlinx.coroutines.flow.Flow

class OrderRepository(
    private val orderDao: OrderDao
) {
    val allOrders: Flow<List<OrderEntity>> = orderDao.getAllOrders()

    suspend fun updateStatus(orderId: String, status: String) {
        orderDao.updateOrderStatus(orderId, status)
    }

    suspend fun createOrder(order: OrderEntity) {
        orderDao.insertOrder(order)
    }
}
