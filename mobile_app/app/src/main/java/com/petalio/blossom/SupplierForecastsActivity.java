package com.petalio.blossom;

import android.app.AlertDialog;
import android.content.Intent;
import android.os.Bundle;
import android.text.InputType;
import android.view.View;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;

import com.petalio.blossom.network.ApiClient;
import com.petalio.blossom.network.CommonResponse;
import com.petalio.blossom.network.DemandForecastDto;
import com.petalio.blossom.network.SupplierDemandResponse;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * Dedicated screen showing all Seasonal & 30-Day Demand Forecasts vs Current Stock.
 */
public class SupplierForecastsActivity extends AppCompatActivity {

    private View btnBack;
    private TextView tvSubtitle;
    private ProgressBar pbLoading;
    private LinearLayout layoutItems;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_supplier_forecasts);

        btnBack = findViewById(R.id.btnBackForecasts);
        tvSubtitle = findViewById(R.id.tvForecastsSubtitle);
        pbLoading = findViewById(R.id.pbForecastsLoading);
        layoutItems = findViewById(R.id.layoutForecastItems);

        if (btnBack != null) {
            AnimationUtilsHelper.applyPressScale(btnBack);
            btnBack.setOnClickListener(v -> supportFinishAfterTransition());
        }

        fetchForecasts();
    }

    @Override
    protected void onResume() {
        super.onResume();
        fetchForecasts();
    }

    private int resolveSupplierId() {
        int supplierId = PetalioUserPrefs.getSupplierId(this);
        if (supplierId > 0) return supplierId;
        return PetalioUserPrefs.getUserId(this);
    }

    private void fetchForecasts() {
        int supplierId = resolveSupplierId();
        if (supplierId <= 0) return;
        if (pbLoading != null && layoutItems != null && layoutItems.getChildCount() <= 1) {
            pbLoading.setVisibility(View.VISIBLE);
        }

        ApiClient.getApiService(getApplicationContext())
                .getSupplierDemand(supplierId)
                .enqueue(new Callback<SupplierDemandResponse>() {
                    @Override
                    public void onResponse(@NonNull Call<SupplierDemandResponse> call, @NonNull Response<SupplierDemandResponse> response) {
                        if (isFinishing() || isDestroyed()) return;
                        if (pbLoading != null) pbLoading.setVisibility(View.GONE);

                        if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                            SupplierDemandResponse body = response.body();
                            List<DemandForecastDto> forecasts = body.getForecasts();
                            if (tvSubtitle != null && forecasts != null && !forecasts.isEmpty()) {
                                int shortfalls = SupplierDemandUiHelper.countForecastShortfalls(forecasts);
                                tvSubtitle.setText(forecasts.size() + " varieties tracked  •  " + shortfalls + (shortfalls == 1 ? " shortfall detected" : " shortfalls detected"));
                            }
                            SupplierDemandUiHelper.renderAllDemandForecasts(
                                    SupplierForecastsActivity.this,
                                    layoutItems,
                                    body.getTopDemanded(),
                                    forecasts,
                                    SupplierForecastsActivity.this::showQuickRestockDialog
                            );
                        } else {
                            Toast.makeText(SupplierForecastsActivity.this, "Unable to load seasonal forecasts.", Toast.LENGTH_SHORT).show();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<SupplierDemandResponse> call, @NonNull Throwable t) {
                        if (isFinishing() || isDestroyed()) return;
                        if (pbLoading != null) pbLoading.setVisibility(View.GONE);
                        Toast.makeText(SupplierForecastsActivity.this, "Network error loading forecasts.", Toast.LENGTH_SHORT).show();
                    }
                });
    }

    private void showQuickRestockDialog(int flowerId, String flowerName, int currentStock, int projectedDemand, int recommendedStock) {
        if (isFinishing() || isDestroyed()) return;
        int supplierId = resolveSupplierId();
        if (supplierId <= 0 || flowerId <= 0) {
            openStockTab();
            return;
        }

        int targetStock = Math.max(projectedDemand, recommendedStock);
        int prefillStock = Math.max(currentStock, targetStock);
        int shortfall = Math.max(0, targetStock - currentStock);

        LinearLayout content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        int padH = Math.round(20 * getResources().getDisplayMetrics().density);
        int padV = Math.round(12 * getResources().getDisplayMetrics().density);
        content.setPadding(padH, padV, padH, 0);

        TextView tvInfo = new TextView(this);
        tvInfo.setText(
                "Current stock: " + currentStock + " stems\n"
                        + "Expected sales: " + projectedDemand + " stems\n"
                        + "Recommended (+15% target): " + targetStock + " stems"
                        + (shortfall > 0 ? "\nShortfall to cover: +" + shortfall + " stems" : "\nStock covers the +15% forecast target.")
        );
        tvInfo.setTextSize(13f);
        content.addView(tvInfo);

        EditText etQty = new EditText(this);
        etQty.setInputType(InputType.TYPE_CLASS_NUMBER);
        etQty.setHint("New total stock (stems)");
        etQty.setText(String.valueOf(prefillStock));
        etQty.setSelection(etQty.getText().length());
        LinearLayout.LayoutParams etLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        );
        etLp.topMargin = Math.round(10 * getResources().getDisplayMetrics().density);
        etQty.setLayoutParams(etLp);
        content.addView(etQty);

        new AlertDialog.Builder(this)
                .setTitle("Update " + flowerName + " Stock")
                .setView(content)
                .setPositiveButton("Save Stock", (dialog, which) -> {
                    String raw = etQty.getText() != null ? etQty.getText().toString().trim() : "";
                    int newQty;
                    try {
                        newQty = Integer.parseInt(raw);
                    } catch (NumberFormatException e) {
                        Toast.makeText(this, "Enter a valid stem quantity.", Toast.LENGTH_SHORT).show();
                        return;
                    }
                    if (newQty < 0) {
                        Toast.makeText(this, "Stock quantity cannot be negative.", Toast.LENGTH_SHORT).show();
                        return;
                    }
                    submitForecastRestock(supplierId, flowerId, flowerName, newQty);
                })
                .setNeutralButton("Open Stock Tab", (dialog, which) -> openStockTab())
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void submitForecastRestock(int supplierId, int flowerId, String flowerName, int newQty) {
        if (pbLoading != null) pbLoading.setVisibility(View.VISIBLE);
        Map<String, Object> body = new HashMap<>();
        body.put("supply_capacity", newQty);
        body.put("stock_quantity", newQty);

        ApiClient.getApiService(getApplicationContext())
                .updateSupplierFlower(supplierId, flowerId, body)
                .enqueue(new Callback<CommonResponse>() {
                    @Override
                    public void onResponse(@NonNull Call<CommonResponse> call, @NonNull Response<CommonResponse> response) {
                        if (isFinishing() || isDestroyed()) return;
                        if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                            Toast.makeText(SupplierForecastsActivity.this, flowerName + " stock updated to " + newQty + " stems.", Toast.LENGTH_SHORT).show();
                            fetchForecasts();
                        } else {
                            if (pbLoading != null) pbLoading.setVisibility(View.GONE);
                            Toast.makeText(SupplierForecastsActivity.this, ApiClient.extractErrorMessage(response, "Unable to update stock."), Toast.LENGTH_SHORT).show();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<CommonResponse> call, @NonNull Throwable t) {
                        if (isFinishing() || isDestroyed()) return;
                        if (pbLoading != null) pbLoading.setVisibility(View.GONE);
                        Toast.makeText(SupplierForecastsActivity.this, "Network error updating stock.", Toast.LENGTH_SHORT).show();
                    }
                });
    }

    private void openStockTab() {
        Intent intent = new Intent(this, SupplierMainActivity.class);
        intent.putExtra("target_tab", 2);
        intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(intent);
        finish();
    }
}
