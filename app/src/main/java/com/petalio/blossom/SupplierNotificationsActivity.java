package com.petalio.blossom;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.petalio.blossom.network.ApiClient;
import com.petalio.blossom.network.CommonResponse;
import com.petalio.blossom.network.SupplierNotificationDto;
import com.petalio.blossom.network.SupplierNotificationsResponse;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * D4. Supplier Estate Alerts & Activity Screen.
 * Dynamically scoped per logged-in supplier (user_id / supplier_id):
 *  - "New Requests": active/pending orders awaiting preparation or dispatch.
 *  - "Customer Reviews & Farm Alerts": customer ratings/reviews, ML forecasts, low-stock & estate alerts.
 *  - "Recent Activity & Dispatched History": dispatched/completed orders (read-only) & payouts.
 */
public class SupplierNotificationsActivity extends AppCompatActivity {

    private View btnBack;
    private View scrollAlertsContent;
    private ProgressBar pbLoading;
    private LinearLayout layoutEmpty, layoutEmptyNewRequests, layoutEmptyReviewsAlerts, layoutEmptyRecentActivity;
    private TextView tvEmpty, tvSubtitle;
    private TextView tvNewRequestsSectionBadge, tvReviewsAlertsSectionBadge, tvRecentActivitySectionBadge;
    private RecyclerView rvNewRequests, rvReviewsAndAlerts, rvRecentActivity;

