package com.petalio.blossom.network;

public class OrderItemRequest {
    private int flower_id;
    private int quantity;
    private double price;
    private int supplier_id;

    public OrderItemRequest(int flower_id, int quantity, double price) {
        this(flower_id, quantity, price, 0);
    }

    public OrderItemRequest(int flower_id, int quantity, double price, int supplier_id) {
        this.flower_id = flower_id;
        this.quantity = quantity;
        this.price = price;
        this.supplier_id = supplier_id;
    }
}

