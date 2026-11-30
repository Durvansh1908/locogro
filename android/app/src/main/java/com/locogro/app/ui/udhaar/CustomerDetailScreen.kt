package com.locogro.app.ui.udhaar

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Cached
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.locogro.app.data.local.entity.UdhaarTransactionEntity
import com.locogro.app.ui.theme.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CustomerDetailScreen(
    customerId: String,
    viewModel: UdhaarViewModel,
    onNavigateBack: () -> Unit
) {
    val state by viewModel.uiState.collectAsState()
    val customer = state.customers.find { it.customerId == customerId }
    val transactionsFlow = remember(customerId) { viewModel.getTransactionsForCustomer(customerId) }
    val transactions by transactionsFlow.collectAsState(initial = emptyList())

    var entryType by remember { mutableStateOf("DEBIT") }
    var amountText by remember { mutableStateOf("") }
    var descText by remember { mutableStateOf("") }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(customer?.name ?: "Customer Ledger", fontWeight = FontWeight.Bold, color = Color.White, fontSize = 16.sp)
                        Text(customer?.phone ?: "", fontSize = 11.sp, color = Color.White.copy(alpha = 0.8f))
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = UdhaarDebitRed),
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = Color.White)
                    }
                }
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(SurfaceBg)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Balance card
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(
                    containerColor = if ((customer?.currentBalance ?: 0.0) > 0) UdhaarDebitLight else UdhaarCreditLight
                )
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "CURRENT RUNNING BALANCE",
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            color = TextSecondary
                        )
                        Text(
                            text = "₹${customer?.currentBalance?.toInt() ?: 0}",
                            fontSize = 24.sp,
                            fontWeight = FontWeight.Black,
                            color = if ((customer?.currentBalance ?: 0.0) > 0) UdhaarDebitRed else UdhaarCreditGreen
                        )
                    }
                    Text(
                        text = if ((customer?.currentBalance ?: 0.0) > 0) "Aap Diye" else "Settled",
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        color = if ((customer?.currentBalance ?: 0.0) > 0) UdhaarDebitRed else UdhaarCreditGreen
                    )
                }
            }

            // Quick Log Entry Card
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = CardBg),
                elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = "LOG NEW TRANSACTION (IMMUTABLE)",
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        color = TextSecondary
                    )

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = { entryType = "DEBIT" },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (entryType == "DEBIT") UdhaarDebitRed else Color(0xFFF1F5F9),
                                contentColor = if (entryType == "DEBIT") Color.White else TextPrimary
                            ),
                            shape = RoundedCornerShape(8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Aap Diye (-)", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }

                        Button(
                            onClick = { entryType = "CREDIT" },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (entryType == "CREDIT") UdhaarCreditGreen else Color(0xFFF1F5F9),
                                contentColor = if (entryType == "CREDIT") Color.White else TextPrimary
                            ),
                            shape = RoundedCornerShape(8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Aap Paye (+)", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = amountText,
                            onValueChange = { amountText = it },
                            placeholder = { Text("Amount (₹)", fontSize = 12.sp) },
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(8.dp)
                        )
                        OutlinedTextField(
                            value = descText,
                            onValueChange = { descText = it },
                            placeholder = { Text("Desc (optional)", fontSize = 12.sp) },
                            singleLine = true,
                            modifier = Modifier.weight(1.5f),
                            shape = RoundedCornerShape(8.dp)
                        )
                    }

                    Button(
                        onClick = {
                            val amt = amountText.toDoubleOrNull()
                            if (amt != null && amt > 0) {
                                viewModel.logTransaction(
                                    customerId = customerId,
                                    type = entryType,
                                    amount = amt,
                                    desc = descText.ifEmpty { if (entryType == "DEBIT") "Goods on credit" else "Payment received" }
                                )
                                amountText = ""
                                descText = ""
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = TextPrimary),
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Commit Entry", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                    }
                }
            }

            Text(
                text = "AUDIT TRAIL (REVERSING ADJUSTMENTS ONLY)",
                fontSize = 10.sp,
                fontWeight = FontWeight.Bold,
                color = TextSecondary,
                letterSpacing = 1.sp
            )

            // Transactions list
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(transactions, key = { it.transactionId }) { tx ->
                    val isDebit = tx.type == "DEBIT"
                    val isAdjusted = tx.status == "ADJUSTED"

                    Card(
                        shape = RoundedCornerShape(12.dp),
                        colors = CardDefaults.cardColors(
                            containerColor = if (isAdjusted) Color(0xFFF1F5F9) else CardBg
                        ),
                        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Surface(
                                        shape = RoundedCornerShape(4.dp),
                                        color = if (isDebit) UdhaarDebitLight else UdhaarCreditLight
                                    ) {
                                        Text(
                                            text = if (isDebit) "Aap Diye" else "Aap Paye",
                                            fontSize = 9.sp,
                                            fontWeight = FontWeight.Black,
                                            color = if (isDebit) UdhaarDebitRed else UdhaarCreditGreen,
                                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                        )
                                    }
                                    Text(text = tx.description, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                }
                                tx.parentTransactionId?.let { parentId ->
                                    Text(
                                        text = "Reversal for #$parentId",
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = Color(0xFFB45309)
                                    )
                                }
                            }

                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text(
                                    text = "${if (isDebit) "+" else "-"}₹${tx.amount.toInt()}",
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.Black,
                                    color = if (isDebit) UdhaarDebitRed else UdhaarCreditGreen
                                )

                                if (!isAdjusted && tx.parentTransactionId == null) {
                                    IconButton(
                                        onClick = {
                                            viewModel.createAdjustment(tx.transactionId, "Customer correction / return")
                                        },
                                        modifier = Modifier.size(32.dp)
                                    ) {
                                        Icon(
                                            Icons.Default.Cached,
                                            contentDescription = "Adjustment Entry",
                                            tint = TextSecondary,
                                            modifier = Modifier.size(16.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
