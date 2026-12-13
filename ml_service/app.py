from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import joblib
import json
import os
from datetime import datetime, timedelta
from train_model import train_from_dataframe

app = Flask(__name__)
CORS(app)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE_DIR, "data", "flower_sales_historical.csv")
MODEL_PATH = os.path.join(BASE_DIR, "models", "demand_forecasting_model.pkl")
ENCODER_PATH = os.path.join(BASE_DIR, "models", "encoders.pkl")
METRICS_PATH = os.path.join(BASE_DIR, "models", "metrics.json")

model = None
encoders = None
model_metrics = {}


def load_artifacts():
    global model, encoders, model_metrics
    if os.path.exists(MODEL_PATH) and os.path.exists(ENCODER_PATH):
        try:
            model = joblib.load(MODEL_PATH)
            encoders = joblib.load(ENCODER_PATH)
            model_metrics = encoders.get("metrics", {})
            if not model_metrics and os.path.exists(METRICS_PATH):
                with open(METRICS_PATH, "r", encoding="utf-8") as f:
                    model_metrics = json.load(f)
            print("Model and Encoders loaded successfully from models directory!")
        except Exception as e:
            print(f"Error loading artifacts: {e}")
    else:
        print("Artifacts missing. Please train the model first with train_model.py.")


load_artifacts()

FLOWER_MAPPING = {
    'alstroemeria': 'Alstroemeria',
    'anthurium': 'Anthurium',
    'baby': "Baby's Breath",
    'breath': "Baby's Breath",
    'gypsophila': "Baby's Breath",
    'bird': 'Bird of Paradise',
    'paradise': 'Bird of Paradise',
    'carnation': 'Carnation',
    'chrysanthemum': 'Chrysanthemum',
    'pompon': 'Chrysanthemum',
    'eucalyptus': 'Eucalyptus',
    'freesia': 'Freesia',
    'gerbera': 'Gerbera',
    'dais': 'Gerbera',
    'hydrangea': 'Hydrangea',
    'lavender': 'Lavender',
    'statice': 'Lavender',
    'lily': 'Lily',
    'lilies': 'Lily',
    'casablanca': 'Lily',
    'lisianthus': 'Lisianthus',
    'eustoma': 'Lisianthus',
    'orchid': 'Orchid',
    'dendrobium': 'Orchid',
    'phalaenopsis': 'Orchid',
    'cymbidium': 'Orchid',
    'peony': 'Peony',
    'ranunculus': 'Ranunculus',
    'rose': 'Rose',
    'naomi': 'Rose',
    'sunflower': 'Sunflower',
    'tuberose': 'Tuberose',
    'tulip': 'Tulip',
}


CATEGORY_PROXY_CANDIDATES = {
    'seasonal': ['Chrysanthemum', 'Sunflower', 'Freesia'],
    'traditional': ['Chrysanthemum', 'Tuberose', 'Lily'],
    'temple': ['Chrysanthemum', 'Tuberose', 'Lily'],
    'tropical': ['Orchid', 'Bird of Paradise', 'Anthurium'],
    'exotic': ['Orchid', 'Bird of Paradise', 'Peony'],
    'foliage': ['Eucalyptus', "Baby's Breath", 'Lavender'],
    'filler': ["Baby's Breath", 'Eucalyptus', 'Alstroemeria'],
    'luxury': ['Peony', 'Hydrangea', 'Ranunculus'],
    'wedding': ['Lily', 'Lisianthus', 'Hydrangea', 'Rose'],
}

TYPICAL_FLOWER_PRICES = {
    'Gerbera': 200.0,
    'Chrysanthemum': 240.0,
    'Eucalyptus': 250.0,
    'Tuberose': 265.0,
    'Sunflower': 270.0,
    'Alstroemeria': 280.0,
    'Carnation': 300.0,
    'Rose': 350.0,
    'Orchid': 420.0,
    'Freesia': 420.0,
    'Lisianthus': 510.0,
    'Tulip': 710.0,
    'Bird of Paradise': 800.0,
    'Lily': 830.0,
    'Lavender': 975.0,
    'Hydrangea': 1000.0,
    'Ranunculus': 995.0,
    "Baby's Breath": 1500.0,
    'Peony': 1760.0,
}


