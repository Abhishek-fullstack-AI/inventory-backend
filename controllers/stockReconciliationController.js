import Product from "../models/productModel.js";
import InventoryBatch from "../models/inventoryBatchModel.js";

// Stock Reconciliation Audit (Read-only)
export const getStockReconciliation = async (req, res) => {
  try {
    // Get all products
    const products = await Product.find()
      .select("name sku quantity")
      .sort({ name: 1 })
      .lean();

    // Calculate total remaining stock and batch count per product
    const batchSummary = await InventoryBatch.aggregate([
      {
        $group: {
          _id: "$product",
          totalRemainingQuantity: {
            $sum: "$remainingQuantity",
          },
          batchCount: {
            $sum: 1,
          },
        },
      },
    ]);

    // Create lookup map for batch information
    const batchMap = new Map();

    for (const batch of batchSummary) {
      batchMap.set(batch._id.toString(), {
        batchStock: batch.totalRemainingQuantity,
        batchCount: batch.batchCount,
      });
    }

    // Compare Product Stock with Batch Stock
    const reconciliation = products.map((product) => {
      const batchData = batchMap.get(product._id.toString());

      const productStock = product.quantity || 0;
      const batchStock = batchData?.batchStock || 0;
      const batchCount = batchData?.batchCount || 0;

      let status;

      if (productStock === batchStock) {
        status = "Matched";
      } else if (batchCount === 0 && productStock > 0) {
        status = "Missing Batch";
      } else if (batchStock > productStock) {
        status = "Excess Batch Stock";
      } else {
        status = "Batch Mismatch";
      }

      return {
        _id: product._id,
        name: product.name,
        sku: product.sku,
        productStock,
        batchStock,
        difference: productStock - batchStock,
        batchCount,
        status,
      };
    });

    // Calculate audit summary
    const summary = {
      totalProducts: reconciliation.length,

      matchedProducts: reconciliation.filter(
        (item) => item.status === "Matched"
      ).length,

      missingBatchProducts: reconciliation.filter(
        (item) => item.status === "Missing Batch"
      ).length,

      mismatchedProducts: reconciliation.filter(
        (item) => item.status === "Batch Mismatch"
      ).length,

      excessBatchStockProducts: reconciliation.filter(
        (item) => item.status === "Excess Batch Stock"
      ).length,

      totalProductStock: reconciliation.reduce(
        (total, item) => total + item.productStock,
        0
      ),

      totalBatchStock: reconciliation.reduce(
        (total, item) => total + item.batchStock,
        0
      ),
    };

    res.status(200).json({
      message: "Stock reconciliation audit completed successfully",
      auditDate: new Date(),
      summary,
      reconciliation,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};