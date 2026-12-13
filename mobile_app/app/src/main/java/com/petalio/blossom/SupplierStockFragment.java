package com.petalio.blossom;

import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.Fragment;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.petalio.blossom.network.ApiClient;
import com.petalio.blossom.network.CommonResponse;
import com.petalio.blossom.network.FlowerDto;
import com.petalio.blossom.network.FlowersResponse;
import com.petalio.blossom.network.StockUpdateRequest;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * SupplierStockFragment: Real-time supplier varieties CRUD (list, price/stock bulk & single edit,
 * image add/update/remove via Gallery/Camera/URL, and delete) synced 100% with MySQL.
 */
public class SupplierStockFragment extends Fragment {

    private RecyclerView rvStock;
    private ProgressBar pbLoading;
    private LinearLayout layoutEmpty, bottomSaveStockBar;
    private Button btnAddFlowerType, btnSaveStockUpdates;

    private SupplierStockAdapter adapter;
    private final List<FlowerDto> flowerList = new ArrayList<>();
    private final Map<Integer, Integer> editedStockMap = new HashMap<>();
    private final Map<Integer, Double> editedPriceMap = new HashMap<>();
    private final java.util.Set<Integer> invalidQtyIds = new java.util.HashSet<>();
    private final java.util.Set<Integer> invalidPriceIds = new java.util.HashSet<>();

    private FlowerDto pendingPhotoFlower = null;

    private final ActivityResultLauncher<String> pickGalleryLauncher = registerForActivityResult(
            new ActivityResultContracts.GetContent(),
            uri -> {
                if (uri != null && pendingPhotoFlower != null) {
                    uploadSelectedUriForFlower(pendingPhotoFlower, uri);
                }
            }
    );

