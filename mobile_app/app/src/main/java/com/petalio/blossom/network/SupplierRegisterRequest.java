package com.petalio.blossom.network;

public class SupplierRegisterRequest {
    private String farmName;
    private String contactPerson;
    private String password;
    private String phone;
    private String farmLocation;
    private String email;
    private String supplierId;
    private String role = "SUPPLIER";
    private String district;
    private String city;
    private String address;
    private Integer monthly_capacity;
    private String reg_payment_ref;
    private Double reg_payment_amount;

    public SupplierRegisterRequest(String farmName, String contactPerson, String password, String phone, String city, String address, String email, String supplierId, String regPaymentRef, Double regPaymentAmount) {
        this.farmName = farmName;
        this.contactPerson = contactPerson;
        this.password = password;
        this.phone = phone;
        this.farmLocation = city;
        this.city = city;
        this.district = city;
        this.address = address;
        this.email = email;
        this.supplierId = supplierId;
        this.role = "SUPPLIER";
        this.monthly_capacity = 0;
        this.reg_payment_ref = regPaymentRef;
        this.reg_payment_amount = regPaymentAmount;
    }

    public SupplierRegisterRequest(String farmName, String contactPerson, String password, String phone, String farmLocation, String email, String supplierId, String regPaymentRef, Double regPaymentAmount) {
        this(farmName, contactPerson, password, phone, farmLocation, farmLocation, email, supplierId, regPaymentRef, regPaymentAmount);
    }

    public SupplierRegisterRequest(String farmName, String contactPerson, String password, String phone, String farmLocation, String email, String supplierId) {
        this(farmName, contactPerson, password, phone, farmLocation, email, supplierId, null, 2500.0);
    }

    public SupplierRegisterRequest(String farmName, String contactPerson, String password, String phone, String farmLocation, String district, String address, Integer monthlyCapacity, String email, String supplierId) {
        this.farmName = farmName;
        this.contactPerson = contactPerson;
        this.password = password;
        this.phone = phone;
        this.farmLocation = farmLocation;
        this.district = district;
        this.address = address;
        this.monthly_capacity = monthlyCapacity;
        this.email = email;
        this.supplierId = supplierId;
        this.role = "SUPPLIER";
    }

    public String getFarmName() { return farmName; }
    public String getContactPerson() { return contactPerson; }
    public String getPhone() { return phone; }
    public String getFarmLocation() { return farmLocation; }
    public String getDistrict() { return district; }
    public String getAddress() { return address; }
    public Integer getMonthly_capacity() { return monthly_capacity; }
    public String getEmail() { return email; }
    public String getSupplierId() { return supplierId; }
    public String getRole() { return role; }
}
