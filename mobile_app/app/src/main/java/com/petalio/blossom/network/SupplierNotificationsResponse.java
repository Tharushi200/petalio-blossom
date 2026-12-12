package com.petalio.blossom.network;

import java.util.List;

public class SupplierNotificationsResponse {
    private boolean success;
    private int count;
    private int new_requests_count;
    private int recent_activity_count;
    private List<SupplierNotificationDto> notifications;
    private List<SupplierNotificationDto> new_requests;
    private List<SupplierNotificationDto> recent_activity;

    public boolean isSuccess() { return success; }
    public int getCount() { return count; }
    public int getNewRequestsCount() { return new_requests_count; }
    public int getRecentActivityCount() { return recent_activity_count; }
    public List<SupplierNotificationDto> getNotifications() { return notifications; }
    public List<SupplierNotificationDto> getNewRequests() { return new_requests; }
    public List<SupplierNotificationDto> getRecentActivity() { return recent_activity; }
}
