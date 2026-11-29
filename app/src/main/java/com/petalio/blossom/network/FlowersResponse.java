package com.petalio.blossom.network;

import com.google.gson.annotations.SerializedName;
import java.util.Collections;
import java.util.List;

public class FlowersResponse {
    private boolean success;
    private int count;

    @SerializedName(value = "flowers", alternate = {"data", "items", "catalog"})
    private List<FlowerDto> flowers;

    public boolean isSuccess() { return success; }
    public int getCount() { return count; }
    public List<FlowerDto> getFlowers() { return flowers != null ? flowers : Collections.emptyList(); }
}

