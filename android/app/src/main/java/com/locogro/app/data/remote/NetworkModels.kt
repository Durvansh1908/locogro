package com.locogro.app.data.remote

data class ScanInvoiceResponse(
    val success: Boolean,
    val data: InvoiceDataDto?,
    val error: String?
)

data class InvoiceDataDto(
    val invoice_id: String,
    val vendor_name: String,
    val invoice_date: String,
    val total_amount: Double,
    val lines: List<InvoiceLineDto>
)

data class InvoiceLineDto(
    val line_id: String,
    val name: String,
    val category: String,
    val quantity: Int,
    val unit: String,
    val pack_size: String,
    val cost_price: Double,
    val mrp: Double,
    val suggested_selling_price: Double,
    val batch_id: String?,
    val scanned_expiry: String?,
    val matched_sku_id: String?,
    val is_new_sku: Boolean,
    val confidence: Double
)

data class ApproveInvoiceRequest(
    val lines: List<InvoiceLineDto>
)

data class ApproveInvoiceResponse(
    val success: Boolean,
    val message: String?
)

data class UdhaarTransactionRequest(
    val customer_id: String,
    val type: String, // "DEBIT" or "CREDIT"
    val amount: Double,
    val description: String
)

data class AdjustmentRequest(
    val parent_transaction_id: String,
    val reason: String
)

data class ReminderResponse(
    val success: Boolean,
    val reminder: ReminderDto?
)

data class ReminderDto(
    val message: String,
    val upiLink: String,
    val whatsappUrl: String
)
