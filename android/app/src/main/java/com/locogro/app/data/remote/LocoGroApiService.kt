package com.locogro.app.data.remote

import okhttp3.MultipartBody
import retrofit2.Response
import retrofit2.http.*

interface LocoGroApiService {

    @POST("/api/v1/inventory/scan-invoice")
    suspend fun scanInvoice(
        @Body request: Map<String, String> = emptyMap()
    ): Response<ScanInvoiceResponse>

    @POST("/api/v1/inventory/approve")
    suspend fun approveInvoiceLines(
        @Body request: ApproveInvoiceRequest
    ): Response<ApproveInvoiceResponse>

    @POST("/api/v1/ledger/transactions")
    suspend fun logUdhaarTransaction(
        @Body request: UdhaarTransactionRequest
    ): Response<Unit>

    @POST("/api/v1/ledger/transactions/adjust")
    suspend fun createAdjustmentEntry(
        @Body request: AdjustmentRequest
    ): Response<Unit>

    @POST("/api/v1/ledger/{customerId}/reminder")
    suspend fun generateWhatsAppReminder(
        @Path("customerId") customerId: String
    ): Response<ReminderResponse>
}
