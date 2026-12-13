package com.petalio.blossom.network;

public class StockUpdateRequest {
    private int flower_id;
    private int stock_quantity;
    private Integer supplier_id;
    private Double supply_price;

    public StockUpdateRequest(int flower_id, int stock_quantity) {
        this(flower_id, stock_quantity, null, null);
    }

    public StockUpdateRequest(int flower_id, int stock_quantity, Integer supplier_id, Double supply_price) {
        this.flower_id = flower_id;
        this.stock_quantity = stock_quantity;
        this.supplier_id = supplier_id;
        this.supply_price = supply_price;
    }

    public int getFlowerId() { return flower_id; }
    public int getStockQuantity() { return stock_quantity; }
    public Integer getSupplierId() { return supplier_id; }
    public Double getSupplyPrice() { return supply_price; }
}

