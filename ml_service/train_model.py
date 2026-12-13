import json
import os
from datetime import datetime
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder


def train_from_dataframe(df, models_dir=None):
    """Train the Random Forest demand model from a DataFrame and persist artifacts + metrics."""
    base_dir = os.path.dirname(os.path.abspath(__file__))
    if models_dir is None:
        models_dir = os.path.join(base_dir, "models")

    df = df.copy()
    df["Order_Date"] = pd.to_datetime(df["Order_Date"], format="mixed", errors="coerce")
    df = df.dropna(subset=["Order_Date", "Flower_Type", "Quantity_Ordered"])

    df["Flower_Variety"] = df.get("Flower_Variety", pd.Series(["Standard"] * len(df))).fillna("Standard").astype(str)
    df["Flower_Color"] = df.get("Flower_Color", pd.Series(["White"] * len(df))).fillna("White").astype(str)
    df["Season_Event"] = df.get("Season_Event", pd.Series(["Normal"] * len(df))).fillna("Normal").astype(str)
    df["Price_Per_Unit"] = pd.to_numeric(df["Price_Per_Unit"], errors="coerce").fillna(320.0)
    df["Quantity_Ordered"] = pd.to_numeric(df["Quantity_Ordered"], errors="coerce").fillna(1).clip(lower=1)

    df["Month"] = df["Order_Date"].dt.month
    df["Day"] = df["Order_Date"].dt.day
    df["DayOfWeek"] = df["Order_Date"].dt.dayofweek
    df["IsWeekend"] = df["DayOfWeek"].apply(lambda x: 1 if x >= 5 else 0)

    le_flower = LabelEncoder()
    le_variety = LabelEncoder()
    le_color = LabelEncoder()
    le_season = LabelEncoder()

    df["Flower_Type_Encoded"] = le_flower.fit_transform(df["Flower_Type"].astype(str))
    df["Flower_Variety_Encoded"] = le_variety.fit_transform(df["Flower_Variety"])
    df["Flower_Color_Encoded"] = le_color.fit_transform(df["Flower_Color"])
    df["Season_Event_Encoded"] = le_season.fit_transform(df["Season_Event"])

    feature_cols = [
        "Flower_Type_Encoded",
        "Flower_Variety_Encoded",
        "Flower_Color_Encoded",
        "Price_Per_Unit",
        "Season_Event_Encoded",
        "Month",
        "Day",
        "DayOfWeek",
        "IsWeekend",
    ]

    # Ensure brand-new live DB flower classes (< 5 records) are always included in X_train
    # instead of landing exclusively in X_test during random split.
    class_counts = df["Flower_Type"].value_counts()
    rare_mask = df["Flower_Type"].map(class_counts) < 5
    df_common = df[~rare_mask]
    df_rare = df[rare_mask]

    if len(df_common) >= 10:
        X_c = df_common[feature_cols]
        y_c = df_common["Quantity_Ordered"]
        X_train, X_test, y_train, y_test = train_test_split(X_c, y_c, test_size=0.2, random_state=42)
        if len(df_rare) > 0:
            X_train = pd.concat([X_train, df_rare[feature_cols]], ignore_index=True)
            y_train = pd.concat([y_train, df_rare["Quantity_Ordered"]], ignore_index=True)
    else:
        X_train, X_test, y_train, y_test = train_test_split(
            df[feature_cols], df["Quantity_Ordered"], test_size=0.2, random_state=42
        )

    # Boost rare/newly-added live DB flower classes during fit so 1-15 live orders
    # still create dedicated Random Forest splits alongside 3,300+ historical rows.
    train_class_counts = X_train["Flower_Type_Encoded"].value_counts()
    sample_weights = X_train["Flower_Type_Encoded"].map(
        lambda c: min(12.0, max(1.0, 25.0 / float(max(1, train_class_counts.get(c, 1)))))
    ).to_numpy()

    model = RandomForestRegressor(n_estimators=200, max_depth=10, random_state=42)
    model.fit(X_train, y_train, sample_weight=sample_weights)

    predictions = model.predict(X_test)
    mae = float(mean_absolute_error(y_test, predictions))
    rmse = float(np.sqrt(mean_squared_error(y_test, predictions)))
    r2 = float(r2_score(y_test, predictions))
    accuracy_pct = round(max(0.0, min(100.0, r2 * 100.0)), 1)

    metrics = {
        "r2_score": round(r2, 4),
        "accuracy_pct": accuracy_pct,
        "accuracy_label": f"{accuracy_pct}%",
        "mae": round(mae, 2),
        "rmse": round(rmse, 2),
        "total_records": int(len(df)),
        "flower_types_count": int(len(le_flower.classes_)),
        "available_flowers": list(le_flower.classes_),
        "trained_at": datetime.now().isoformat(timespec="seconds"),
    }

    os.makedirs(models_dir, exist_ok=True)
    model_path = os.path.join(models_dir, "demand_forecasting_model.pkl")
    encoder_path = os.path.join(models_dir, "encoders.pkl")
    metrics_path = os.path.join(models_dir, "metrics.json")

    joblib.dump(model, model_path)
    joblib.dump(
        {
            "flower_encoder": le_flower,
            "variety_encoder": le_variety,
            "color_encoder": le_color,
            "season_encoder": le_season,
            "feature_cols": feature_cols,
            "default_variety": "Standard",
            "default_color": "White",
            "metrics": metrics,
        },
        encoder_path,
    )
    with open(metrics_path, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    return model, metrics


def train_petalio_demand_model():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_path = os.path.join(base_dir, "data", "flower_sales_historical.csv")
    if not os.path.exists(data_path):
        raise FileNotFoundError(f"Dataset file not found at {data_path}")

    print(f"Loading dataset from '{data_path}'...")
    df = pd.read_csv(data_path)
    _, metrics = train_from_dataframe(df)

    print("==========================================")
    print("      Demand Forecasting Model Report     ")
    print("==========================================")
    print(f"Total Records Trained : {metrics['total_records']}")
    print(f"Total Flower Types    : {metrics['flower_types_count']}")
    print(f"Mean Absolute Error   : {metrics['mae']:.2f} bunches")
    print(f"Root Mean Sq. Error   : {metrics['rmse']:.2f} bunches")
    print(f"R2 Accuracy Score     : {metrics['r2_score']:.4f} ({metrics['accuracy_label']})")
    print("==========================================")


if __name__ == "__main__":
    train_petalio_demand_model()
