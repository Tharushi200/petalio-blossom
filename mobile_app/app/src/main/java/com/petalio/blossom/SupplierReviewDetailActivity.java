package com.petalio.blossom;

import android.os.Bundle;
import android.view.View;
import android.widget.ImageView;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;

import com.petalio.blossom.network.ApiClient;
import com.petalio.blossom.network.FlowerReviewDto;
import com.petalio.blossom.network.SingleFlowerResponse;

import java.util.List;
import java.util.Locale;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * Dedicated Supplier Review Detail screen opened when tapping a Customer Review notification.
 * Shows Customer Name, Flower Name, Order Code, Star Rating, Review Comment, and Date.
 */
public class SupplierReviewDetailActivity extends AppCompatActivity {

    private ImageView ivReviewFlower;
    private TextView tvReviewFlowerName, tvReviewOrderCode, tvReviewStars, tvReviewScore;
    private TextView tvReviewCustomerName, tvReviewDate, tvReviewComment;

    private int reviewId = 0;
    private int flowerId = 0;
    private String flowerName = "";
    private String orderCode = "";
    private String customerName = "";
    private int rating = 5;
    private String reviewComment = "";
    private String reviewDate = "";
    private String fallbackMessage = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_supplier_review_detail);

        initViews();
        loadIntentExtras();
        bindReviewData();
        refreshFromBackendIfNeeded();
    }

    private void initViews() {
        View btnBack = findViewById(R.id.btnBackReviewDetail);
        View btnClose = findViewById(R.id.btnCloseReviewDetail);
        ivReviewFlower = findViewById(R.id.ivReviewFlower);
        tvReviewFlowerName = findViewById(R.id.tvReviewFlowerName);
        tvReviewOrderCode = findViewById(R.id.tvReviewOrderCode);
        tvReviewStars = findViewById(R.id.tvReviewStars);
        tvReviewScore = findViewById(R.id.tvReviewScore);
        tvReviewCustomerName = findViewById(R.id.tvReviewCustomerName);
        tvReviewDate = findViewById(R.id.tvReviewDate);
        tvReviewComment = findViewById(R.id.tvReviewComment);

        if (btnBack != null) {
            AnimationUtilsHelper.applyPressScale(btnBack);
            btnBack.setOnClickListener(v -> supportFinishAfterTransition());
        }
        if (btnClose != null) {
            AnimationUtilsHelper.applyPressScale(btnClose);
            btnClose.setOnClickListener(v -> supportFinishAfterTransition());
        }
    }

    private void loadIntentExtras() {
        reviewId = getIntent().getIntExtra("review_id", 0);
        flowerId = getIntent().getIntExtra("flower_id", 0);
        flowerName = safe(getIntent().getStringExtra("flower_name"));
        orderCode = safe(getIntent().getStringExtra("order_code"));
        customerName = safe(getIntent().getStringExtra("customer_name"));
        rating = getIntent().getIntExtra("rating", 0);
        reviewComment = safe(getIntent().getStringExtra("review_comment"));
        reviewDate = safe(getIntent().getStringExtra("review_date"));
        fallbackMessage = safe(getIntent().getStringExtra("fallback_message"));
    }

    private void bindReviewData() {
        String displayFlower = !flowerName.isEmpty() ? flowerName : "Flower Order";
        tvReviewFlowerName.setText(displayFlower);
        ivReviewFlower.setImageResource(FlowerImageHelper.getDrawableForFlower(displayFlower));

        if (!orderCode.isEmpty()) {
            String cleanCode = orderCode.startsWith("#") ? orderCode : ("#" + orderCode);
            tvReviewOrderCode.setText("Order " + cleanCode);
            tvReviewOrderCode.setVisibility(View.VISIBLE);
        } else {
            tvReviewOrderCode.setVisibility(View.GONE);
        }

        int clampedRating = Math.max(1, Math.min(5, rating > 0 ? rating : 5));
        StringBuilder stars = new StringBuilder();
        for (int i = 0; i < 5; i++) {
            stars.append(i < clampedRating ? "★" : "☆");
        }
        tvReviewStars.setText(stars.toString());
        tvReviewScore.setText(String.format(Locale.US, "%d.0 / 5", clampedRating));

        tvReviewCustomerName.setText(!customerName.isEmpty() ? customerName : "Verified Customer");
        tvReviewDate.setText(formatReviewDate(reviewDate));

        if (!reviewComment.isEmpty()) {
            tvReviewComment.setText("\"" + reviewComment + "\"");
        } else if (!fallbackMessage.isEmpty()) {
            tvReviewComment.setText(fallbackMessage);
        } else {
            tvReviewComment.setText("Customer rated this delivery " + clampedRating + " out of 5 stars.");
        }
    }

    private void refreshFromBackendIfNeeded() {
        if (flowerId <= 0) return;
        ApiClient.getApiService(getApplicationContext())
                .getFlowerById(flowerId)
                .enqueue(new Callback<SingleFlowerResponse>() {
                    @Override
                    public void onResponse(@NonNull Call<SingleFlowerResponse> call, @NonNull Response<SingleFlowerResponse> response) {
                        if (isFinishing() || isDestroyed()) return;
                        if (response.isSuccessful() && response.body() != null) {
                            if (flowerName.isEmpty() && response.body().getFlower() != null) {
                                flowerName = response.body().getFlower().getName();
                            }
                            List<FlowerReviewDto> reviews = response.body().getReviews();
                            if (reviews != null && !reviews.isEmpty()) {
                                FlowerReviewDto matched = null;
                                for (FlowerReviewDto r : reviews) {
                                    if (reviewId > 0 && r.getReviewId() == reviewId) {
                                        matched = r;
                                        break;
                                    }
                                }
                                if (matched == null && !customerName.isEmpty()) {
                                    for (FlowerReviewDto r : reviews) {
                                        if (r.getReviewerName().equalsIgnoreCase(customerName)) {
                                            matched = r;
                                            break;
                                        }
                                    }
                                }
                                if (matched == null && reviewComment.isEmpty()) {
                                    matched = reviews.get(0);
                                }
                                if (matched != null) {
                                    if (!matched.getReviewerName().isEmpty()) customerName = matched.getReviewerName();
                                    if (matched.getRating() > 0) rating = matched.getRating();
                                    if (!matched.getComment().isEmpty()) reviewComment = matched.getComment();
                                    if (!matched.getCreatedAt().isEmpty()) reviewDate = matched.getCreatedAt();
                                }
                            }
                            bindReviewData();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<SingleFlowerResponse> call, @NonNull Throwable t) {}
                });
    }

    private String formatReviewDate(String raw) {
        if (raw == null || raw.trim().isEmpty()) return "Recent";
        try {
            String clean = raw.trim().replace("Z", "");
            if (clean.contains("T")) clean = clean.split("T")[0];
            if (clean.contains(" ")) clean = clean.split(" ")[0];
            String[] ymd = clean.split("-");
            if (ymd.length == 3) {
                int month = Integer.parseInt(ymd[1]);
                String[] months = {"Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"};
                return ymd[2] + " " + months[Math.max(0, Math.min(11, month - 1))] + " " + ymd[0];
            }
        } catch (Exception ignored) {}
        return raw;
    }

    private String safe(String s) {
        return s != null ? s.trim() : "";
    }
}
