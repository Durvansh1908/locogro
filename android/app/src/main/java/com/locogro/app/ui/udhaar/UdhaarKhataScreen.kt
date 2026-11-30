package com.locogro.app.ui.udhaar

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Message
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.locogro.app.data.local.entity.CustomerEntity
import com.locogro.app.ui.navigation.Screen
import com.locogro.app.ui.theme.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun UdhaarKhataScreen(
    viewModel: UdhaarViewModel,
    onNavigateToCustomer: (String) -> Unit
) {
    val state by viewModel.uiState.collectAsState()
    val context = LocalContext.current

    // Reminder Dialog
    state.reminderMessagePreview?.let { (msg, upiLink) ->
        AlertDialog(
            onDismissRequest = { viewModel.clearReminderPreview() },
            title = { Text("WhatsApp UPI Reminder", fontWeight = FontWeight.Bold, fontSize = 16.sp) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(text = msg, fontSize = 13.sp, color = TextPrimary)
                    Text(
                        text = "UPI Link: $upiLink",
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        color = KiranaGreenPrimary
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        viewModel.clearReminderPreview()
                        val sendIntent = Intent(Intent.ACTION_VIEW).apply {
                            data = Uri.parse("whatsapp://send?text=" + Uri.encode(msg))
                        }
                        try {
                            context.startActivity(sendIntent)
                        } catch (e: Exception) {
                            // Fallback
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = WhatsAppGreen)
                ) {
                    Text("Send on WhatsApp")
                }
            },
            dismissButton = {
                TextButton(onClick = { viewModel.clearReminderPreview() }) {
                    Text("Cancel")
                }
            }
        )
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Digital Udhaar Khata", fontWeight = FontWeight.Black, color = Color.White) },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = UdhaarDebitRed)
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
            // Total Outstanding Card
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = UdhaarDebitLight)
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
                            text = "TOTAL UDHAAR OWED (AAP DIYE)",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = UdhaarDebitRed.copy(alpha = 0.8f),
                            letterSpacing = 0.5.sp
                        )
                        Text(
                            text = "₹${state.totalOwed.toInt()}",
                            fontSize = 26.sp,
                            fontWeight = FontWeight.Black,
                            color = UdhaarDebitRed
                        )
                    }
                    Surface(
                        shape = RoundedCornerShape(8.dp),
                        color = UdhaarDebitRed
                    ) {
                        Text(
                            text = "${state.activeDebtorsCount} Due",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                        )
                    }
                }
            }

            Text(
                text = "CUSTOMER LEDGERS (TAP FOR TRANSACTIONS)",
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                color = TextSecondary,
                letterSpacing = 1.sp
            )

            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(state.customers, key = { it.customerId }) { customer ->
                    CustomerKhataRow(
                        customer = customer,
                        onClick = { onNavigateToCustomer(customer.customerId) },
                        onSendReminder = {
                            viewModel.buildReminder(
                                customer = customer,
                                storeName = "Gupta Kirana Store",
                                vpa = "guptakirana@okaxis"
                            )
                        }
                    )
                }
            }
        }
    }
}

@Composable
fun CustomerKhataRow(
    customer: CustomerEntity,
    onClick: () -> Unit,
    onSendReminder: () -> Unit
) {
    val owesMoney = customer.currentBalance > 0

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
                Text(
                    text = customer.name,
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp,
                    color = TextPrimary
                )
                Text(
                    text = customer.phone,
                    fontSize = 12.sp,
                    color = TextSecondary
                )
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Column(horizontalAlignment = Alignment.End) {
                    Text(
                        text = "₹${customer.currentBalance.toInt()}",
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Black,
                        color = if (owesMoney) UdhaarDebitRed else UdhaarCreditGreen
                    )
                    Text(
                        text = if (owesMoney) "Aap Diye" else "Settled",
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (owesMoney) UdhaarDebitRed else UdhaarCreditGreen
                    )
                }

                if (owesMoney) {
                    IconButton(
                        onClick = onSendReminder,
                        modifier = Modifier.size(36.dp),
                        colors = IconButtonDefaults.iconButtonColors(
                            containerColor = Color(0xFFDCFCE7),
                            contentColor = WhatsAppGreen
                        )
                    ) {
                        Icon(Icons.Default.Message, contentDescription = "Send WhatsApp Reminder", modifier = Modifier.size(18.dp))
                    }
                }
            }
        }
    }
}
