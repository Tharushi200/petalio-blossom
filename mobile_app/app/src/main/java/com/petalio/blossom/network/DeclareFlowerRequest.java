package com.petalio.blossom.network;

import com.google.gson.annotations.SerializedName;

public class DeclareFlowerRequest {
    @SerializedName("supplier_id")
    private int supplierId;

    @SerializedName("flower_id")
    private Integer flowerId;

    @SerializedName("flower_name")
    private String flowerName;

    private String category;

    @SerializedName("supply_price")
    private Double supplyPrice;

    private Integer capacity;

    @SerializedName("supply_capacity")
    private Integer supplyCapacity;

    @SerializedName("image_url")
    private String imageUrl;

    @SerializedName("image_base64")
    private String imageBase64;

    public DeclareFlowerRequest(int supplierId, String flowerName, Integer capacity, Double supplyPrice) {
        this.supplierId = supplierId;
        this.flowerName = flowerName;
        this.capacity = capacity;
        this.supplyCapacity = capacity;
        this.supplyPrice = supplyPrice;
    }

    public DeclareFlowerRequest(int supplierId, String flowerName, Integer capacity, Double supplyPrice, String imageUrl, String imageBase64) {
        this(supplierId, flowerName, null, capacity, supplyPrice, imageUrl, imageBase64);
    }

    public DeclareFlowerRequest(int supplierId, String flowerName, String category, Integer capacity, Double supplyPrice, String imageUrl, String imageBase64) {
        this(supplierId, flowerName, capacity, supplyPrice);
        this.category = category;
        this.imageUrl = imageUrl;
        this.imageBase64 = imageBase64;
    }

    public DeclareFlowerRequest(int supplierId, Integer flowerId, String flowerName, Integer capacity, Double supplyPrice) {
        this.supplierId = supplierId;
        this.flowerId = flowerId;
        this.flowerName = flowerName;
        this.capacity = capacity;
        this.supplyCapacity = capacity;
        this.supplyPrice = supplyPrice;
    }

    public int getSupplierId() { return supplierId; }
    public Integer getFlowerId() { return flowerId; }
    public String getFlowerName() { return flowerName; }
    public String getCategory() { return category; }
    public Double getSupplyPrice() { return supplyPrice; }
    public Integer getCapacity() { return capacity; }
    public Integer getSupplyCapacity() { return supplyCapacity; }
    public String getImageUrl() { return imageUrl; }
    public String getImageBase64() { return imageBase64; }
}
