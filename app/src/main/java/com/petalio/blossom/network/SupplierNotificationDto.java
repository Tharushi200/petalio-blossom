package com.petalio.blossom.network;

import com.google.gson.annotations.SerializedName;

public class SupplierNotificationDto {
    private String id;
    private String type;
    private String badge;
    private String title;
    @SerializedName("subtitle")
    private String subtitle;

    @SerializedName("message")
    private String message;

    @SerializedName("action_hint")
    private String actionHint;

    @SerializedName("order_id")
    private Integer orderId;

    @SerializedName(value = "order_number", alternate = {"order_code"})
    private String orderNumber;

    @SerializedName("items_summary")
    private String itemsSummary;

    @SerializedName("total_quantity")
    private int totalQuantity;

    @SerializedName("total_amount")
    private double totalAmount;

    @SerializedName("amount_formatted")
    private String amountFormatted;

    @SerializedName("customer_name")
    private String customerName;

    @SerializedName("delivery_address")
    private String deliveryAddress;

    @SerializedName("delivery_date")
    private String deliveryDate;

    private String status;

    @SerializedName("flower_id")
    private Integer flowerId;

    @SerializedName("flower_name")
    private String flowerName;

    @SerializedName("review_id")
    private Integer reviewId;

    @SerializedName("rating")
    private int rating;

    @SerializedName("review_comment")
    private String reviewComment;

    @SerializedName("review_date")
    private String reviewDate;

    @SerializedName("stock_quantity")
    private Integer stockQuantity;

    @SerializedName("reorder_level")
    private Integer reorderLevel;

    @SerializedName("payment_method")
    private String paymentMethod;

    @SerializedName("payment_date")
    private String paymentDate;

    @SerializedName("created_at")
    private String createdAt;

    private String section;

    @SerializedName("is_dispatched")
    private boolean isDispatched;

    @SerializedName("is_read_only")
    private boolean isReadOnly;

    @SerializedName("is_read")
    private int isRead;

    @SerializedName("notification_id")
    private Integer notificationId;

    public String getId() { return id != null ? id : ""; }
    public String getType() { return type != null ? type : ""; }
    public String getBadge() { return badge != null ? badge : ""; }
    public String getSection() { return section != null ? section : ""; }
    public boolean isDispatched() { return isDispatched; }
    public boolean isReadOnly() { return isReadOnly; }
    public int getIsRead() { return isRead; }
    public Integer getNotificationId() { return notificationId; }

    public static boolean isDispatchedOrTerminalStatus(String rawStatus) {
        if (rawStatus == null) return false;
        String upper = rawStatus.trim().toUpperCase();
        return upper.contains("DISPATCH")
                || upper.contains("SHIP")
                || upper.contains("DELIVER")
                || upper.contains("COMPLET")
                || upper.contains("CANCEL")
                || upper.contains("REJECT");
    }

    public boolean isActiveNewRequest() {
        if (isDispatched || isReadOnly || "ORDER_DISPATCHED".equalsIgnoreCase(getType())) {
            return false;
        }
        if ("RECENT_ACTIVITY".equalsIgnoreCase(getSection())) {
            return false;
        }
        if ("NEW_REQUESTS".equalsIgnoreCase(getSection())) {
            return !isDispatchedOrTerminalStatus(getStatus());
        }
        return "ORDER_REQUEST".equalsIgnoreCase(getType()) && !isDispatchedOrTerminalStatus(getStatus());
    }
    public String getTitle() { return title != null ? title : ""; }
    public String getSubtitle() {
        if (subtitle != null && !subtitle.isEmpty()) return subtitle;
        return message != null ? message : "";
    }
    public String getMessage() {
        if (message != null && !message.isEmpty()) return message;
        return subtitle != null ? subtitle : "";
    }
    public String getActionHint() { return actionHint != null ? actionHint : ""; }
    public Integer getOrderId() { return orderId; }
    public String getOrderNumber() { return orderNumber != null ? orderNumber : ""; }
    public String getItemsSummary() { return itemsSummary != null ? itemsSummary : ""; }
    public int getTotalQuantity() { return Math.max(0, totalQuantity); }
    public double getTotalAmount() { return totalAmount; }
    public String getAmountFormatted() { return amountFormatted != null ? amountFormatted : ""; }
    public String getCustomerName() { return customerName != null ? customerName : ""; }
    public String getDeliveryAddress() { return deliveryAddress != null ? deliveryAddress : ""; }
    public String getDeliveryDate() { return deliveryDate != null ? deliveryDate : ""; }
    public String getStatus() { return status != null ? status : ""; }
    public Integer getFlowerId() { return flowerId; }
    public String getFlowerName() { return flowerName != null ? flowerName : ""; }
    public Integer getReviewId() { return reviewId; }
    public int getRating() { return rating; }
    public String getReviewComment() { return reviewComment != null ? reviewComment : ""; }
    public String getReviewDate() { return reviewDate != null ? reviewDate : ""; }
    public Integer getStockQuantity() { return stockQuantity; }
    public Integer getReorderLevel() { return reorderLevel; }
    public String getPaymentMethod() { return paymentMethod != null ? paymentMethod : ""; }
    public String getPaymentDate() { return paymentDate != null ? paymentDate : ""; }
    public String getCreatedAt() { return createdAt != null ? createdAt : ""; }
}