def resolve_flower_with_cold_start(name, variety=None, price=None, available_flowers=None):
    """Match a known trained flower class, or choose a category/price-tier proxy for unseen cold-start varieties."""
    avail = list(available_flowers) if available_flowers is not None else []
    if not name:
        fallback = avail[0] if avail else 'Rose'
        return fallback, True, 'cold_start_proxy'

    raw = str(name).strip()
    n = raw.lower()
    for cls in avail:
        if cls.lower() == n or cls.lower() in n:
            return cls, False, 'trained_model'
    for key, mapped in FLOWER_MAPPING.items():
        if key in n and (not avail or mapped in avail):
            return mapped, False, 'trained_model'

    # Brand-new unseen variety (0 orders retrained yet): pick closest category/price proxy instead of always Rose
    v_low = str(variety or '').strip().lower()
    for cat_key, candidates in CATEGORY_PROXY_CANDIDATES.items():
        if cat_key in v_low:
            for cand in candidates:
                if cand in avail:
                    return cand, True, 'cold_start_proxy'

    if price is not None and avail:
        try:
            p_val = float(price)
            priced_avail = [c for c in avail if c in TYPICAL_FLOWER_PRICES]
            if priced_avail:
                closest = min(priced_avail, key=lambda c: abs(TYPICAL_FLOWER_PRICES[c] - p_val))
                return closest, True, 'cold_start_proxy'
        except (TypeError, ValueError):
            pass

    fallback = 'Rose' if ('Rose' in avail or not avail) else avail[0]
    return fallback, True, 'cold_start_proxy'


def normalize_flower(name, available_flowers=None):
    matched, _, _ = resolve_flower_with_cold_start(name, None, None, available_flowers)
    return matched


def preserve_flower_name(name, base_flowers):
    """Keep brand-new DB flower names intact during /api/retrain instead of collapsing them to Rose."""
    raw = " ".join(str(name or "").strip().split())
    if not raw:
        return "Rose"
    low = raw.lower()
    for b in (base_flowers or []):
        if str(b).strip().lower() == low:
            return str(b).strip()
    for key, mapped in FLOWER_MAPPING.items():
        if key in low and (not base_flowers or mapped in base_flowers):
            return mapped
    return raw.title()


def infer_season_from_date(date_str):
    try:
        dt = datetime.strptime(str(date_str)[:10], "%Y-%m-%d")
        m = dt.month
        if m == 2:
            return "Valentine's Day"
        if m == 4:
            return 'New Year'
        if m == 5:
            return 'Vesak & Poson'
        if m in (6, 8):
            return 'Wedding Season'
        if m == 12:
            return 'Christmas & Banquets'
    except Exception:
        pass
    return 'Normal'


def normalize_season(season):
    if not season:
        return 'Normal'
    s = str(season).lower()
    if 'mother' in s:
        return "Mother's Day"
    elif 'wedding' in s:
        return 'Wedding Season'
    elif 'new year' in s or 'avurudu' in s or 'sinhala' in s or 'tamil' in s:
        return 'New Year'
    elif 'valentin' in s:
        return "Valentine's Day"
    elif 'christmas' in s or 'banquet' in s or 'december' in s:
        return "Christmas & Banquets"
    elif 'vesak' in s or 'poson' in s:
        return "Vesak & Poson"
    return 'Normal'


def normalize_variety(variety, available_varieties):
    if not variety or str(variety).strip() == '':
        return 'Standard' if 'Standard' in available_varieties else available_varieties[0]
    v_clean = str(variety).strip().title()
    for v in available_varieties:
        if v.lower() == v_clean.lower() or v.lower() in v_clean.lower():
            return v
    return 'Standard' if 'Standard' in available_varieties else available_varieties[0]


def normalize_color(color, available_colors):
    if not color or str(color).strip() == '':
        return 'White' if 'White' in available_colors else available_colors[0]
    c_clean = str(color).strip().title()
    for c in available_colors:
        if c.lower() == c_clean.lower():
            return c
    return 'White' if 'White' in available_colors else available_colors[0]