    private final ActivityResultLauncher<Void> takePhotoLauncher = registerForActivityResult(
            new ActivityResultContracts.TakePicturePreview(),
            bitmap -> {
                if (bitmap != null && pendingPhotoFlower != null) {
                    uploadCapturedBitmapForFlower(pendingPhotoFlower, bitmap);
                }
            }
    );

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.fragment_supplier_stock, container, false);

        initViews(view);
        setupRecyclerView();
        setupListeners();
        fetchLiveFlowers();

        return view;
    }

    @Override
    public void onResume() {
        super.onResume();
        fetchLiveFlowers();
    }

    private void initViews(View v) {
        rvStock = v.findViewById(R.id.rvSupplierStock);
        pbLoading = v.findViewById(R.id.pbStockLoading);
        layoutEmpty = v.findViewById(R.id.layoutEmptyStock);
        bottomSaveStockBar = v.findViewById(R.id.bottomSaveStockBar);
        btnAddFlowerType = v.findViewById(R.id.btnAddFlowerType);
        btnSaveStockUpdates = v.findViewById(R.id.btnSaveStockUpdates);
    }

    private void setupRecyclerView() {
        if (getContext() == null || rvStock == null) return;
        rvStock.setLayoutManager(new LinearLayoutManager(requireContext()));
        rvStock.setHasFixedSize(false);
        adapter = new SupplierStockAdapter(flowerList);
        rvStock.setAdapter(adapter);
    }

    private void setupListeners() {
        AnimationUtilsHelper.applyPressScale(btnAddFlowerType);
        AnimationUtilsHelper.applyPressScale(btnSaveStockUpdates);

        btnAddFlowerType.setOnClickListener(v -> {
            Intent intent = new Intent(requireActivity(), DeclareFlowersActivity.class);
            startActivity(intent);
        });

        btnSaveStockUpdates.setOnClickListener(v -> saveBulkStockUpdates());
    }

    private int resolveSupplierId() {
        if (getContext() == null) return -1;
        int supplierId = PetalioUserPrefs.getSupplierId(requireContext());
        if (supplierId <= 0) {
            supplierId = SessionManager.getInstance().getSupplierId(requireContext());
        }
        if (supplierId <= 0) {
            supplierId = PetalioUserPrefs.getUserId(requireContext());
        }
        return supplierId;
    }

    private void fetchLiveFlowers() {
        if (getContext() == null) return;
        int supplierId = resolveSupplierId();
        if (supplierId <= 0) {
            if (pbLoading != null) pbLoading.setVisibility(View.GONE);
            flowerList.clear();
            editedStockMap.clear();
            editedPriceMap.clear();
            invalidQtyIds.clear();
            invalidPriceIds.clear();
            if (layoutEmpty != null) layoutEmpty.setVisibility(View.VISIBLE);
            if (rvStock != null) rvStock.setVisibility(View.GONE);
            if (bottomSaveStockBar != null) bottomSaveStockBar.setVisibility(View.GONE);
            if (adapter != null) adapter.notifyDataSetChanged();
            return;
        }
        if (pbLoading != null) {
            pbLoading.setVisibility(View.VISIBLE);
        }

        ApiClient.getApiService(requireContext())
                .getSupplierFlowers(supplierId)
                .enqueue(new Callback<FlowersResponse>() {
                    @Override
                    public void onResponse(@NonNull Call<FlowersResponse> call, @NonNull Response<FlowersResponse> response) {
                        if (!isAdded() || getContext() == null) return;
                        if (pbLoading != null) pbLoading.setVisibility(View.GONE);

                        if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                            List<FlowerDto> flowers = response.body().getFlowers();
                            flowerList.clear();
                            editedStockMap.clear();
                            editedPriceMap.clear();
                            invalidQtyIds.clear();
                            invalidPriceIds.clear();
                            if (flowers != null && !flowers.isEmpty()) {
                                flowerList.addAll(flowers);
                                for (FlowerDto f : flowers) {
                                    editedStockMap.put(f.getFlowerId(), f.getStockQuantity());
                                    editedPriceMap.put(f.getFlowerId(), f.getUnitPrice());
                                }
                                if (layoutEmpty != null) layoutEmpty.setVisibility(View.GONE);
                                if (rvStock != null) rvStock.setVisibility(View.VISIBLE);
                                if (bottomSaveStockBar != null) bottomSaveStockBar.setVisibility(View.VISIBLE);
                            } else {
                                if (layoutEmpty != null) layoutEmpty.setVisibility(View.VISIBLE);
                                if (rvStock != null) rvStock.setVisibility(View.GONE);
                                if (bottomSaveStockBar != null) bottomSaveStockBar.setVisibility(View.GONE);
                            }
                            if (adapter != null) adapter.notifyDataSetChanged();
                            if (rvStock != null) rvStock.requestLayout();
                        } else {
                            if (flowerList.isEmpty() && layoutEmpty != null) {
                                layoutEmpty.setVisibility(View.VISIBLE);
                            }
                            if (flowerList.isEmpty() && bottomSaveStockBar != null) {
                                bottomSaveStockBar.setVisibility(View.GONE);
                            }
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<FlowersResponse> call, @NonNull Throwable t) {
                        if (!isAdded() || getContext() == null) return;
                        if (pbLoading != null) pbLoading.setVisibility(View.GONE);
                        if (flowerList.isEmpty() && layoutEmpty != null) {
                            layoutEmpty.setVisibility(View.VISIBLE);
                        }
                        if (flowerList.isEmpty() && bottomSaveStockBar != null) {
                            bottomSaveStockBar.setVisibility(View.GONE);
                        }
                    }
                });
    }

    private void saveBulkStockUpdates() {
        if (getContext() == null || flowerList.isEmpty()) {
            Toast.makeText(getContext(), "No flowers available to update.", Toast.LENGTH_SHORT).show();
            return;
        }

        if (!invalidQtyIds.isEmpty()) {
            Toast.makeText(getContext(), "Please enter a valid quantity (0 or more) for all flowers.", Toast.LENGTH_SHORT).show();
            return;
        }
        if (!invalidPriceIds.isEmpty()) {
            Toast.makeText(getContext(), "Please enter a valid supply price (> 0) for all flowers.", Toast.LENGTH_SHORT).show();
            return;
        }

        int supplierId = resolveSupplierId();
        if (supplierId <= 0) {
            Toast.makeText(getContext(), "Supplier session not found. Please log in again.", Toast.LENGTH_SHORT).show();
            return;
        }

        List<StockUpdateRequest> updateList = new ArrayList<>();
        for (FlowerDto f : flowerList) {
            int currentQty = editedStockMap.containsKey(f.getFlowerId()) ? editedStockMap.get(f.getFlowerId()) : f.getStockQuantity();
            double currentPrice = editedPriceMap.containsKey(f.getFlowerId()) ? editedPriceMap.get(f.getFlowerId()) : f.getUnitPrice();
            if (currentQty < 0) {
                Toast.makeText(getContext(), "Stock quantity cannot be negative.", Toast.LENGTH_SHORT).show();
                return;
            }
            if (currentPrice <= 0) {
                Toast.makeText(getContext(), "Supply price must be greater than zero.", Toast.LENGTH_SHORT).show();
                return;
            }
            updateList.add(new StockUpdateRequest(f.getFlowerId(), currentQty, supplierId, currentPrice));
        }

        btnSaveStockUpdates.setEnabled(false);
        Toast.makeText(requireContext(), "Saving " + updateList.size() + " stock updates...", Toast.LENGTH_SHORT).show();

        ApiClient.getApiService(requireContext())
                .bulkUpdateStock(updateList)
                .enqueue(new Callback<CommonResponse>() {
                    @Override
                    public void onResponse(@NonNull Call<CommonResponse> call, @NonNull Response<CommonResponse> response) {
                        if (!isAdded() || getContext() == null) return;
                        btnSaveStockUpdates.setEnabled(true);
                        if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                            Toast.makeText(requireContext(), "Live stock & pricing updated in MySQL!", Toast.LENGTH_LONG).show();
                            fetchLiveFlowers();
                        } else {
                            String msg = (response.body() != null && response.body().getMessage() != null && !response.body().getMessage().trim().isEmpty())
                                    ? response.body().getMessage()
                                    : ApiClient.extractErrorMessage(response, "Failed to save stock updates.");
                            Toast.makeText(requireContext(), msg, Toast.LENGTH_SHORT).show();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<CommonResponse> call, @NonNull Throwable t) {
                        if (!isAdded() || getContext() == null) return;
                        btnSaveStockUpdates.setEnabled(true);
                        Toast.makeText(requireContext(), "Network error: Unable to update stock right now.", Toast.LENGTH_SHORT).show();
                    }
                });
    }

    private void showPhotoOptionsDialog(FlowerDto flower) {
        if (!isAdded() || getContext() == null || flower == null) return;
        String[] options = {
                "Choose from Gallery",
                "Take Photo with Camera",
                "Paste Image URL",
                "Remove Custom Image"
        };
        new AlertDialog.Builder(requireContext())
                .setTitle("Photo for " + flower.getName())
                .setItems(options, (dialog, which) -> {
                    if (which == 0) {
                        pendingPhotoFlower = flower;
                        pickGalleryLauncher.launch("image/*");
                    } else if (which == 1) {
                        pendingPhotoFlower = flower;
                        takePhotoLauncher.launch(null);
                    } else if (which == 2) {
                        showImageUrlDialog(flower);
                    } else if (which == 3) {
                        Map<String, Object> body = new HashMap<>();
                        body.put("remove_image", true);
                        callUpdateSupplierFlower(flower, body, "Custom photo removed for " + flower.getName());
                    }
                })
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void showImageUrlDialog(FlowerDto flower) {
        if (!isAdded() || getContext() == null || flower == null) return;
        int dp20 = (int) (20 * getResources().getDisplayMetrics().density);
        int dp12 = (int) (12 * getResources().getDisplayMetrics().density);
        LinearLayout container = new LinearLayout(requireContext());
        container.setOrientation(LinearLayout.VERTICAL);
        container.setPadding(dp20, dp12, dp20, 0);

        EditText etUrl = new EditText(requireContext());
        etUrl.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        etUrl.setHint("https://... or /images/uploads/...");
        if (flower.getImageUrl() != null) {
            etUrl.setText(flower.getImageUrl());
            etUrl.setSelection(etUrl.getText().length());
        }
        container.addView(etUrl);

        new AlertDialog.Builder(requireContext())
                .setTitle("Image URL for " + flower.getName())
                .setView(container)
                .setPositiveButton("Save URL", (dialog, which) -> {
                    String url = etUrl.getText() != null ? etUrl.getText().toString().trim() : "";
                    if (url.isEmpty()) {
                        Toast.makeText(requireContext(), "Enter an image URL or choose Remove Custom Image", Toast.LENGTH_SHORT).show();
                        return;
                    }
                    Map<String, Object> body = new HashMap<>();
                    body.put("image_url", url);
                    callUpdateSupplierFlower(flower, body, "Updated photo URL for " + flower.getName());
                })
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void uploadSelectedUriForFlower(FlowerDto flower, Uri uri) {
        if (!isAdded() || getContext() == null) return;
        String encoded = FlowerImageHelper.uriToBase64Jpeg(requireContext(), uri);
        pendingPhotoFlower = null;
        if (encoded == null) {
            Toast.makeText(requireContext(), "Failed to read selected photo", Toast.LENGTH_SHORT).show();
            return;
        }
        Toast.makeText(requireContext(), "Uploading photo for " + flower.getName() + "...", Toast.LENGTH_SHORT).show();
        Map<String, Object> body = new HashMap<>();
        body.put("image_base64", encoded);
        callUpdateSupplierFlower(flower, body, "Photo updated for " + flower.getName());
    }

    private void uploadCapturedBitmapForFlower(FlowerDto flower, Bitmap bitmap) {
        if (!isAdded() || getContext() == null) return;
        String encoded = FlowerImageHelper.bitmapToBase64Jpeg(bitmap);
        pendingPhotoFlower = null;
        if (encoded == null) {
            Toast.makeText(requireContext(), "Failed to process captured photo", Toast.LENGTH_SHORT).show();
            return;
        }
        Toast.makeText(requireContext(), "Uploading camera photo for " + flower.getName() + "...", Toast.LENGTH_SHORT).show();
        Map<String, Object> body = new HashMap<>();
        body.put("image_base64", encoded);
        callUpdateSupplierFlower(flower, body, "Photo updated for " + flower.getName());
    }

    private void showEditVarietyDialog(FlowerDto flower) {
        if (!isAdded() || getContext() == null || flower == null) return;

        int dp20 = (int) (20 * getResources().getDisplayMetrics().density);
        int dp12 = (int) (12 * getResources().getDisplayMetrics().density);
        LinearLayout container = new LinearLayout(requireContext());
        container.setOrientation(LinearLayout.VERTICAL);
        container.setPadding(dp20, dp12, dp20, 0);

        TextView lblStock = new TextView(requireContext());
        lblStock.setText("Live Stock Capacity (stems)");
        lblStock.setTextSize(12);
        container.addView(lblStock);

        EditText etStock = new EditText(requireContext());
        etStock.setInputType(InputType.TYPE_CLASS_NUMBER);
        int curQty = editedStockMap.containsKey(flower.getFlowerId()) ? editedStockMap.get(flower.getFlowerId()) : flower.getStockQuantity();
        etStock.setText(String.valueOf(curQty));
        etStock.setSelection(etStock.getText().length());
        container.addView(etStock);

        TextView lblPrice = new TextView(requireContext());
        lblPrice.setText("Supply Price (Rs. / stem)");
        lblPrice.setTextSize(12);
        lblPrice.setPadding(0, dp12, 0, 0);
        container.addView(lblPrice);

        EditText etPrice = new EditText(requireContext());
        etPrice.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        double curPrice = editedPriceMap.containsKey(flower.getFlowerId()) ? editedPriceMap.get(flower.getFlowerId()) : flower.getUnitPrice();
        if (curPrice > 0) {
            etPrice.setText(formatPriceText(curPrice));
            etPrice.setSelection(etPrice.getText().length());
        }
        container.addView(etPrice);

        TextView lblImg = new TextView(requireContext());
        lblImg.setText("Image URL (optional — or tap Photo button to pick/upload)");
        lblImg.setTextSize(12);
        lblImg.setPadding(0, dp12, 0, 0);
        container.addView(lblImg);

        EditText etImg = new EditText(requireContext());
        etImg.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        if (flower.getImageUrl() != null) {
            etImg.setText(flower.getImageUrl());
        }
        container.addView(etImg);

        new AlertDialog.Builder(requireContext())
                .setTitle("Edit " + flower.getName())
                .setView(container)
                .setPositiveButton("Save", (dialog, which) -> {
                    String qtyRaw = etStock.getText() != null ? etStock.getText().toString().trim() : "";
                    String priceRaw = etPrice.getText() != null ? etPrice.getText().toString().trim() : "";
                    String imgRaw = etImg.getText() != null ? etImg.getText().toString().trim() : "";

                    int newQty;
                    try {
                        newQty = Integer.parseInt(qtyRaw);
                        if (newQty < 0) throw new NumberFormatException();
                    } catch (NumberFormatException e) {
                        Toast.makeText(requireContext(), "Enter a valid stock quantity (0 or more)", Toast.LENGTH_SHORT).show();
                        return;
                    }

                    double newPrice;
                    try {
                        newPrice = Double.parseDouble(priceRaw);
                        if (newPrice <= 0) throw new NumberFormatException();
                    } catch (NumberFormatException e) {
                        Toast.makeText(requireContext(), "Enter a valid positive supply price", Toast.LENGTH_SHORT).show();
                        return;
                    }

                    Map<String, Object> body = new HashMap<>();
                    body.put("stock_quantity", newQty);
                    body.put("supply_price", newPrice);
                    if (!TextUtils.equals(imgRaw, flower.getImageUrl() != null ? flower.getImageUrl().trim() : "")) {
                        if (imgRaw.isEmpty()) {
                            body.put("remove_image", true);
                        } else {
                            body.put("image_url", imgRaw);
                        }
                    }
                    callUpdateSupplierFlower(flower, body, flower.getName() + " updated (" + newQty + " stems · Rs. " + (int) Math.round(newPrice) + ")");
                })
                .setNeutralButton("Change Photo", (dialog, which) -> showPhotoOptionsDialog(flower))
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void confirmDeleteVariety(FlowerDto flower) {
        if (!isAdded() || getContext() == null || flower == null) return;
        int supplierId = resolveSupplierId();
        if (supplierId <= 0) {
            Toast.makeText(requireContext(), "Supplier session not found.", Toast.LENGTH_SHORT).show();
            return;
        }

        new AlertDialog.Builder(requireContext())
                .setTitle("Delete " + flower.getName() + "?")
                .setMessage("Remove " + flower.getName() + " from your declared stock list? This updates MySQL immediately.")
                .setPositiveButton("Delete", (dialog, which) -> {
                    if (pbLoading != null) pbLoading.setVisibility(View.VISIBLE);
                    ApiClient.getApiService(requireContext())
                            .deleteSupplierFlower(supplierId, flower.getFlowerId())
                            .enqueue(new Callback<CommonResponse>() {
                                @Override
                                public void onResponse(@NonNull Call<CommonResponse> call, @NonNull Response<CommonResponse> response) {
                                    if (!isAdded() || getContext() == null) return;
                                    if (pbLoading != null) pbLoading.setVisibility(View.GONE);
                                    if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                                        FlowerImageHelper.clearImageCache();
                                        BrowseFragment.clearCache();
                                        Toast.makeText(requireContext(), flower.getName() + " removed", Toast.LENGTH_SHORT).show();
                                        fetchLiveFlowers();
                                    } else {
                                        Toast.makeText(requireContext(), ApiClient.extractErrorMessage(response, "Unable to delete variety"), Toast.LENGTH_SHORT).show();
                                    }
                                }

                                @Override
                                public void onFailure(@NonNull Call<CommonResponse> call, @NonNull Throwable t) {
                                    if (!isAdded() || getContext() == null) return;
                                    if (pbLoading != null) pbLoading.setVisibility(View.GONE);
                                    Toast.makeText(requireContext(), "Network error while deleting variety", Toast.LENGTH_SHORT).show();
                                }
                            });
                })
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void callUpdateSupplierFlower(FlowerDto flower, Map<String, Object> body, String successMessage) {
        if (!isAdded() || getContext() == null || flower == null) return;
        int supplierId = resolveSupplierId();
        if (supplierId <= 0) {
            Toast.makeText(requireContext(), "Supplier session not found.", Toast.LENGTH_SHORT).show();
            return;
        }
        if (pbLoading != null) pbLoading.setVisibility(View.VISIBLE);

        ApiClient.getApiService(requireContext())
                .updateSupplierFlower(supplierId, flower.getFlowerId(), body)
                .enqueue(new Callback<CommonResponse>() {
                    @Override
                    public void onResponse(@NonNull Call<CommonResponse> call, @NonNull Response<CommonResponse> response) {
                        if (!isAdded() || getContext() == null) return;
                        if (pbLoading != null) pbLoading.setVisibility(View.GONE);
                        if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                            FlowerImageHelper.clearImageCache();
                            BrowseFragment.clearCache();
                            Toast.makeText(requireContext(), successMessage, Toast.LENGTH_SHORT).show();
                            fetchLiveFlowers();
                        } else {
                            Toast.makeText(requireContext(), ApiClient.extractErrorMessage(response, "Failed to update variety"), Toast.LENGTH_SHORT).show();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<CommonResponse> call, @NonNull Throwable t) {
                        if (!isAdded() || getContext() == null) return;
                        if (pbLoading != null) pbLoading.setVisibility(View.GONE);
                        Toast.makeText(requireContext(), "Network error while updating variety", Toast.LENGTH_SHORT).show();
                    }
                });
    }

    private static String formatPriceText(double price) {
        if (price <= 0) return "";
        if (Math.abs(price - Math.rint(price)) < 0.001) {
            return String.valueOf((long) Math.rint(price));
        }
        return String.format(Locale.US, "%.2f", price);
    }

    /**
     * Inner Adapter for Live Stock Management
     */
    private class SupplierStockAdapter extends RecyclerView.Adapter<SupplierStockAdapter.StockViewHolder> {

        private final List<FlowerDto> items;

        public SupplierStockAdapter(List<FlowerDto> items) {
            this.items = items;
        }

        @NonNull
        @Override
        public StockViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            View view = LayoutInflater.from(parent.getContext()).inflate(R.layout.item_supplier_stock_card, parent, false);
            return new StockViewHolder(view);
        }

        @Override
        public void onBindViewHolder(StockViewHolder holder, int position) {
            FlowerDto flower = items.get(position);

            holder.tvName.setText(flower.getName());

            int currentQty = editedStockMap.containsKey(flower.getFlowerId()) ? editedStockMap.get(flower.getFlowerId()) : flower.getStockQuantity();
            double currentPrice = editedPriceMap.containsKey(flower.getFlowerId()) ? editedPriceMap.get(flower.getFlowerId()) : flower.getUnitPrice();
            holder.tvCategory.setText(formatCategoryLine(flower, currentPrice));

            if (holder.textWatcher != null) {
                holder.etQuantity.removeTextChangedListener(holder.textWatcher);
            }
            holder.etQuantity.setError(null);
            holder.etQuantity.setText(String.valueOf(currentQty));

            holder.textWatcher = new TextWatcher() {
                @Override
                public void beforeTextChanged(CharSequence s, int start, int count, int after) {}

                @Override
                public void onTextChanged(CharSequence s, int start, int before, int count) {}

                @Override
                public void afterTextChanged(Editable s) {
                    String raw = s != null ? s.toString().trim() : "";
                    if (raw.isEmpty()) {
                        invalidQtyIds.add(flower.getFlowerId());
                        holder.etQuantity.setError("Enter 0 or more");
                        return;
                    }
                    try {
                        int newQty = Integer.parseInt(raw);
                        if (newQty < 0) {
                            invalidQtyIds.add(flower.getFlowerId());
                            holder.etQuantity.setError("Cannot be negative");
                            return;
                        }
                        invalidQtyIds.remove(flower.getFlowerId());
                        holder.etQuantity.setError(null);
                        editedStockMap.put(flower.getFlowerId(), newQty);
                        updateBadge(holder.tvBadge, flower, newQty);
                    } catch (NumberFormatException e) {
                        invalidQtyIds.add(flower.getFlowerId());
                        holder.etQuantity.setError("Invalid number");
                    }
                }
            };
            holder.etQuantity.addTextChangedListener(holder.textWatcher);

            if (holder.priceWatcher != null) {
                holder.etPrice.removeTextChangedListener(holder.priceWatcher);
            }
            holder.etPrice.setError(null);
            holder.etPrice.setText(formatPriceText(currentPrice));

            holder.priceWatcher = new TextWatcher() {
                @Override
                public void beforeTextChanged(CharSequence s, int start, int count, int after) {}

                @Override
                public void onTextChanged(CharSequence s, int start, int before, int count) {}

                @Override
                public void afterTextChanged(Editable s) {
                    String raw = s != null ? s.toString().trim() : "";
                    if (raw.isEmpty()) {
                        invalidPriceIds.add(flower.getFlowerId());
                        holder.etPrice.setError("Enter price > 0");
                        return;
                    }
                    try {
                        double newPrice = Double.parseDouble(raw);
                        if (newPrice <= 0) {
                            invalidPriceIds.add(flower.getFlowerId());
                            holder.etPrice.setError("Must be > 0");
                            return;
                        }
                        invalidPriceIds.remove(flower.getFlowerId());
                        holder.etPrice.setError(null);
                        editedPriceMap.put(flower.getFlowerId(), newPrice);
                        holder.tvCategory.setText(formatCategoryLine(flower, newPrice));
                    } catch (NumberFormatException e) {
                        invalidPriceIds.add(flower.getFlowerId());
                        holder.etPrice.setError("Invalid price");
                    }
                }
            };
            holder.etPrice.addTextChangedListener(holder.priceWatcher);

            updateBadge(holder.tvBadge, flower, currentQty);

            FlowerImageHelper.loadFlowerImage(
                    holder.ivImage,
                    holder.itemView.getContext(),
                    flower.getImageUrl(),
                    flower.getName(),
                    56,
                    56,
                    false,
                    0.5f
            );

            View.OnClickListener photoClick = v -> showPhotoOptionsDialog(flower);
            if (holder.cardImage != null) holder.cardImage.setOnClickListener(photoClick);
            if (holder.btnPhoto != null) holder.btnPhoto.setOnClickListener(photoClick);
            if (holder.btnEdit != null) holder.btnEdit.setOnClickListener(v -> showEditVarietyDialog(flower));
            if (holder.btnDelete != null) holder.btnDelete.setOnClickListener(v -> confirmDeleteVariety(flower));
        }

        private String formatCategoryLine(FlowerDto flower, double price) {
            String base = flower.getCategory()
                    + " · Rs. " + String.format(Locale.US, "%,.0f", price) + " / stem"
                    + " · Reorder: " + flower.getReorderLevel();
            String status = flower.getApprovalStatus();
            if ("PENDING".equals(status)) {
                return base + "\n⏳ Pending Officer Approval (hidden from customers)";
            } else if ("REJECTED".equals(status)) {
                String reason = flower.getRejectionReason();
                return base + "\nDeclined" + (!reason.isEmpty() ? ": " + reason : " — edit or delete");
            }
            return base;
        }

        private void updateBadge(TextView tvBadge, FlowerDto flower, int qty) {
            if (tvBadge == null) return;
            String approval = flower.getApprovalStatus();
            if ("PENDING".equals(approval)) {
                tvBadge.setText("Pending Approval");
                tvBadge.setBackgroundResource(R.drawable.bg_badge_status);
                tvBadge.setTextColor(ContextCompat.getColor(tvBadge.getContext(), R.color.badge_dispatched_text));
                return;
            }
            if ("REJECTED".equals(approval)) {
                tvBadge.setText("Declined");
                tvBadge.setBackgroundResource(R.drawable.bg_badge_status);
                tvBadge.setTextColor(ContextCompat.getColor(tvBadge.getContext(), R.color.badge_dispatched_text));
                return;
            }
            int reorderLevel = flower.getReorderLevel();
            int threshold = Math.max(reorderLevel, 49);
            if (qty <= 0) {
                tvBadge.setText("Out of Stock");
                tvBadge.setBackgroundResource(R.drawable.bg_badge_status);
                tvBadge.setTextColor(ContextCompat.getColor(tvBadge.getContext(), R.color.badge_dispatched_text));
            } else if (qty <= threshold) {
                tvBadge.setText("Low Stock (" + qty + ")");
                tvBadge.setBackgroundResource(R.drawable.bg_badge_status);
                tvBadge.setTextColor(ContextCompat.getColor(tvBadge.getContext(), R.color.badge_dispatched_text));
            } else {
                tvBadge.setText("In Stock (" + qty + ")");
                tvBadge.setBackgroundResource(R.drawable.bg_badge_in_stock);
                tvBadge.setTextColor(ContextCompat.getColor(tvBadge.getContext(), R.color.badge_in_stock_text));
            }
        }

        @Override
        public int getItemCount() {
            return items.size();
        }

        class StockViewHolder extends RecyclerView.ViewHolder {
            View cardImage, btnPhoto, btnEdit, btnDelete;
            ImageView ivImage;
            TextView tvName, tvCategory, tvBadge;
            EditText etQuantity, etPrice;
            TextWatcher textWatcher, priceWatcher;

            StockViewHolder(View itemView) {
                super(itemView);
                cardImage = itemView.findViewById(R.id.cardStockFlowerImage);
                ivImage = itemView.findViewById(R.id.ivStockFlowerImage);
                tvName = itemView.findViewById(R.id.tvStockFlowerName);
                tvCategory = itemView.findViewById(R.id.tvStockFlowerCategory);
                tvBadge = itemView.findViewById(R.id.tvStockBadge);
                etQuantity = itemView.findViewById(R.id.etStockQuantity);
                etPrice = itemView.findViewById(R.id.etStockPrice);
                btnPhoto = itemView.findViewById(R.id.btnCardUpdatePhoto);
                btnEdit = itemView.findViewById(R.id.btnCardEditVariety);
                btnDelete = itemView.findViewById(R.id.btnCardDeleteVariety);
            }
        }
    }
}
