package com.petalio.blossom.network;

import java.util.Collections;
import java.util.List;

public class SuppliersResponse {
    private boolean success;
    private int count;
    private List<SupplierDto> suppliers;
    private String message;

    public boolean isSuccess() { return success; }
    public int getCount() { return count; }
    public List<SupplierDto> getSuppliers() { return suppliers != null ? suppliers : Collections.emptyList(); }
    public String getMessage() { return message; }
}