@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        "status": "online",
        "service": "Petalio Blossom ML Demand Forecasting API",
        "model_loaded": model is not None,
        "metrics": model_metrics,
        "available_flowers": list(encoders['flower_encoder'].classes_) if encoders else [],
        "available_varieties": list(encoders['variety_encoder'].classes_) if encoders and 'variety_encoder' in encoders else [],
        "available_colors": list(encoders['color_encoder'].classes_) if encoders and 'color_encoder' in encoders else [],
        "available_seasons": list(encoders['season_encoder'].classes_) if encoders else []
    })


@app.route('/api/predict', methods=['POST'])
def predict():
    if not model or not encoders:
        load_artifacts()
        if not model or not encoders:
            return jsonify({"error": "ML Model is not trained yet. Please run train_model.py"}), 500

    data = request.get_json() or {}
    raw_flower = data.get('flower_type', 'Rose')
    raw_variety = data.get('flower_variety', 'Standard')
    raw_color = data.get('flower_color', 'White')
    raw_season = data.get('season_event', 'Normal')
    price_per_unit = float(data.get('price_per_unit', 320.0))
    target_date_str = data.get('date', datetime.now().strftime("%Y-%m-%d"))
    horizon = int(data.get('horizon', 7))

    le_flower = encoders['flower_encoder']
    le_season = encoders['season_encoder']
    le_variety = encoders.get('variety_encoder')
    le_color = encoders.get('color_encoder')

    avail_flowers = list(le_flower.classes_)
    avail_varieties = list(le_variety.classes_) if le_variety else ['Standard']
    avail_colors = list(le_color.classes_) if le_color else ['White']

    clean_flower, is_cold_start, prediction_source = resolve_flower_with_cold_start(
        raw_flower, raw_variety, price_per_unit, avail_flowers
    )
    clean_season = normalize_season(raw_season)
    if clean_season not in le_season.classes_:
        clean_season = 'Normal' if 'Normal' in le_season.classes_ else le_season.classes_[0]

    clean_variety = normalize_variety(raw_variety, avail_varieties)
    clean_color = normalize_color(raw_color, avail_colors)

    try:
        target_date = datetime.strptime(target_date_str, "%Y-%m-%d")
    except ValueError:
        target_date = datetime.now()

    flower_encoded = le_flower.transform([clean_flower])[0]
    season_encoded = le_season.transform([clean_season])[0]
    variety_encoded = le_variety.transform([clean_variety])[0] if le_variety else 0
    color_encoded = le_color.transform([clean_color])[0] if le_color else 0

    season_multipliers = {
        "Valentine's Day": "+120% (Massive Peak Demand)",
        "Vesak & Poson": "+80% (Religious Festival Surge)",
        "Wedding Season": "+65% (High Floral Surge)",
        "Mother's Day": "+55% (High Peak Demand)",
        "Christmas & Banquets": "+45% (Year-End Banquet Surge)",
        "New Year": "+35% (Festive Surge)",
        "Normal": "+0% (Standard Baseline)"
    }
    growth_rate = season_multipliers.get(clean_season, "+25% (Seasonal Multiplier)")

    breakdown = []
    total_horizon_demand = 0
    days_to_project = min(max(horizon, 7), 30)

    for i in range(days_to_project):
        curr_date = target_date + timedelta(days=i)
        d_month = curr_date.month
        d_day = curr_date.day
        d_dow = curr_date.weekday()
        d_weekend = 1 if d_dow >= 5 else 0

        feat_day = pd.DataFrame([{
            'Flower_Type_Encoded': flower_encoded,
            'Flower_Variety_Encoded': variety_encoded,
            'Flower_Color_Encoded': color_encoded,
            'Price_Per_Unit': price_per_unit,
            'Season_Event_Encoded': season_encoded,
            'Month': d_month,
            'Day': d_day,
            'DayOfWeek': d_dow,
            'IsWeekend': d_weekend
        }])

        day_pred = float(model.predict(feat_day)[0])
        if d_weekend:
            day_pred *= 1.2

        qty = max(1, int(round(day_pred)))
        total_horizon_demand += qty

        day_label = curr_date.strftime("%a %d")
        if d_dow == 5:
            day_label += " (Peak)"

        breakdown.append({
            "day": day_label,
            "date": curr_date.strftime("%Y-%m-%d"),
            "val": qty
        })

    recommended_allocation = (
        f"80% Highland Farm Nurseries ({int(total_horizon_demand * 0.80)} bunches), "
        f"20% Buffer Cold Storage ({int(total_horizon_demand * 0.20)} bunches)"
    )
    recommended_stock = int(round(total_horizon_demand * 1.15))

    accuracy_label = model_metrics.get("accuracy_label", "N/A")

    return jsonify({
        "flower_type": raw_flower,
        "normalized_flower": clean_flower,
        "is_cold_start": is_cold_start,
        "prediction_source": prediction_source,
        "flower_variety": clean_variety,
        "flower_color": clean_color,
        "season_event": raw_season,
        "normalized_season": clean_season,
        "target_date": target_date_str,
        "horizon": days_to_project,
        "predicted_demand_quantity": total_horizon_demand,
        "predictedBunches": total_horizon_demand,
        "recommended_stock": recommended_stock,
        "unit_price": price_per_unit,
        "growthRate": growth_rate,
        "accuracy": accuracy_label,
        "metrics": model_metrics,
        "recommendedAllocation": recommended_allocation,
        "forecastBreakdown": breakdown
    })