    private SupplierNotificationsAdapter newRequestsAdapter;
    private SupplierNotificationsAdapter reviewsAlertsAdapter;
    private SupplierNotificationsAdapter recentActivityAdapter;
    private final List<SupplierNotificationDto> newRequestsList = new ArrayList<>();
    private final List<SupplierNotificationDto> reviewsAndAlertsList = new ArrayList<>();
    private final List<SupplierNotificationDto> recentActivityList = new ArrayList<>();
    private int currentSupplierId = -1;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_supplier_notifications);

        currentSupplierId = PetalioUserPrefs.getSupplierId(this);

        initViews();
        setupRecyclerViews();
        setupListeners();
        fetchLiveNotifications();
    }

    @Override
    protected void onResume() {
        super.onResume();
        fetchLiveNotifications();
    }

    private void initViews() {
        btnBack = findViewById(R.id.btnBackNotifications);
        scrollAlertsContent = findViewById(R.id.scrollAlertsContent);
        pbLoading = findViewById(R.id.pbSupplierNotificationsLoading);
        layoutEmpty = findViewById(R.id.layoutEmptySupplierNotifications);
        tvEmpty = findViewById(R.id.tvEmptySupplierNotifications);
        tvSubtitle = findViewById(R.id.tvNotificationsSubtitle);

        tvNewRequestsSectionBadge = findViewById(R.id.tvNewRequestsSectionBadge);
        tvReviewsAlertsSectionBadge = findViewById(R.id.tvReviewsAlertsSectionBadge);
        tvRecentActivitySectionBadge = findViewById(R.id.tvRecentActivitySectionBadge);
        layoutEmptyNewRequests = findViewById(R.id.layoutEmptyNewRequests);
        layoutEmptyReviewsAlerts = findViewById(R.id.layoutEmptyReviewsAlerts);
        layoutEmptyRecentActivity = findViewById(R.id.layoutEmptyRecentActivity);
        rvNewRequests = findViewById(R.id.rvSupplierNewRequests);
        rvReviewsAndAlerts = findViewById(R.id.rvSupplierReviewsAndAlerts);
        rvRecentActivity = findViewById(R.id.rvSupplierRecentActivity);
    }

    private void setupRecyclerViews() {
        if (rvNewRequests != null) {
            rvNewRequests.setLayoutManager(new LinearLayoutManager(this));
            rvNewRequests.setNestedScrollingEnabled(false);
            newRequestsAdapter = new SupplierNotificationsAdapter(newRequestsList, this::handleNotificationClick);
            rvNewRequests.setAdapter(newRequestsAdapter);
        }
        if (rvReviewsAndAlerts != null) {
            rvReviewsAndAlerts.setLayoutManager(new LinearLayoutManager(this));
            rvReviewsAndAlerts.setNestedScrollingEnabled(false);
            reviewsAlertsAdapter = new SupplierNotificationsAdapter(reviewsAndAlertsList, this::handleNotificationClick);
            rvReviewsAndAlerts.setAdapter(reviewsAlertsAdapter);
        }
        if (rvRecentActivity != null) {
            rvRecentActivity.setLayoutManager(new LinearLayoutManager(this));
            rvRecentActivity.setNestedScrollingEnabled(false);
            recentActivityAdapter = new SupplierNotificationsAdapter(recentActivityList, this::handleNotificationClick);
            rvRecentActivity.setAdapter(recentActivityAdapter);
        }
    }

    private void setupListeners() {
        AnimationUtilsHelper.applyPressScale(btnBack);
        btnBack.setOnClickListener(v -> supportFinishAfterTransition());
    }

    private static final String PREFS_SUPPLIER_NOTIFS = "PetalioSupplierNotifPrefs";

    private static String buildNotificationToken(SupplierNotificationDto item) {
        if (item == null) return "";
        return item.getId() + ":" + item.getType() + ":" + item.getStatus();
    }

    private static boolean isDynamicFeedItem(SupplierNotificationDto item) {
        if (item == null) return false;
        String id = item.getId();
        return id.startsWith("order-")
                || id.startsWith("dispatched-")
                || id.startsWith("stock-")
                || id.startsWith("payment-");
    }

    public static int countUnreadNotifications(Context context, int userId, List<SupplierNotificationDto> items) {
        if (context == null || userId <= 0 || items == null || items.isEmpty()) return 0;
        SharedPreferences prefs = context.getApplicationContext().getSharedPreferences(PREFS_SUPPLIER_NOTIFS, Context.MODE_PRIVATE);
        Set<String> seen = prefs.getStringSet("seen_tokens_" + userId, Collections.emptySet());
        int unread = 0;
        for (SupplierNotificationDto item : items) {
            if (item == null) continue;
            if (!isDynamicFeedItem(item) && item.getIsRead() == 1) {
                continue;
            }
            if (!seen.contains(buildNotificationToken(item))) {
                unread++;
            }
        }
        return unread;
    }

    public static void markNotificationsSeen(Context context, int userId, List<SupplierNotificationDto> items) {
        if (context == null || userId <= 0 || items == null) return;
        SharedPreferences prefs = context.getApplicationContext().getSharedPreferences(PREFS_SUPPLIER_NOTIFS, Context.MODE_PRIVATE);
        Set<String> existing = new HashSet<>(prefs.getStringSet("seen_tokens_" + userId, Collections.emptySet()));
        for (SupplierNotificationDto item : items) {
            if (item != null) {
                existing.add(buildNotificationToken(item));
            }
        }
        prefs.edit().putStringSet("seen_tokens_" + userId, existing).apply();
    }

    private void markAllReadOnBackend(int userId) {
        if (userId <= 0) return;
        ApiClient.getApiService(getApplicationContext())
                .markAllNotificationsRead(userId)
                .enqueue(new Callback<CommonResponse>() {
                    @Override
                    public void onResponse(@NonNull Call<CommonResponse> call, @NonNull Response<CommonResponse> response) {}
                    @Override
                    public void onFailure(@NonNull Call<CommonResponse> call, @NonNull Throwable t) {}
                });
    }

    private void fetchLiveNotifications() {
        int loggedInUserId = SessionManager.getInstance().getUserId(this);
        if (loggedInUserId <= 0) {
            loggedInUserId = PetalioUserPrefs.getUserId(this);
        }
        if (loggedInUserId <= 0) {
            loggedInUserId = PetalioUserPrefs.getSupplierId(this);
        }
        currentSupplierId = loggedInUserId;

        if (loggedInUserId <= 0) {
            if (pbLoading != null) pbLoading.setVisibility(View.GONE);
            newRequestsList.clear();
            reviewsAndAlertsList.clear();
            recentActivityList.clear();
            renderSections();
            return;
        }

        if (pbLoading != null && newRequestsList.isEmpty() && reviewsAndAlertsList.isEmpty() && recentActivityList.isEmpty()) {
            pbLoading.setVisibility(View.VISIBLE);
        }

        ApiClient.getApiService(getApplicationContext())
                .getNotificationsForUser(loggedInUserId)
                .enqueue(new Callback<SupplierNotificationsResponse>() {
                    @Override
                    public void onResponse(@NonNull Call<SupplierNotificationsResponse> call,
                                           @NonNull Response<SupplierNotificationsResponse> response) {
                        if (isFinishing() || isDestroyed()) return;
                        if (pbLoading != null) pbLoading.setVisibility(View.GONE);

                        if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                            List<SupplierNotificationDto> items = response.body().getNotifications();
                            newRequestsList.clear();
                            reviewsAndAlertsList.clear();
                            recentActivityList.clear();

                            if (items != null) {
                                List<SupplierNotificationDto> reviewItems = new ArrayList<>();
                                List<SupplierNotificationDto> otherAlertItems = new ArrayList<>();
                                for (SupplierNotificationDto item : items) {
                                    if (item == null) continue;
                                    String typeUpper = item.getType().toUpperCase();
                                    if (item.isActiveNewRequest()) {
                                        newRequestsList.add(item);
                                    } else if ("REVIEW".equals(typeUpper)) {
                                        reviewItems.add(item);
                                    } else if ("FORECAST".equals(typeUpper)
                                            || "LOW_STOCK".equals(typeUpper)
                                            || "APPROVAL".equals(typeUpper)
                                            || "PROCUREMENT".equals(typeUpper)) {
                                        otherAlertItems.add(item);
                                    } else {
                                        recentActivityList.add(item);
                                    }
                                }
                                reviewsAndAlertsList.addAll(reviewItems);
                                reviewsAndAlertsList.addAll(otherAlertItems);
                                markNotificationsSeen(SupplierNotificationsActivity.this, currentSupplierId, items);
                                markAllReadOnBackend(currentSupplierId);
                            }
                            renderSections();
                        } else {
                            renderSections();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<SupplierNotificationsResponse> call, @NonNull Throwable t) {
                        if (isFinishing() || isDestroyed()) return;
                        if (pbLoading != null) pbLoading.setVisibility(View.GONE);
                        renderSections();
                    }
                });
    }

    private void renderSections() {
        int newCount = newRequestsList.size();
        int alertCount = reviewsAndAlertsList.size();
        int recentCount = recentActivityList.size();
        int totalCount = newCount + alertCount + recentCount;

        if (tvSubtitle != null) {
            tvSubtitle.setText(newCount + " pending · " + alertCount + " alerts & reviews · " + recentCount + " history");
        }

        if (totalCount == 0) {
            if (scrollAlertsContent != null) scrollAlertsContent.setVisibility(View.GONE);
            if (layoutEmpty != null) layoutEmpty.setVisibility(View.VISIBLE);
            if (tvEmpty != null) tvEmpty.setText("No active estate alerts or order history yet.");
        } else {
            if (layoutEmpty != null) layoutEmpty.setVisibility(View.GONE);
            if (scrollAlertsContent != null) scrollAlertsContent.setVisibility(View.VISIBLE);
        }

        if (tvNewRequestsSectionBadge != null) {
            tvNewRequestsSectionBadge.setText(newCount + " Active");
        }
        if (layoutEmptyNewRequests != null) {
            layoutEmptyNewRequests.setVisibility(newCount == 0 ? View.VISIBLE : View.GONE);
        }
        if (rvNewRequests != null) {
            rvNewRequests.setVisibility(newCount == 0 ? View.GONE : View.VISIBLE);
        }
        if (newRequestsAdapter != null) {
            newRequestsAdapter.notifyDataSetChanged();
        }

        if (tvReviewsAlertsSectionBadge != null) {
            tvReviewsAlertsSectionBadge.setText(String.valueOf(alertCount));
        }
        if (layoutEmptyReviewsAlerts != null) {
            layoutEmptyReviewsAlerts.setVisibility(alertCount == 0 ? View.VISIBLE : View.GONE);
        }
        if (rvReviewsAndAlerts != null) {
            rvReviewsAndAlerts.setVisibility(alertCount == 0 ? View.GONE : View.VISIBLE);
        }
        if (reviewsAlertsAdapter != null) {
            reviewsAlertsAdapter.notifyDataSetChanged();
        }

        if (tvRecentActivitySectionBadge != null) {
            tvRecentActivitySectionBadge.setText(String.valueOf(recentCount));
        }
        if (layoutEmptyRecentActivity != null) {
            layoutEmptyRecentActivity.setVisibility(recentCount == 0 ? View.VISIBLE : View.GONE);
        }
        if (rvRecentActivity != null) {
            rvRecentActivity.setVisibility(recentCount == 0 ? View.GONE : View.VISIBLE);
        }
        if (recentActivityAdapter != null) {
            recentActivityAdapter.notifyDataSetChanged();
        }
    }

    private void handleNotificationClick(SupplierNotificationDto item) {
        if (item == null) return;
        String type = item.getType().toUpperCase();

        boolean isOrderCard = "ORDER_REQUEST".equals(type) || "ORDER_DISPATCHED".equals(type);
        if (isOrderCard && item.getOrderId() != null && item.getOrderId() > 0) {
            boolean readOnly = "ORDER_DISPATCHED".equals(type)
                    || item.isDispatched()
                    || item.isReadOnly()
                    || SupplierNotificationDto.isDispatchedOrTerminalStatus(item.getStatus());

            Intent intent = new Intent(this, OrderRequestDetailsActivity.class);
            intent.putExtra("order_id", String.valueOf(item.getOrderId()));
            intent.putExtra("order_number", item.getOrderNumber());
            intent.putExtra("items_summary", item.getItemsSummary());
            intent.putExtra("total_quantity", item.getTotalQuantity());
            intent.putExtra("total_amount", item.getTotalAmount());
            intent.putExtra("customer_name", item.getCustomerName());
            intent.putExtra("delivery_address", item.getDeliveryAddress());
            intent.putExtra("delivery_date", item.getDeliveryDate());
            intent.putExtra("status", item.getStatus());
            intent.putExtra("read_only", readOnly);
            startActivity(intent);
        } else if ("REVIEW".equals(type)) {
            Intent intent = new Intent(this, SupplierReviewDetailActivity.class);
            if (item.getReviewId() != null) {
                intent.putExtra("review_id", item.getReviewId());
            }
            if (item.getFlowerId() != null) {
                intent.putExtra("flower_id", item.getFlowerId());
            }
            intent.putExtra("flower_name", item.getFlowerName());
            intent.putExtra("order_code", item.getOrderNumber());
            intent.putExtra("customer_name", item.getCustomerName());
            intent.putExtra("rating", item.getRating());
            intent.putExtra("review_comment", item.getReviewComment());
            intent.putExtra("review_date", !item.getReviewDate().isEmpty() ? item.getReviewDate() : item.getCreatedAt());
            intent.putExtra("fallback_message", item.getMessage());
            startActivity(intent);
        } else if ("PAYMENT".equals(type) || "PAYOUT".equals(type)) {
            openSupplierMain(3); // Demand & Payments tab
        } else if ("FORECAST".equals(type)) {
            startActivity(new Intent(this, SupplierForecastsActivity.class));
        } else if ("LOW_STOCK".equals(type) || "OUT_OF_STOCK".equals(type)) {
            openSupplierMain(2); // Stock tab
        } else {
            openSupplierMain(1); // Orders tab fallback
        }
    }

    private void openSupplierMain(int tabIndex) {
        Intent intent = new Intent(this, SupplierMainActivity.class);
        intent.putExtra("target_tab", tabIndex);
        intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(intent);
        finish();
    }
}
