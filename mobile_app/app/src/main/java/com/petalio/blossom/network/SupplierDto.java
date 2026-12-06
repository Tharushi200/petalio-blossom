package com.petalio.blossom.network;

public class SupplierDto {
    private int supplier_id;
    private String supplier_name;
    private String supplier_code;
    private String city;
    private String address;
    private int flower_count;
    private int is_approved;

    public int getSupplierId() { return supplier_id; }
    public String getSupplierName() { return supplier_name != null && !supplier_name.trim().isEmpty() ? supplier_name.trim() : "Partner Farm"; }
    public String getSupplierCode() { return supplier_code != null ? supplier_code : ""; }
    public String getCity() { return city != null && !city.trim().isEmpty() ? city.trim() : "Sri Lanka"; }
    public String getAddress() { return address != null ? address : ""; }
    public int getFlowerCount() { return flower_count; }
    public boolean isApproved() { return is_approved == 1; }
}