@app.route('/api/predict/forecast-7days', methods=['POST'])
def forecast_7days():
    return predict()


@app.route('/api/predict-batch', methods=['POST'])
def predict_batch():
    """Predict demand for a list of flowers in one fast request."""
    if not model or not encoders:
        load_artifacts()
        if not model or not encoders:
            return jsonify({"error": "ML Model is not trained yet. Please run train_model.py"}), 500

    data = request.get_json() or {}
    flowers = data.get('flowers') or []
    raw_season = data.get('season_event', 'Normal')
    target_date_str = data.get('date', datetime.now().strftime("%Y-%m-%d"))
    horizon = int(data.get('horizon', 7))
    days_to_project = min(max(horizon, 7), 30)

    le_flower = encoders['flower_encoder']
    le_season = encoders['season_encoder']
    le_variety = encoders.get('variety_encoder')
    le_color = encoders.get('color_encoder')

    avail_flowers = list(le_flower.classes_)
    avail_varieties = list(le_variety.classes_) if le_variety else ['Standard']
    avail_colors = list(le_color.classes_) if le_color else ['White']

    clean_season = normalize_season(raw_season)
    if clean_season not in le_season.classes_:
        clean_season = 'Normal' if 'Normal' in le_season.classes_ else le_season.classes_[0]
    season_encoded = le_season.transform([clean_season])[0]

    try:
        target_date = datetime.strptime(target_date_str, "%Y-%m-%d")
    except ValueError:
        target_date = datetime.now()

    season_multipliers = {
        "Valentine's Day": "+120% (Massive Peak Demand)",
        "Vesak & Poson": "+80% (Religious Festival Surge)",
        "Wedding Season": "+65% (High Floral Surge)",
        "Mother's Day": "+55% (High Peak Demand)",
        "Christmas & Banquets": "+45% (Year-End Banquet Surge)",
        "New Year": "+35% (Festive Surge)",
        "Normal": "+0% (Standard Baseline)"
    }
    growth_rate = season_multipliers.get(clean_season, "+25% (Seasonal Multiplier)")
    accuracy_label = model_metrics.get("accuracy_label", "N/A")

    results = []
    for fl in flowers:
        raw_flower = fl.get('flower_type', 'Rose')
        raw_variety = fl.get('flower_variety', 'Standard')
        raw_color = fl.get('flower_color', 'White')
        price_per_unit = float(fl.get('price_per_unit', 320.0))

        clean_flower, is_cold_start, prediction_source = resolve_flower_with_cold_start(
            raw_flower, raw_variety, price_per_unit, avail_flowers
        )
        clean_variety = normalize_variety(raw_variety, avail_varieties)
        clean_color = normalize_color(raw_color, avail_colors)

        flower_encoded = le_flower.transform([clean_flower])[0]
        variety_encoded = le_variety.transform([clean_variety])[0] if le_variety else 0
        color_encoded = le_color.transform([clean_color])[0] if le_color else 0

        feat_rows = []
        day_meta = []
        for i in range(days_to_project):
            curr_date = target_date + timedelta(days=i)
            d_dow = curr_date.weekday()
            d_weekend = 1 if d_dow >= 5 else 0
            feat_rows.append({
                'Flower_Type_Encoded': flower_encoded,
                'Flower_Variety_Encoded': variety_encoded,
                'Flower_Color_Encoded': color_encoded,
                'Price_Per_Unit': price_per_unit,
                'Season_Event_Encoded': season_encoded,
                'Month': curr_date.month,
                'Day': curr_date.day,
                'DayOfWeek': d_dow,
                'IsWeekend': d_weekend
            })
            day_label = curr_date.strftime("%a %d") + (" (Peak)" if d_dow == 5 else "")
            day_meta.append((day_label, curr_date.strftime("%Y-%m-%d"), d_weekend))

        preds = model.predict(pd.DataFrame(feat_rows))
        breakdown = []
        total_demand = 0
        for idx, p in enumerate(preds):
            day_label, d_str, d_weekend = day_meta[idx]
            val = float(p) * (1.2 if d_weekend else 1.0)
            qty = max(1, int(round(val)))
            total_demand += qty
            breakdown.append({"day": day_label, "date": d_str, "val": qty})

        results.append({
            "flower_id": fl.get('flower_id'),
            "normalized_flower": clean_flower,
            "is_cold_start": is_cold_start,
            "prediction_source": prediction_source,
            "predicted_demand_quantity": total_demand,
            "recommended_stock": int(round(total_demand * 1.15)),
            "growthRate": growth_rate,
            "accuracy": accuracy_label,
            "forecastBreakdown": breakdown
        })

    return jsonify({
        "success": True,
        "accuracy": accuracy_label,
        "metrics": model_metrics,
        "growthRate": growth_rate,
        "results": results
    })


