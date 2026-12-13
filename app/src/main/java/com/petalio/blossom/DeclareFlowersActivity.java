package com.petalio.blossom;

import android.app.AlertDialog;
import android.content.Context;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.widget.ArrayAdapter;
import android.widget.AutoCompleteTextView;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;

import com.petalio.blossom.network.ApiClient;
import com.petalio.blossom.network.CommonResponse;
import com.petalio.blossom.network.DeclareFlowerRequest;
import com.petalio.blossom.network.FlowerDto;
import com.petalio.blossom.network.FlowersResponse;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * DeclareFlowersActivity: Clean form for declaring a new flower variety, harvest capacity,
 * supply price, and photo (Gallery / Camera / URL) directly into MySQL.
 */
public class DeclareFlowersActivity extends AppCompatActivity {

    private ImageView btnBack, ivNewFlowerPreview;
    private View cardAlreadyDeclaredWarning, cardNewFlowerApprovalInfo;
    private TextView btnVarietyDropdown, tvNewFlowerPhotoStatus, tvAlreadyDeclaredMessage, tvFlowerInputLabel;
    private AutoCompleteTextView etFlowerType;
    private Spinner spNewFlowerCategory;
    private EditText etSupplyCapacity, etSupplyPrice, etFlowerImageUrl;
    private Button btnSaveFlowerType, btnPickDeclarePhoto, btnRemoveDeclarePhoto, btnGoToStockFromWarning;
    private Button btnModeExisting, btnModeNewFlower;

    private int loggedInUserId = -1;
    private final List<String> flowerCatalogSuggestions = new ArrayList<>();
    private final java.util.Set<String> catalogLowerSet = new java.util.HashSet<>();
    private final Map<String, Double> flowerPriceMap = new HashMap<>();
    private final Map<String, FlowerDto> alreadyDeclaredMap = new HashMap<>();
    private ArrayAdapter<String> varietyDropdownAdapter;
    private boolean isDuplicateSelected = false;
    private boolean isBrandNewCatalogFlower = false;
    private boolean isNewFlowerMode = false;

    private String selectedImageBase64 = null;

