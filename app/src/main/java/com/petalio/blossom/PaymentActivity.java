package com.petalio.blossom;

import android.app.DatePickerDialog;
import android.content.Intent;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

import com.google.gson.Gson;
import com.petalio.blossom.network.ApiClient;
import com.petalio.blossom.network.OrderItemRequest;
import com.petalio.blossom.network.OrderRequest;
import com.petalio.blossom.network.OrderResponse;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * O2. Digital Payment Activity for Petalio Blossom.
 * Supports Credit/Debit Card mode (accepting test/dummy card details)
 * and Cash on Delivery (COD) mode, along with inline delivery details.
 */
public class PaymentActivity extends AppCompatActivity {

    private View btnBackPayment;
    private View cardCardDetails, cardCodDetails;
    private TextView tvPaymentOrderId, tvPaymentDeliveryDate, tvPaymentSummaryAmount;
    private TextView tvCardBrandBadge;
    private EditText etDeliveryAddress, etDeliveryCity, etDeliveryPhone;
    private EditText etCardNumber, etCardExpiry, etCardCVV;
    private Button btnCodOption, btnPayTotal;

    private int totalAmount = 0;
    private String orderId = "";
    private String deliveryDate = "Tomorrow";
    private boolean isCodSelected = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_payment);

        initViews();
        loadData();
        setupListeners();
    }

    private void initViews() {
        btnBackPayment = findViewById(R.id.btnBackPayment);
        cardCardDetails = findViewById(R.id.cardCardDetails);
        cardCodDetails = findViewById(R.id.cardCodDetails);

        tvPaymentOrderId = findViewById(R.id.tvPaymentOrderId);
        tvPaymentDeliveryDate = findViewById(R.id.tvPaymentDeliveryDate);
        tvPaymentSummaryAmount = findViewById(R.id.tvPaymentSummaryAmount);

        tvCardBrandBadge = findViewById(R.id.tvCardBrandBadge);

        etDeliveryAddress = findViewById(R.id.etDeliveryAddress);
        etDeliveryCity = findViewById(R.id.etDeliveryCity);
        etDeliveryPhone = findViewById(R.id.etDeliveryPhone);

        etCardNumber = findViewById(R.id.etCardNumber);
        etCardExpiry = findViewById(R.id.etCardExpiry);
        etCardCVV = findViewById(R.id.etCardCVV);

        btnCodOption = findViewById(R.id.btnCodOption);
        if (btnCodOption != null) {
            btnCodOption.setVisibility(View.GONE);
        }
        if (cardCodDetails != null) {
            cardCodDetails.setVisibility(View.GONE);
        }
        btnPayTotal = findViewById(R.id.btnPayTotal);
    }

    private void loadData() {
        totalAmount = getIntent().getIntExtra("TOTAL_AMOUNT", 0);
        if (totalAmount <= 0) {
            int sub = CartManager.getInstance(this).getTotalAmount();
            if (sub > 0) totalAmount = sub + 200;
        }
        orderId = getIntent().getStringExtra("ORDER_ID");
        if (orderId == null || orderId.isEmpty()) orderId = "PB-" + (1000 + (int) (Math.random() * 9000));
        String cleanOrderCode = orderId.replace("Order ", "").replace("#", "").trim();
        if (!cleanOrderCode.startsWith("PB-") && !cleanOrderCode.startsWith("pb-")) {
            cleanOrderCode = "PB-" + cleanOrderCode;
        }
        orderId = cleanOrderCode;

        deliveryDate = getIntent().getStringExtra("DELIVERY_DATE");
        if (deliveryDate == null || deliveryDate.isEmpty()) deliveryDate = "Tomorrow";
        String cleanDate = deliveryDate.trim();
        if (cleanDate.toLowerCase().startsWith("delivery ")) {
            cleanDate = cleanDate.substring("delivery ".length()).trim();
        } else if (cleanDate.toLowerCase().startsWith("delivery")) {
            cleanDate = cleanDate.substring("delivery".length()).trim();
        }
        if (cleanDate.isEmpty()) cleanDate = "Tomorrow";
        deliveryDate = cleanDate;

        tvPaymentOrderId.setText("Order " + orderId);
        tvPaymentDeliveryDate.setText("Delivery " + deliveryDate + "  •  Tap to change");
        tvPaymentSummaryAmount.setText("Rs. " + totalAmount);
        btnPayTotal.setText("Pay Rs. " + totalAmount);

        if (tvCardBrandBadge != null) {
            tvCardBrandBadge.setText("VISA");
        }

        String savedAddr = PetalioUserPrefs.getUserAddress(this);
        String savedCity = PetalioUserPrefs.getUserCity(this);
        if (etDeliveryAddress != null && savedAddr != null && !savedAddr.trim().isEmpty()) {
            etDeliveryAddress.setText(savedAddr);
        }
        if (etDeliveryCity != null && savedCity != null && !savedCity.trim().isEmpty()) {
            etDeliveryCity.setText(savedCity);
        }
        if (etDeliveryPhone != null) {
            etDeliveryPhone.setText("");
        }
    }

    private void setupListeners() {
        AnimationUtilsHelper.applyPressScale(btnBackPayment);
        AnimationUtilsHelper.applyPressScale(btnCodOption);
        AnimationUtilsHelper.applyPressScale(btnPayTotal);

        btnBackPayment.setOnClickListener(v -> supportFinishAfterTransition());

        // Interactive delivery date picker in Signature Petalio Rose-Burgundy theme
        if (tvPaymentDeliveryDate != null) {
            AnimationUtilsHelper.applyPressScale(tvPaymentDeliveryDate);
            tvPaymentDeliveryDate.setOnClickListener(v -> openDeliveryDatePicker());
        }

        // Live Card Network Detection & Auto-Grouping into 4-digit blocks
        if (etCardNumber != null) {
            etCardNumber.addTextChangedListener(new TextWatcher() {
                private boolean isUpdating = false;

                @Override
                public void beforeTextChanged(CharSequence s, int start, int count, int after) {}

                @Override
                public void onTextChanged(CharSequence s, int start, int before, int count) {}

                @Override
                public void afterTextChanged(Editable s) {
                    if (isUpdating) return;

                    isUpdating = true;
                    String raw = s.toString().replaceAll("\\s+", "");
                    if (raw.length() > 16) {
                        raw = raw.substring(0, 16);
                    }

                    // Live Card Network Detection
                    if (tvCardBrandBadge != null) {
                        if (raw.startsWith("4")) {
                            tvCardBrandBadge.setText("VISA");
                        } else if (raw.startsWith("5") || raw.startsWith("2")) {
                            tvCardBrandBadge.setText("MASTERCARD");
                        } else {
                            tvCardBrandBadge.setText("CARD");
                        }
                    }

                    // Format into 4-digit groups
                    StringBuilder formatted = new StringBuilder();
                    for (int i = 0; i < raw.length(); i++) {
                        if (i > 0 && i % 4 == 0) {
                            formatted.append(" ");
                        }
                        formatted.append(raw.charAt(i));
                    }

                    s.replace(0, s.length(), formatted.toString());
                    isUpdating = false;
                }
            });
        }

        // Mode switch between Card and Cash on Delivery
        btnCodOption.setOnClickListener(v -> {
            isCodSelected = !isCodSelected;
            if (isCodSelected) {
                if (cardCardDetails != null) cardCardDetails.setVisibility(View.GONE);
                if (cardCodDetails != null) cardCodDetails.setVisibility(View.VISIBLE);
                btnCodOption.setText("Use credit or debit card instead");
                btnPayTotal.setText("Confirm Cash on Delivery • Rs. " + totalAmount);
            } else {
                if (cardCardDetails != null) cardCardDetails.setVisibility(View.VISIBLE);
                if (cardCodDetails != null) cardCodDetails.setVisibility(View.GONE);
                btnCodOption.setText("Use Cash on Delivery instead");
                btnPayTotal.setText("Pay Rs. " + totalAmount);
            }
        });

        // Submit Payment / Order Action
        btnPayTotal.setOnClickListener(v -> {
            String address = etDeliveryAddress != null && etDeliveryAddress.getText() != null
                    ? etDeliveryAddress.getText().toString().trim() : "";
            String city = etDeliveryCity != null && etDeliveryCity.getText() != null
                    ? etDeliveryCity.getText().toString().trim() : "";
            String phone = etDeliveryPhone != null && etDeliveryPhone.getText() != null
                    ? etDeliveryPhone.getText().toString().trim() : "";

            if (address.isEmpty()) {
                if (etDeliveryAddress != null) {
                    etDeliveryAddress.setError("Please enter delivery address");
                    etDeliveryAddress.requestFocus();
                }
                return;
            }
            if (address.length() < 5) {
                if (etDeliveryAddress != null) {
                    etDeliveryAddress.setError("Enter a valid delivery address (min 5 characters)");
                    etDeliveryAddress.requestFocus();
                }
                return;
            }
            if (city.isEmpty() || !city.matches("^[a-zA-Z\\s.\\-]{2,}$")) {
                if (etDeliveryCity != null) {
                    etDeliveryCity.setError("Please enter a valid delivery city");
                    etDeliveryCity.requestFocus();
                }
                return;
            }
            String cleanPhone = phone.replaceAll("[\\s\\-()]", "");
            if (cleanPhone.isEmpty() || !cleanPhone.matches("^(?:\\+94|0)?[0-9]{9,10}$")) {
                if (etDeliveryPhone != null) {
                    etDeliveryPhone.setError("Enter a valid 10-digit phone number (e.g. 0771234567)");
                    etDeliveryPhone.requestFocus();
                }
                return;
            }

            if (!isCodSelected) {
                String rawCard = etCardNumber.getText() != null ? etCardNumber.getText().toString().trim() : "";
                String cardDigits = rawCard.replaceAll("[\\s\\-]", "");
                String expiry = etCardExpiry.getText() != null ? etCardExpiry.getText().toString().trim() : "";
                String cvv = etCardCVV.getText() != null ? etCardCVV.getText().toString().trim() : "";

                if (cardDigits.isEmpty()) {
                    etCardNumber.setError("Please enter your 16-digit card number");
                    etCardNumber.requestFocus();
                    return;
                }
                if (!cardDigits.matches("^\\d{16}$") || cardDigits.matches("^0+$")) {
                    etCardNumber.setError("Card number must be 16 valid digits");
                    etCardNumber.requestFocus();
                    return;
                }

                if (expiry.isEmpty()) {
                    etCardExpiry.setError("Please enter expiry date (MM/YY)");
                    etCardExpiry.requestFocus();
                    return;
                }
                if (!expiry.matches("^(0[1-9]|1[0-2])/\\d{2}$")) {
                    etCardExpiry.setError("Use valid MM/YY format (e.g. 12/28)");
                    etCardExpiry.requestFocus();
                    return;
                }
                try {
                    String[] expParts = expiry.split("/");
                    int expMonth = Integer.parseInt(expParts[0]);
                    int expYear = 2000 + Integer.parseInt(expParts[1]);
                    Calendar now = Calendar.getInstance();
                    int curYear = now.get(Calendar.YEAR);
                    int curMonth = now.get(Calendar.MONTH) + 1;
                    if (expYear < curYear || (expYear == curYear && expMonth < curMonth)) {
                        etCardExpiry.setError("Card has expired");
                        etCardExpiry.requestFocus();
                        return;
                    }
                } catch (Exception e) {
                    etCardExpiry.setError("Invalid expiry date");
                    etCardExpiry.requestFocus();
                    return;
                }

                if (cvv.isEmpty()) {
                    etCardCVV.setError("Please enter CVV");
                    etCardCVV.requestFocus();
                    return;
                }
                if (!cvv.matches("^\\d{3,4}$")) {
                    etCardCVV.setError("CVV must be 3 or 4 digits");
                    etCardCVV.requestFocus();
                    return;
                }
            }

            int customerId = PetalioUserPrefs.getCustomerId(this);
            if (customerId <= 0) customerId = PetalioUserPrefs.getUserId(this);
            if (customerId <= 0) {
                Toast.makeText(this, "Please sign in as a customer to place an order.", Toast.LENGTH_LONG).show();
                return;
            }

            List<CartManager.CartItem> cartItems = CartManager.getInstance(PaymentActivity.this).getItems();
            if (cartItems.isEmpty()) {
                Toast.makeText(this, "Your cart is empty! Please add flowers before checkout.", Toast.LENGTH_SHORT).show();
                return;
            }

            PetalioUserPrefs.saveCustomerInfo(
                    PaymentActivity.this,
                    customerId,
                    customerId,
                    PetalioUserPrefs.getUserName(PaymentActivity.this),
                    PetalioUserPrefs.getUserEmail(PaymentActivity.this),
                    phone.isEmpty() ? PetalioUserPrefs.getUserPhone(PaymentActivity.this) : phone,
                    address,
                    city
            );
            submitOrderToServer(customerId, address, city, cartItems);
        });
    }

    private void openDeliveryDatePicker() {
        Calendar calendar = Calendar.getInstance();
        calendar.add(Calendar.DAY_OF_MONTH, 1);
        int year = calendar.get(Calendar.YEAR);
        int month = calendar.get(Calendar.MONTH);
        int day = calendar.get(Calendar.DAY_OF_MONTH);

        DatePickerDialog dialog = new DatePickerDialog(this, R.style.PetalioDatePickerTheme, (view, y, m, d) -> {
            deliveryDate = d + "/" + (m + 1) + "/" + y;
            if (tvPaymentDeliveryDate != null) {
                tvPaymentDeliveryDate.setText("Delivery " + deliveryDate + "  •  Tap to change");
            }
            Toast.makeText(this, "Delivery date set: " + deliveryDate, Toast.LENGTH_SHORT).show();
        }, year, month, day);
        dialog.getDatePicker().setMinDate(System.currentTimeMillis());
        dialog.setOnShowListener(d -> {
            Button positive = dialog.getButton(DatePickerDialog.BUTTON_POSITIVE);
            Button negative = dialog.getButton(DatePickerDialog.BUTTON_NEGATIVE);
            int burgundyColor = ContextCompat.getColor(this, R.color.petalio_burgundy);
            if (positive != null) {
                positive.setTextColor(burgundyColor);
                positive.setTypeface(null, android.graphics.Typeface.BOLD);
            }
            if (negative != null) {
                negative.setTextColor(burgundyColor);
            }
        });
        dialog.show();
    }

    private void submitOrderToServer(int customerId, String address, String city, List<CartManager.CartItem> cartItems) {
        btnPayTotal.setEnabled(false);
        btnPayTotal.setText(isCodSelected ? "Placing COD Order..." : "Processing Transaction...");

        String payMethod = isCodSelected ? "CASH" : "CARD";
        final String itemsJson = new Gson().toJson(cartItems);
        List<OrderItemRequest> items = new ArrayList<>();
        for (CartManager.CartItem ci : cartItems) {
            items.add(new OrderItemRequest(
                    ci.getFlowerId(),
                    ci.getQuantity(),
                    ci.getUnitPrice(),
                    ci.getSupplierId()
            ));
        }

        String payRef = isCodSelected
                ? ("COD-" + System.currentTimeMillis())
                : ("CARD-" + System.currentTimeMillis());

        OrderRequest orderReq = new OrderRequest(
                customerId,
                customerId,
                address,
                city,
                payMethod,
                payRef,
                deliveryDate,
                (double) totalAmount,
                orderId,
                items
        );

        ApiClient.getApiService(PaymentActivity.this)
                .placeOrder(orderReq)
                .enqueue(new Callback<OrderResponse>() {
                    @Override
                    public void onResponse(Call<OrderResponse> call, Response<OrderResponse> response) {
                        if (isFinishing() || isDestroyed()) return;
                        if (response.isSuccessful() && response.body() != null && response.body().isSuccess()) {
                            CartManager.getInstance(PaymentActivity.this).clearCart();

                            String confirmedCode = response.body().getOrderCode();
                            int createdOrderId = response.body().getOrderId();
                            if (confirmedCode == null || confirmedCode.isEmpty()) {
                                confirmedCode = "PB-" + createdOrderId;
                            }
                            int finalTotal = (int) Math.round(response.body().getTotalAmount());

                            String msg = isCodSelected
                                    ? "Order " + confirmedCode + " placed! Pay Cash on Delivery."
                                    : "Payment Successful! Order " + confirmedCode + " placed.";
                            Toast.makeText(PaymentActivity.this, msg, Toast.LENGTH_SHORT).show();

                            Intent intent = new Intent(PaymentActivity.this, OrderConfirmationActivity.class);
                            intent.putExtra("ORDER_DB_ID", createdOrderId);
                            intent.putExtra("ORDER_ID", confirmedCode);
                            intent.putExtra("DELIVERY_DATE", deliveryDate);
                            intent.putExtra("TOTAL_AMOUNT", finalTotal);
                            intent.putExtra("ORDER_ITEMS_JSON", itemsJson);
                            startActivity(intent);
                            finish();
                            overridePendingTransition(android.R.anim.fade_in, android.R.anim.fade_out);
                        } else {
                            btnPayTotal.setEnabled(true);
                            btnPayTotal.setText(isCodSelected ? ("Confirm Cash on Delivery • Rs. " + totalAmount) : ("Pay Rs. " + totalAmount));
                            String err = (response.body() != null && response.body().getMessage() != null && !response.body().getMessage().trim().isEmpty())
                                    ? response.body().getMessage()
                                    : ApiClient.extractErrorMessage(response, "Order could not be processed. Please try again.");
                            Toast.makeText(PaymentActivity.this, err, Toast.LENGTH_LONG).show();
                        }
                    }

                    @Override
                    public void onFailure(Call<OrderResponse> call, Throwable t) {
                        if (isFinishing() || isDestroyed()) return;
                        btnPayTotal.setEnabled(true);
                        btnPayTotal.setText(isCodSelected ? ("Confirm Cash on Delivery • Rs. " + totalAmount) : ("Pay Rs. " + totalAmount));
                        Toast.makeText(PaymentActivity.this, "Network error: Could not place your order. Please check your connection and try again.", Toast.LENGTH_LONG).show();
                    }
                });
    }
}