@app.route('/api/retrain', methods=['POST'])
def retrain():
    """Retrain Random Forest model using historical CSV merged with live DB order records."""
    try:
        if not os.path.exists(DATA_PATH):
            return jsonify({"error": f"Base dataset missing at {DATA_PATH}"}), 500

        base_df = pd.read_csv(DATA_PATH)
        payload = request.get_json(silent=True) or {}
        live_records = payload.get("records", [])

        base_flowers = list(base_df["Flower_Type"].dropna().astype(str).unique()) if "Flower_Type" in base_df.columns else []
        added_count = 0
        new_flower_classes = []
        if isinstance(live_records, list) and len(live_records) > 0:
            rows = []
            seen_new = set()
            base_low = {b.lower() for b in base_flowers}
            for r in live_records:
                f_name = preserve_flower_name(r.get("flower_type", "Rose"), base_flowers)
                if f_name.lower() not in base_low and f_name not in seen_new:
                    seen_new.add(f_name)
                    new_flower_classes.append(f_name)
                ord_date = r.get("order_date", datetime.now().strftime("%Y-%m-%d"))
                raw_season = r.get("season_event")
                resolved_season = normalize_season(raw_season) if raw_season else infer_season_from_date(ord_date)
                rows.append({
                    "Order_Date": ord_date,
                    "Flower_Type": f_name,
                    "Flower_Variety": r.get("flower_variety") or "Standard",
                    "Flower_Color": r.get("flower_color") or "White",
                    "Quantity_Ordered": max(1, int(r.get("quantity", 1))),
                    "Price_Per_Unit": float(r.get("unit_price", 320.0)),
                    "Season_Event": resolved_season,
                })
            if rows:
                live_df = pd.DataFrame(rows)
                base_df = pd.concat([base_df, live_df], ignore_index=True)
                added_count = len(rows)

        _, new_metrics = train_from_dataframe(base_df)
        load_artifacts()

        return jsonify({
            "success": True,
            "message": f"Model retrained successfully with {new_metrics['total_records']} records ({added_count} live DB orders; {len(new_flower_classes)} new varieties learned).",
            "live_records_merged": added_count,
            "new_flower_classes": new_flower_classes,
            "available_flowers": new_metrics.get("available_flowers", []),
            "metrics": new_metrics
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5002))
    print(f"Starting Petalio Blossom ML Demand Forecasting Service on http://127.0.0.1:{port} ...")
    app.run(host='127.0.0.1', port=port, debug=False, threaded=True)