    private ActivityResultLauncher<String> pickGalleryLauncher;
    private ActivityResultLauncher<Void> takePhotoLauncher;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_declare_flowers);

        loggedInUserId = PetalioUserPrefs.getSupplierId(this);
        if (loggedInUserId <= 0) {
            loggedInUserId = SessionManager.getInstance().getSupplierId(this);
        }
        if (loggedInUserId <= 0) {
            loggedInUserId = PetalioUserPrefs.getUserId(this);
        }

        registerImageLaunchers();
        initViews();
        setupVarietyDropdown();
        setupListeners();
        fetchCatalogSuggestions();
        fetchSupplierDeclaredVarieties();
    }

    private void registerImageLaunchers() {
        pickGalleryLauncher = registerForActivityResult(
                new ActivityResultContracts.GetContent(),
                uri -> {
                    if (uri != null) {
                        applyPickedGalleryUri(uri);
                    }
                }
        );

        takePhotoLauncher = registerForActivityResult(
                new ActivityResultContracts.TakePicturePreview(),
                bitmap -> {
                    if (bitmap != null) {
                        applyPickedCameraBitmap(bitmap);
                    }
                }
        );
    }

    private void initViews() {
        btnBack = findViewById(R.id.btnBackDeclare);
        btnModeExisting = findViewById(R.id.btnModeExisting);
        btnModeNewFlower = findViewById(R.id.btnModeNewFlower);
        tvFlowerInputLabel = findViewById(R.id.tvFlowerInputLabel);
        etFlowerType = findViewById(R.id.etFlowerType);
        btnVarietyDropdown = findViewById(R.id.btnVarietyDropdown);
        cardAlreadyDeclaredWarning = findViewById(R.id.cardAlreadyDeclaredWarning);
        tvAlreadyDeclaredMessage = findViewById(R.id.tvAlreadyDeclaredMessage);
        btnGoToStockFromWarning = findViewById(R.id.btnGoToStockFromWarning);
        cardNewFlowerApprovalInfo = findViewById(R.id.cardNewFlowerApprovalInfo);
        spNewFlowerCategory = findViewById(R.id.spNewFlowerCategory);
        if (spNewFlowerCategory != null) {
            String[] cats = {"Seasonal", "Tropical", "Highland Stems", "Cut Flowers", "Bouquet", "Foliage"};
            ArrayAdapter<String> catAdapter = new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item, cats);
            spNewFlowerCategory.setAdapter(catAdapter);
        }
        etSupplyCapacity = findViewById(R.id.etSupplyCapacity);
        etSupplyPrice = findViewById(R.id.etSupplyPrice);
        etFlowerImageUrl = findViewById(R.id.etFlowerImageUrl);
        ivNewFlowerPreview = findViewById(R.id.ivNewFlowerPreview);
        tvNewFlowerPhotoStatus = findViewById(R.id.tvNewFlowerPhotoStatus);
        btnPickDeclarePhoto = findViewById(R.id.btnPickDeclarePhoto);
        btnRemoveDeclarePhoto = findViewById(R.id.btnRemoveDeclarePhoto);
        btnSaveFlowerType = findViewById(R.id.btnSaveFlowerType);
    }

    private void setupVarietyDropdown() {
        if (etFlowerType == null) return;
        varietyDropdownAdapter = new ArrayAdapter<>(
                this,
                android.R.layout.simple_dropdown_item_1line,
                flowerCatalogSuggestions
        );
        etFlowerType.setAdapter(varietyDropdownAdapter);
        etFlowerType.setThreshold(1);
        etFlowerType.setDropDownBackgroundResource(R.drawable.bg_dialog_inner);

        etFlowerType.setOnClickListener(v -> {
            if (!isNewFlowerMode) showVarietyDropdown();
        });
        etFlowerType.setOnFocusChangeListener((v, hasFocus) -> {
            if (hasFocus && !isNewFlowerMode) {
                showVarietyDropdown();
            }
        });
        etFlowerType.setOnItemClickListener((parent, view, position, id) -> {
            String picked = (String) parent.getItemAtPosition(position);
            if (picked != null && etSupplyPrice != null) {
                Double suggested = flowerPriceMap.get(picked.toLowerCase(Locale.US));
                if (suggested != null && suggested > 0) {
                    etSupplyPrice.setText(String.valueOf((int) Math.round(suggested)));
                }
            }
            refreshPreviewFromDefaultIfUnset();
            checkDuplicateVariety();
            if (!isDuplicateSelected && etSupplyCapacity != null) {
                etSupplyCapacity.requestFocus();
            }
        });

        etFlowerType.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) {}
            @Override
            public void afterTextChanged(Editable s) {
                refreshPreviewFromDefaultIfUnset();
                checkDuplicateVariety();
            }
        });

        if (btnVarietyDropdown != null) {
            btnVarietyDropdown.setOnClickListener(v -> {
                etFlowerType.requestFocus();
                showVarietyDropdown();
            });
        }
    }

    private void showVarietyDropdown() {
        if (isNewFlowerMode || isFinishing() || isDestroyed() || etFlowerType == null || varietyDropdownAdapter == null) return;
        if (flowerCatalogSuggestions.isEmpty()) return;
        etFlowerType.post(() -> {
            if (!isNewFlowerMode && !isFinishing() && !isDestroyed() && etFlowerType != null) {
                etFlowerType.showDropDown();
            }
        });
    }

    private void setDeclareMode(boolean newFlowerMode) {
        isNewFlowerMode = newFlowerMode;
        if (btnModeExisting != null && btnModeNewFlower != null) {
            btnModeExisting.setBackgroundResource(newFlowerMode ? R.drawable.bg_outline_pink_button : R.drawable.bg_primary_button);
            btnModeExisting.setTextColor(androidx.core.content.ContextCompat.getColor(this, newFlowerMode ? R.color.primary_brand : R.color.text_white));
            btnModeNewFlower.setBackgroundResource(newFlowerMode ? R.drawable.bg_primary_button : R.drawable.bg_outline_pink_button);
            btnModeNewFlower.setTextColor(androidx.core.content.ContextCompat.getColor(this, newFlowerMode ? R.color.text_white : R.color.primary_brand));
        }
        if (btnVarietyDropdown != null) {
            btnVarietyDropdown.setVisibility(newFlowerMode ? View.GONE : View.VISIBLE);
        }
        if (tvFlowerInputLabel != null) {
            tvFlowerInputLabel.setText(newFlowerMode ? "New Flower Name (Type Below)" : "Select Flower Variety");
        }
        if (etFlowerType != null) {
            etFlowerType.dismissDropDown();
            etFlowerType.setAdapter(newFlowerMode ? null : varietyDropdownAdapter);
            etFlowerType.setHint(newFlowerMode
                    ? "Type brand-new flower name (e.g. Dahlia)"
                    : "Tap to select from catalog");
            if (newFlowerMode) {
                String current = etFlowerType.getText() != null ? etFlowerType.getText().toString().trim().toLowerCase(Locale.US) : "";
                if (alreadyDeclaredMap.containsKey(current) || catalogLowerSet.contains(current)) {
                    etFlowerType.setText("");
                }
                etFlowerType.requestFocus();
            }
        }
        checkDuplicateVariety();
    }

    private void setupListeners() {
        AnimationUtilsHelper.applyPressScale(btnBack);
        AnimationUtilsHelper.applyPressScale(btnSaveFlowerType);

        if (btnModeExisting != null) {
            btnModeExisting.setOnClickListener(v -> setDeclareMode(false));
        }
        if (btnModeNewFlower != null) {
            btnModeNewFlower.setOnClickListener(v -> setDeclareMode(true));
        }

        btnBack.setOnClickListener(v -> supportFinishAfterTransition());
        btnSaveFlowerType.setOnClickListener(v -> saveDeclaredFlower());
        if (btnGoToStockFromWarning != null) {
            btnGoToStockFromWarning.setOnClickListener(v -> supportFinishAfterTransition());
        }

        if (btnPickDeclarePhoto != null) {
            btnPickDeclarePhoto.setOnClickListener(v -> showImageSourceDialog());
        }
        if (btnRemoveDeclarePhoto != null) {
            btnRemoveDeclarePhoto.setOnClickListener(v -> clearSelectedImage());
        }
        if (etFlowerImageUrl != null) {
            etFlowerImageUrl.addTextChangedListener(new TextWatcher() {
                @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
                @Override public void onTextChanged(CharSequence s, int start, int before, int count) {}
                @Override
                public void afterTextChanged(Editable s) {
                    if (selectedImageBase64 != null) return;
                    String url = s != null ? s.toString().trim() : "";
                    if (!url.isEmpty()) {
                        if (btnRemoveDeclarePhoto != null) btnRemoveDeclarePhoto.setVisibility(View.VISIBLE);
                        if (tvNewFlowerPhotoStatus != null) tvNewFlowerPhotoStatus.setText("Using custom image URL");
                        if (ivNewFlowerPreview != null) {
                            String name = etFlowerType != null && etFlowerType.getText() != null ? etFlowerType.getText().toString() : "Flower";
                            FlowerImageHelper.loadFlowerImage(ivNewFlowerPreview, DeclareFlowersActivity.this, url, name, 72, 72, false, 0.5f);
                        }
                    } else {
                        refreshPreviewFromDefaultIfUnset();
                    }
                }
            });
        }
    }

    private void showImageSourceDialog() {
        String[] options = {"Choose from Gallery", "Take Photo with Camera"};
        new AlertDialog.Builder(this)
                .setTitle("Select Flower Photo")
                .setItems(options, (dialog, which) -> {
                    if (which == 0 && pickGalleryLauncher != null) {
                        pickGalleryLauncher.launch("image/*");
                    } else if (which == 1 && takePhotoLauncher != null) {
                        takePhotoLauncher.launch(null);
                    }
                })
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void applyPickedGalleryUri(Uri uri) {
        Bitmap preview = FlowerImageHelper.decodeUriBitmap(this, uri, 600);
        String encoded = FlowerImageHelper.uriToBase64Jpeg(this, uri);
        if (preview == null || encoded == null) {
            Toast.makeText(this, "Unable to read selected image", Toast.LENGTH_SHORT).show();
            return;
        }
        selectedImageBase64 = encoded;
        if (etFlowerImageUrl != null) etFlowerImageUrl.setText("");
        if (ivNewFlowerPreview != null) ivNewFlowerPreview.setImageBitmap(preview);
        if (tvNewFlowerPhotoStatus != null) tvNewFlowerPhotoStatus.setText("Gallery photo ready to upload");
        if (btnRemoveDeclarePhoto != null) btnRemoveDeclarePhoto.setVisibility(View.VISIBLE);
    }

    private void applyPickedCameraBitmap(Bitmap bitmap) {
        String encoded = FlowerImageHelper.bitmapToBase64Jpeg(bitmap);
        if (encoded == null) {
            Toast.makeText(this, "Unable to capture photo", Toast.LENGTH_SHORT).show();
            return;
        }
        selectedImageBase64 = encoded;
        if (etFlowerImageUrl != null) etFlowerImageUrl.setText("");
        if (ivNewFlowerPreview != null) ivNewFlowerPreview.setImageBitmap(bitmap);
        if (tvNewFlowerPhotoStatus != null) tvNewFlowerPhotoStatus.setText("Camera photo ready to upload");
        if (btnRemoveDeclarePhoto != null) btnRemoveDeclarePhoto.setVisibility(View.VISIBLE);
    }

    private void clearSelectedImage() {
        selectedImageBase64 = null;
        if (etFlowerImageUrl != null) etFlowerImageUrl.setText("");
        refreshPreviewFromDefaultIfUnset();
    }

    private void refreshPreviewFromDefaultIfUnset() {
        if (selectedImageBase64 != null) return;
        String typedUrl = (etFlowerImageUrl != null && etFlowerImageUrl.getText() != null)
                ? etFlowerImageUrl.getText().toString().trim() : "";
        if (!typedUrl.isEmpty()) return;

        String name = (etFlowerType != null && etFlowerType.getText() != null)
                ? etFlowerType.getText().toString().trim() : "Rose";
        if (ivNewFlowerPreview != null) {
            ivNewFlowerPreview.setImageResource(FlowerImageHelper.getDrawableForFlower(name));
        }
        if (tvNewFlowerPhotoStatus != null) tvNewFlowerPhotoStatus.setText("Default variety preview");
        if (btnRemoveDeclarePhoto != null) btnRemoveDeclarePhoto.setVisibility(View.GONE);
    }

    private void fetchCatalogSuggestions() {
        ApiClient.getApiService(getApplicationContext())
                .getFlowers()
                .enqueue(new Callback<FlowersResponse>() {
                    @Override
                    public void onResponse(@NonNull Call<FlowersResponse> call, @NonNull Response<FlowersResponse> response) {
                        if (isFinishing() || isDestroyed()) return;
                        if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                            flowerCatalogSuggestions.clear();
                            catalogLowerSet.clear();
                            flowerPriceMap.clear();
                            List<FlowerDto> flowers = response.body().getFlowers();
                            if (flowers != null) {
                                for (FlowerDto f : flowers) {
                                    flowerCatalogSuggestions.add(f.getName());
                                    catalogLowerSet.add(f.getName().trim().toLowerCase(Locale.US));
                                    flowerPriceMap.put(f.getName().toLowerCase(Locale.US), f.getUnitPrice());
                                }
                            }
                            if (varietyDropdownAdapter != null) {
                                varietyDropdownAdapter.notifyDataSetChanged();
                            }
                            checkDuplicateVariety();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<FlowersResponse> call, @NonNull Throwable t) {}
                });
    }

    private void fetchSupplierDeclaredVarieties() {
        if (loggedInUserId <= 0) return;
        ApiClient.getApiService(getApplicationContext())
                .getSupplierFlowers(loggedInUserId)
                .enqueue(new Callback<FlowersResponse>() {
                    @Override
                    public void onResponse(@NonNull Call<FlowersResponse> call, @NonNull Response<FlowersResponse> response) {
                        if (isFinishing() || isDestroyed()) return;
                        if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                            alreadyDeclaredMap.clear();
                            List<FlowerDto> list = response.body().getFlowers();
                            if (list != null) {
                                for (FlowerDto f : list) {
                                    if (f.getName() != null && !f.getName().trim().isEmpty()) {
                                        alreadyDeclaredMap.put(f.getName().trim().toLowerCase(Locale.US), f);
                                    }
                                }
                            }
                            checkDuplicateVariety();
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<FlowersResponse> call, @NonNull Throwable t) {}
                });
    }

    private void checkDuplicateVariety() {
        String rawName = (etFlowerType != null && etFlowerType.getText() != null)
                ? etFlowerType.getText().toString().trim() : "";
        String lower = rawName.toLowerCase(Locale.US);
        FlowerDto existing = !lower.isEmpty() ? alreadyDeclaredMap.get(lower) : null;

        if (existing != null) {
            isDuplicateSelected = true;
            isBrandNewCatalogFlower = false;
            if (cardAlreadyDeclaredWarning != null) {
                cardAlreadyDeclaredWarning.setVisibility(View.VISIBLE);
            }
            if (cardNewFlowerApprovalInfo != null) {
                cardNewFlowerApprovalInfo.setVisibility(View.GONE);
            }
            if (tvAlreadyDeclaredMessage != null) {
                tvAlreadyDeclaredMessage.setText(existing.getName()
                        + " is already declared in your Stock list ("
                        + existing.getStockQuantity() + " stems · Rs. "
                        + Math.round(existing.getUnitPrice())
                        + "/stem). Edit or update it from your Stock tab.");
            }
            if (btnSaveFlowerType != null) {
                btnSaveFlowerType.setEnabled(false);
                btnSaveFlowerType.setAlpha(0.45f);
                btnSaveFlowerType.setText("Already Declared — Edit in Stock");
            }
        } else {
            isDuplicateSelected = false;
            isBrandNewCatalogFlower = !lower.isEmpty() && !catalogLowerSet.isEmpty() && !catalogLowerSet.contains(lower);
            if (cardAlreadyDeclaredWarning != null) {
                cardAlreadyDeclaredWarning.setVisibility(View.GONE);
            }
            if (cardNewFlowerApprovalInfo != null) {
                cardNewFlowerApprovalInfo.setVisibility(isBrandNewCatalogFlower ? View.VISIBLE : View.GONE);
            }
            if (btnSaveFlowerType != null) {
                btnSaveFlowerType.setEnabled(true);
                btnSaveFlowerType.setAlpha(1.0f);
                btnSaveFlowerType.setText(isBrandNewCatalogFlower
                        ? "Submit New Variety for Approval"
                        : "Save Flower Type & Capacity");
            }
        }
    }

    private void saveDeclaredFlower() {
        checkDuplicateVariety();
        if (isDuplicateSelected) {
            Toast.makeText(this, "This flower is already declared. Please edit it in the Stock tab.", Toast.LENGTH_LONG).show();
            return;
        }
        if (loggedInUserId <= 0) {
            Toast.makeText(this, "Please sign in as a supplier first.", Toast.LENGTH_SHORT).show();
            return;
        }
        String flowerName = etFlowerType.getText() != null ? etFlowerType.getText().toString().trim() : "";
        String capacityStr = etSupplyCapacity.getText() != null ? etSupplyCapacity.getText().toString().trim() : "";
        String priceStr = (etSupplyPrice != null && etSupplyPrice.getText() != null)
                ? etSupplyPrice.getText().toString().trim() : "";
        String customUrl = (etFlowerImageUrl != null && etFlowerImageUrl.getText() != null)
                ? etFlowerImageUrl.getText().toString().trim() : "";

        if (TextUtils.isEmpty(flowerName)) {
            etFlowerType.setError("Please select or enter a flower variety");
            etFlowerType.requestFocus();
            return;
        }

        if (TextUtils.isEmpty(capacityStr)) {
            etSupplyCapacity.setError("Please enter harvest supply capacity in stems");
            etSupplyCapacity.requestFocus();
            return;
        }

        int capacity;
        try {
            capacity = Integer.parseInt(capacityStr);
            if (capacity <= 0) throw new NumberFormatException();
        } catch (NumberFormatException e) {
            etSupplyCapacity.setError("Please enter a valid positive stem count");
            etSupplyCapacity.requestFocus();
            return;
        }

        String lookupKey = flowerName.toLowerCase(Locale.US);
        double unitPrice;
        if (!TextUtils.isEmpty(priceStr)) {
            try {
                unitPrice = Double.parseDouble(priceStr);
                if (unitPrice <= 0) throw new NumberFormatException();
            } catch (NumberFormatException e) {
                if (etSupplyPrice != null) {
                    etSupplyPrice.setError("Please enter a valid positive price");
                    etSupplyPrice.requestFocus();
                }
                return;
            }
        } else {
            unitPrice = flowerPriceMap.containsKey(lookupKey) ? flowerPriceMap.get(lookupKey) : 0.0;
            if (unitPrice <= 0) {
                if (etSupplyPrice != null) {
                    etSupplyPrice.setError("Please enter your unit price (Rs. / stem)");
                    etSupplyPrice.requestFocus();
                }
                return;
            }
        }

        if (isBrandNewCatalogFlower && selectedImageBase64 == null && TextUtils.isEmpty(customUrl)) {
            Toast.makeText(this, "Please add a photo (Gallery, Camera, or URL) for this new flower request.", Toast.LENGTH_LONG).show();
            return;
        }

        btnSaveFlowerType.setEnabled(false);
        Toast.makeText(this, isBrandNewCatalogFlower ? ("Submitting " + flowerName + " for approval...") : ("Saving " + flowerName + " declaration..."), Toast.LENGTH_SHORT).show();

        int finalCap = capacity;
        double finalPrice = unitPrice;
        String finalUrl = !TextUtils.isEmpty(customUrl) ? customUrl : null;
        String selectedCat = (isBrandNewCatalogFlower && spNewFlowerCategory != null && spNewFlowerCategory.getSelectedItem() != null)
                ? spNewFlowerCategory.getSelectedItem().toString()
                : null;
        DeclareFlowerRequest req = new DeclareFlowerRequest(loggedInUserId, flowerName, selectedCat, finalCap, finalPrice, finalUrl, selectedImageBase64);

        ApiClient.getApiService(getApplicationContext())
                .saveDeclaredFlower(loggedInUserId, req)
                .enqueue(new Callback<CommonResponse>() {
                    @Override
                    public void onResponse(@NonNull Call<CommonResponse> call, @NonNull Response<CommonResponse> response) {
                        if (isFinishing() || isDestroyed()) return;
                        btnSaveFlowerType.setEnabled(true);

                        if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                            FlowerImageHelper.clearImageCache();
                            BrowseFragment.clearCache();
                            hideKeyboard();
                            String toastMsg = response.body().isRequiresApproval()
                                    ? (flowerName + " submitted for Business Officer / Admin approval!")
                                    : (flowerName + " (" + finalCap + " stems · Rs. " + (int) Math.round(finalPrice) + ") declared!");
                            Toast.makeText(DeclareFlowersActivity.this, toastMsg, Toast.LENGTH_LONG).show();
                            setResult(RESULT_OK);
                            finish();
                        } else {
                            String msg = ApiClient.extractErrorMessage(response, "Failed to record flower variety");
                            Toast.makeText(DeclareFlowersActivity.this, msg, Toast.LENGTH_LONG).show();
                            if (response.code() == 409) {
                                fetchSupplierDeclaredVarieties();
                            }
                        }
                    }

                    @Override
                    public void onFailure(@NonNull Call<CommonResponse> call, @NonNull Throwable t) {
                        if (isFinishing() || isDestroyed()) return;
                        btnSaveFlowerType.setEnabled(true);
                        Toast.makeText(DeclareFlowersActivity.this, "Network error: Unable to save declaration. Please try again.", Toast.LENGTH_SHORT).show();
                    }
                });
    }

    private void hideKeyboard() {
        View view = getCurrentFocus();
        if (view != null) {
            InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
            if (imm != null) {
                imm.hideSoftInputFromWindow(view.getWindowToken(), 0);
            }
        }
    }
}
