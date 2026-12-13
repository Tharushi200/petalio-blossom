package com.petalio.blossom.network;

import com.google.gson.annotations.SerializedName;
import java.util.Collections;
import java.util.List;

public class FlowerDto {
    @SerializedName(value = "flower_id", alternate = {"id"})
    private int flower_id;
    private String name;
    private String category;
    private String color;
    @SerializedName(value = "unit_price", alternate = {"price"})
    private double unit_price;
    private String image_url;
    private String description;
    private int stock_quantity;
    private int stock;
    private int reorder_level;
    private int sold_count;
    @SerializedName(value = "avg_rating", alternate = {"rating"})
    private double avg_rating;
    private int review_count;
    private String created_at;
    private int supplier_id;
    private List<Integer> supplier_ids;
    @SerializedName("supplier_offers")
    private List<SupplierOfferDto> supplier_offers;
    private String supplier_name;
    private String supplier_city;
    private String supplier_code;
    private String approval_status;
    private String rejection_reason;
    private List<FlowerReviewDto> reviews;

    public int getFlowerId() { return flower_id; }
    public String getName() { return name != null ? name : "Flower"; }
    public String getCategory() { return category != null ? category : "General"; }
    public String getColor() { return color != null ? color : ""; }
    public double getUnitPrice() { return unit_price; }
    public String getImageUrl() { return image_url; }
    public String getDescription() { return description != null ? description : ""; }
    public int getStockQuantity() { return stock_quantity > 0 ? stock_quantity : (stock > 0 ? stock : 0); }
    public int getStock() { return getStockQuantity(); }
    public int getReorderLevel() { return reorder_level > 0 ? reorder_level : 30; }

    public int getSoldCount() { return sold_count; }
    public void setSoldCount(int sold_count) { this.sold_count = sold_count; }

    public double getAvgRating() { return (review_count > 0 && avg_rating > 0) ? avg_rating : 0.0; }
    public void setAvgRating(double avg_rating) { this.avg_rating = avg_rating; }

    public int getReviewCount() { return review_count; }
    public void setReviewCount(int review_count) { this.review_count = review_count; }

    public String getCreatedAt() { return created_at != null ? created_at : ""; }
    public void setCreatedAt(String created_at) { this.created_at = created_at; }

    public int getSupplierId() { return supplier_id; }
    public List<Integer> getSupplierIds() { return supplier_ids != null ? supplier_ids : Collections.emptyList(); }
    public List<SupplierOfferDto> getSupplierOffers() { return supplier_offers != null ? supplier_offers : Collections.emptyList(); }
    public String getSupplierName() { return supplier_name != null && !supplier_name.trim().isEmpty() ? supplier_name.trim() : "Petalio Partner Farm"; }
    public String getSupplierCity() { return supplier_city != null && !supplier_city.trim().isEmpty() ? supplier_city.trim() : "Sri Lanka"; }
    public String getSupplierCode() { return supplier_code != null ? supplier_code : ""; }
    public String getApprovalStatus() { return approval_status != null && !approval_status.trim().isEmpty() ? approval_status.trim().toUpperCase() : "APPROVED"; }
    public String getRejectionReason() { return rejection_reason != null ? rejection_reason : ""; }

    public List<FlowerReviewDto> getReviews() {
        return reviews != null ? reviews : Collections.emptyList();
    }

    public static class SupplierOfferDto {
        private int supplier_id;
        private String supplier_name;
        private String supplier_city;
        private double supply_price;
        private int supply_capacity;
        private String image_url;

        public int getSupplierId() { return supplier_id; }
        public String getSupplierName() { return supplier_name != null && !supplier_name.trim().isEmpty() ? supplier_name.trim() : "Petalio Partner Farm"; }
        public String getSupplierCity() { return supplier_city != null && !supplier_city.trim().isEmpty() ? supplier_city.trim() : "Sri Lanka"; }
        public double getSupplyPrice() { return supply_price; }
        public int getSupplyCapacity() { return supply_capacity; }
        public String getImageUrl() { return image_url != null ? image_url : ""; }
    }
}
