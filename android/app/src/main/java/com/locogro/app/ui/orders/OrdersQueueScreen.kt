package com.locogro.app.ui.orders

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.locogro.app.data.local.entity.OrderEntity
import com.locogro.app.ui.theme.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrdersQueueScreen(
    viewModel: OrdersViewModel,
    onOrderClick: (String) -> Unit
) {
    val state by viewModel.uiState.collectAsState()
    val filterTabs = listOf("ALL", "RECEIVED", "PACKED", "BILLED", "DELIVERED")

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("WhatsApp & Store Orders", fontWeight = FontWeight.Black, color = Color.White) },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = KiranaGreenPrimary)
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(SurfaceBg)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Filter Pills
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(filterTabs) { tab ->
                    val isSelected = state.selectedStatusFilter == tab
                    FilterChip(
                        selected = isSelected,
                        onClick = { viewModel.setFilter(tab) },
                        label = { Text(tab, fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal, fontSize = 11.sp) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = KiranaGreenPrimary,
                            selectedLabelColor = Color.White
                        )
                    )
                }
            }

            // Orders list
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(state.orders, key = { it.orderId }) { order ->
                    OrderQueueCard(order = order, onClick = { onOrderClick(order.orderId) })
                }
            }
        }
    }
}

@Composable
fun OrderQueueCard(order: OrderEntity, onClick: () -> Unit) {
    val statusBg = when (order.status) {
        "RECEIVED" -> Color(0xFFFEF3C7)
        "PACKED" -> Color(0xFFDBEAFE)
        "BILLED" -> Color(0xFFDCFCE7)
        else -> Color(0xFFF1F5F9)
    }
    val statusColor = when (order.status) {
        "RECEIVED" -> Color(0xFF92400E)
        "PACKED" -> Color(0xFF1D4ED8)
        "BILLED" -> Color(0xFF166534)
        else -> TextSecondary
    }

    Card(
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = CardBg),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
        modifier = Modifier.clickable { onClick() }
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(text = order.customerName, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                    Surface(shape = RoundedCornerShape(4.dp), color = Color(0xFFDCFCE7)) {
                        Text(
                            text = order.source,
                            fontSize = 9.sp,
                            fontWeight = FontWeight.Bold,
                            color = WhatsAppGreen,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                        )
                    }
                }
                Text(
                    text = "${order.deliveryType} • ${order.customerAddress}",
                    fontSize = 11.sp,
                    color = TextSecondary,
                    maxLines = 1
                )
            }

            Column(horizontalAlignment = Alignment.End) {
                Text(
                    text = "₹${order.total.toInt()}",
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Black,
                    color = KiranaGreenPrimary
                )
                Surface(shape = RoundedCornerShape(6.dp), color = statusBg) {
                    Text(
                        text = order.status,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Black,
                        color = statusColor,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                    )
                }
            }
        }
    }
}
