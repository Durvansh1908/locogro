package com.locogro.app.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.sqlite.db.SupportSQLiteDatabase
import com.locogro.app.data.local.dao.*
import com.locogro.app.data.local.entity.*
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

@Database(
    entities = [
        ProductEntity::class,
        CustomerEntity::class,
        UdhaarTransactionEntity::class,
        OrderEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class LocoGroDatabase : RoomDatabase() {

    abstract fun productDao(): ProductDao
    abstract fun customerDao(): CustomerDao
    abstract fun udhaarDao(): UdhaarDao
    abstract fun orderDao(): OrderDao

    companion object {
        @Volatile
        private var INSTANCE: LocoGroDatabase? = null

        fun getDatabase(context: Context, scope: CoroutineScope): LocoGroDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    LocoGroDatabase::class.java,
                    "locogro_database"
                )
                .addCallback(LocoGroDatabaseCallback(scope))
                .build()
                INSTANCE = instance
                instance
            }
        }

        private class LocoGroDatabaseCallback(
            private val scope: CoroutineScope
        ) : RoomDatabase.Callback() {
            override fun onCreate(db: SupportSQLiteDatabase) {
                super.onCreate(db)
                INSTANCE?.let { database ->
                    scope.launch(Dispatchers.IO) {
                        populateInitialData(database)
                    }
                }
            }

            suspend fun populateInitialData(db: LocoGroDatabase) {
                // Populate realistic Kirana inventory
                val products = listOf(
                    ProductEntity("SKU-ATT-001", "shop_12345", "Aashirvaad Shudh Chakki Atta 5kg", "Atta & Grains", "pack", "5kg", 205.0, 235.0, 225.0, 0, 3, "ASH-AUG", "2026-08-01T00:00:00Z", "2026-11-01T00:00:00Z"),
                    ProductEntity("SKU-ATT-002", "shop_12345", "Fortune Chakki Fresh Atta 5kg", "Atta & Grains", "pack", "5kg", 195.0, 225.0, 215.0, 14, 3, "FTN-SEP", "2026-09-01T00:00:00Z", "2026-12-01T00:00:00Z"),
                    ProductEntity("SKU-OIL-001", "shop_12345", "Fortune Sunlite Refined Oil 1L", "Oils & Ghee", "pack", "1L", 128.0, 150.0, 142.0, 22, 12, "OIL-FTN-44", "2026-07-15T00:00:00Z", "2027-07-15T00:00:00Z"),
                    ProductEntity("SKU-SLT-001", "shop_12345", "Tata Salt Vacuum Evaporated 1kg", "Spices & Essentials", "pack", "1kg", 23.5, 28.0, 28.0, 45, 24, "TAT-SLT-90", "2026-08-10T00:00:00Z", "2028-08-10T00:00:00Z"),
                    ProductEntity("SKU-SGR-001", "shop_12345", "Loose Madhur Sugar S-30 1kg", "Spices & Essentials", "kg", "1kg", 38.0, 45.0, 42.0, 85, 24, "BULK-SACK-01", "2026-08-12T00:00:00Z", "2028-08-12T00:00:00Z", isBulkUndated = true),
                    ProductEntity("SKU-DAL-001", "shop_12345", "Toor Dal Unpolished Desi 1kg", "Dal & Pulses", "kg", "1kg", 145.0, 175.0, 165.0, 30, 12, "DAL-TOR-88", "2026-08-01T00:00:00Z", "2027-08-01T00:00:00Z", isBulkUndated = true),
                    ProductEntity("SKU-MAG-001", "shop_12345", "Maggi 2-Minute Masala Noodles 280g", "Packaged Snacks", "pack", "280g", 48.0, 56.0, 54.0, 40, 9, "MAG-902", "2026-08-15T00:00:00Z", "2027-05-15T00:00:00Z"),
                    ProductEntity("SKU-BSK-001", "shop_12345", "Parle-G Gold Biscuits 1kg", "Packaged Snacks", "pack", "1kg", 82.0, 100.0, 95.0, 18, 6, "PRL-GLD-10", "2026-07-10T00:00:00Z", "2027-01-10T00:00:00Z"),
                    ProductEntity("SKU-DRY-001", "shop_12345", "Amul Butter Pasteurized 500g", "Dairy & Fresh", "pack", "500g", 248.0, 275.0, 270.0, 8, 9, "AML-BTR-77", "2026-08-28T00:00:00Z", "2026-09-14T00:00:00Z")
                )
                db.productDao().insertProducts(products)

                // Populate Kirana customer ledgers
                val customers = listOf(
                    CustomerEntity("cust_101", "shop_12345", "Ramesh Kumar Sharma", "+919811223344", 1450.0, "House 12B, Gali No. 3, Sector 14", "2026-09-06T14:30:00Z"),
                    CustomerEntity("cust_102", "shop_12345", "Sunita Devi Verma", "+919873456789", 320.0, "Flat 204, Shiv Shakti Apts", "2026-09-07T11:15:00Z"),
                    CustomerEntity("cust_103", "shop_12345", "Vikas Patel", "+919899112233", 0.0, "B-44, Sector 14 Extn", "2026-09-05T18:00:00Z"),
                    CustomerEntity("cust_104", "shop_12345", "Amit Singhania", "+919810556677", 4850.0, "Kothi 78, Circular Road", "2026-08-25T10:00:00Z"),
                    CustomerEntity("cust_105", "shop_12345", "Priya Rajesh", "+919818889900", 850.0, "D-12, Green Park Enclave", "2026-09-04T16:45:00Z")
                )
                db.customerDao().insertCustomers(customers)

                // Initial Udhaar transactions
                val txs = listOf(
                    UdhaarTransactionEntity("tx_201", "cust_101", "DEBIT", 950.0, "Monthly ration bill #1042", "COMPLETED", null, "2026-09-01T10:20:00Z"),
                    UdhaarTransactionEntity("tx_202", "cust_101", "DEBIT", 500.0, "2 tins mustard oil", "COMPLETED", null, "2026-09-06T14:30:00Z"),
                    UdhaarTransactionEntity("tx_203", "cust_102", "DEBIT", 820.0, "Groceries + Atta", "COMPLETED", null, "2026-09-02T16:00:00Z"),
                    UdhaarTransactionEntity("tx_204", "cust_102", "CREDIT", 500.0, "Paid via PhonePe at counter", "COMPLETED", null, "2026-09-07T11:15:00Z"),
                    UdhaarTransactionEntity("tx_205", "cust_104", "DEBIT", 4850.0, "August bulk ration bill", "COMPLETED", null, "2026-08-25T10:00:00Z")
                )
                txs.forEach { db.udhaarDao().insertTransaction(it) }

                // Initial incoming WhatsApp order
                val sampleOrder = OrderEntity(
                    orderId = "ord_101",
                    shopkeeperId = "shop_12345",
                    customerId = "cust_102",
                    customerName = "Sunita Devi Verma",
                    customerPhone = "+919873456789",
                    customerAddress = "Flat 204, Shiv Shakti Apts",
                    source = "WHATSAPP",
                    deliveryType = "DELIVERY",
                    itemsJson = """[{"skuId":"SKU-ATT-002","name":"Fortune Chakki Fresh Atta 5kg","qty":1,"unit":"pack","price":215.0},{"skuId":"SKU-SLT-001","name":"Tata Salt Vacuum Evaporated 1kg","qty":2,"unit":"pack","price":28.0}]""",
                    status = "RECEIVED",
                    total = 271.0,
                    createdAt = "2026-09-07T16:45:00Z"
                )
                db.orderDao().insertOrder(sampleOrder)
            }
        }
    }
}
