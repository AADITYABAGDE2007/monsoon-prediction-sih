from typing import Dict, Any, List


def generate_crop_advisory(
    crop: str,
    growth_stage: str,
    rain_7d: float,
    heavy_rain_risk: int,
    break_prob: int,
    temp_c: float | None,
    humidity_pct: float | None,
) -> Dict[str, Any]:
    """
    Dynamic, weather-aware agronomic advisory engine covering all 6 crops x 6 stages
    in English and Hindi. Combines live forecast context with crop-stage sensitivity.
    """
    # Classify live weather regime
    if heavy_rain_risk >= 60 or rain_7d >= 50:
        regime = "HEAVY_RAIN"
        weather_en = f"Heavy rainfall expected ({round(rain_7d, 1)} mm over 7 days, {heavy_rain_risk}% risk)."
        weather_hi = f"भारी वर्षा की संभावना ({round(rain_7d, 1)} मिमी / 7 दिन, {heavy_rain_risk}% जोखिम)।"
    elif rain_7d >= 12:
        regime = "LIGHT_MODERATE"
        weather_en = f"Light to moderate rain forecast ({round(rain_7d, 1)} mm over 7 days)."
        weather_hi = f"हल्की से मध्यम बारिश संभावित ({round(rain_7d, 1)} मिमी / 7 दिन)।"
    else:
        regime = "DRY"
        weather_en = f"Dry spell outlook ({round(rain_7d, 1)} mm over 7 days, {break_prob}% break risk)."
        weather_hi = f"शुष्क मौसम संभावित ({round(rain_7d, 1)} मिमी / 7 दिन, {break_prob}% ब्रेक जोखिम)।"

    if temp_c is not None:
        weather_en += f" Current temp {temp_c}°C"
        weather_hi += f" तापमान {temp_c}°C"
        if humidity_pct is not None:
            weather_en += f", RH {humidity_pct}%."
            weather_hi += f", नमी {humidity_pct}%।"

    # Crop water-sensitivity profiles
    water_sensitive = crop in ("Cotton", "Pulses", "Maize", "Soybean")
    water_loving = crop == "Paddy"
    cool_season = crop == "Wheat"

    stage_notes: Dict[str, Dict[str, Any]] = {
        "Pre-sowing": {
            "en": "land preparation, field bunding, and soil testing",
            "hi": "खेत की जुताई, मेड़बंदी और मिट्टी परीक्षण",
        },
        "Sowing": {
            "en": "seed treatment, furrow sowing, and germination protection",
            "hi": "बीज उपचार, कतार में बुवाई और अंकुरण सुरक्षा",
        },
        "Vegetative": {
            "en": "weed control, nutrient management, and canopy health",
            "hi": "खरपतवार नियंत्रण, पोषण प्रबंधन और पत्तियों की सुरक्षा",
        },
        "Flowering": {
            "en": "moisture balance during bloom and pollinator/pest vigilance",
            "hi": "फूल अवस्था में नमी संतुलन और कीट निगरानी",
        },
        "Fruiting": {
            "en": "pod/grain filling support and fungal disease monitoring",
            "hi": "फली/दाना भराव सहायता और फफूंद रोग निगरानी",
        },
        "Harvest": {
            "en": "dry harvesting window, grain drying, and safe storage",
            "hi": "सूखे मौसम में कटाई, दाना सुखाना और सुरक्षित भंडारण",
        },
    }
    st = stage_notes.get(growth_stage, stage_notes["Sowing"])

    actions_en: List[str] = []
    actions_hi: List[str] = []
    avoid_en: List[str] = []
    avoid_hi: List[str] = []

    if regime == "HEAVY_RAIN":
        risk_level = "LOW" if (water_loving and growth_stage in ("Sowing", "Vegetative")) else "HIGH"
        if water_loving and growth_stage in ("Sowing", "Vegetative"):
            why_en = f"Adequate rainfall ({round(rain_7d, 1)} mm) supports {crop} {growth_stage.lower()} operations, though excess runoff should still be regulated."
            why_hi = f"पर्याप्त वर्षा ({round(rain_7d, 1)} मिमी) {crop} की {growth_stage} अवस्था के लिए अनुकूल है; केवल अतिरिक्त जल बहाव को नियंत्रित रखें।"
            actions_en.extend([
                f"Focus on {st['en']} while maintaining 3–5 cm standing water bunds.",
                "Inspect field bunds so excess water drains without eroding seedlings.",
                "Delay top-dressing urea until heavy shower peak passes.",
            ])
            actions_hi.extend([
                f"{st['hi']} पर ध्यान दें और मेड़ों में 3–5 सेमी संतुलित पानी बनाए रखें।",
                "अतिरिक्त पानी की निकासी के लिए मेड़ों की जांच करें ताकि पौधे न बहें।",
                "तेज बारिश निकलने के बाद ही यूरिया की टॉप-ड्रेसिंग करें।",
            ])
        else:
            why_en = f"Heavy rainfall ({round(rain_7d, 1)} mm / 7d) elevates waterlogging, root-rot, and nutrient-leaching risk during {crop} {growth_stage.lower()}."
            why_hi = f"भारी बारिश ({round(rain_7d, 1)} मिमी / 7 दिन) से {crop} की {growth_stage} अवस्था में जलभराव, जड़ गलन और खाद बहने का खतरा है।"
            actions_en.extend([
                f"Prioritize {st['en']} with clear surface drainage channels.",
                "Hold all irrigation until rainfall subsides and soil drains.",
                "If harvesting is near, move harvested produce under dry tarpaulin/shelter.",
            ])
            actions_hi.extend([
                f"{st['hi']} के दौरान खेत की जल निकासी नालियां पूरी तरह खुली रखें।",
                "बारिश थमने और अतिरिक्त पानी निकलने तक सिंचाई पूरी तरह रोकें।",
                "कटाई निकट हो तो उपज को तिरपाल या सूखे शेड में सुरक्षित रखें।",
            ])
        avoid_en.extend([
            "Do not irrigate or spray foliar pesticides/herbicides right before rain.",
            "Avoid basal nitrogen application during heavy downpour windows.",
        ])
        avoid_hi.extend([
            "बारिश से ठीक पहले सिंचाई या कीटनाशक/खरपतवारनाशक का छिड़काव न करें।",
            "तेज वर्षा के दौरान नाइट्रोजन/यूरिया खाद न डालें।",
        ])

    elif regime == "LIGHT_MODERATE":
        risk_level = "LOW" if not (growth_stage == "Harvest") else "MODERATE"
        why_en = f"Balanced rainfall ({round(rain_7d, 1)} mm / 7d) creates favorable conditions for {crop} {growth_stage.lower()} — monitor drainage and pest buildup in humid spells."
        why_hi = f"संतुलित वर्षा ({round(rain_7d, 1)} मिमी / 7 दिन) {crop} की {growth_stage} अवस्था के लिए अनुकूल है; उमस में कीटों पर नज़र रखें।"
        actions_en.extend([
            f"Proceed with scheduled {st['en']}.",
            "Use light moisture window for weeding and balanced micronutrient support.",
            "Scout underside of leaves for fungal spots or sucking pests after showers.",
        ])
        actions_hi.extend([
            f"नियमित {st['hi']} का कार्य समय पर जारी रखें।",
            "उपयुक्त नमी का लाभ उठाकर निराई-गुड़ाई व संतुलित पोषण दें।",
            "बारिश के बाद उमस में फफूंद व रस चूसक कीटों की जांच करें।",
        ])
        avoid_en.extend([
            "Avoid over-irrigating while light rain keeps topsoil moist.",
            "Do not harvest or store damp pods/grain before sun-drying.",
        ])
        avoid_hi.extend([
            "हल्की बारिश से मिट्टी में नमी रहते अतिरिक्त सिंचाई न करें।",
            "गीली फसल को बिना सुखाए भंडारित न करें।",
        ])

    else:  # DRY regime
        if growth_stage == "Harvest":
            risk_level = "LOW"
            why_en = f"Dry conditions ({round(rain_7d, 1)} mm / 7d) are ideal for {crop} harvesting, threshing, and safe moisture reduction before storage."
            why_hi = f"शुष्क मौसम ({round(rain_7d, 1)} मिमी / 7 दिन) {crop} की कटाई, गहाई और सुरक्षित भंडारण के लिए अत्यंत उपयुक्त है।"
            actions_en.extend([
                f"Complete {st['en']} while dry weather holds.",
                "Sun-dry grain/seed thoroughly (below 12% moisture) before bagging.",
                "Store produce on raised wooden pallets away from damp walls.",
            ])
            actions_hi.extend([
                f"सूखे मौसम में {st['hi']} समय पर पूरा करें।",
                "बोरी में भरने से पहले अनाज को धूप में अच्छी तरह सुखाएं (12% से कम नमी)।",
                "अनाज को नमी से दूर ऊंचे प्लेटफॉर्म पर संग्रहित करें।",
            ])
        else:
            risk_level = "MODERATE" if not (growth_stage in ("Flowering", "Fruiting") and water_sensitive) else "HIGH"
            why_en = f"Low 7-day rain forecast ({round(rain_7d, 1)} mm) increases soil-moisture stress risk during {crop} {growth_stage.lower()}."
            why_hi = f"अगले 7 दिनों में कम वर्षा ({round(rain_7d, 1)} मिमी) से {crop} की {growth_stage} अवस्था में नमी की कमी (तनाव) हो सकती है।"
            actions_en.extend([
                f"Support {st['en']} with light evening irrigation (after 5 PM) to cut evaporation.",
                "Apply straw or crop-residue mulching between rows to retain moisture.",
                "Use drip or sprinkler irrigation if available to stretch water supply.",
            ])
            actions_hi.extend([
                f"{st['hi']} के लिए वाष्पीकरण रोकने हेतु शाम 5 बजे के बाद हल्की सिंचाई करें।",
                "नमी बनाए रखने के लिए कतारों के बीच पुआल/अवशेष से मल्चिंग करें।",
                "उपलब्ध हो तो ड्रिप या स्प्रिंकलर सिंचाई का उपयोग करें।",
            ])
        avoid_en.extend([
            "Avoid flood-irrigating during peak afternoon heat (11 AM – 4 PM).",
            "Do not apply excess dry fertilizer without soil moisture.",
        ])
        avoid_hi.extend([
            "तेज दोपहर की धूप (11 से 4 बजे) में भारी सिंचाई न करें।",
            "सूखी मिट्टी में अधिक खाद का प्रयोग न करें।",
        ])

    # Temperature-specific safety overlay
    if temp_c is not None and temp_c >= 38:
        actions_en.append("Heatwave caution (≥38°C): Maintain mulch cover and avoid midday chemical sprays.")
        actions_hi.append("लू सावधानी (≥38°C): मल्चिंग बनाए रखें और दोपहर में छिड़काव न करें।")
    elif temp_c is not None and temp_c <= 8 and cool_season:
        actions_en.append("Cool-night / frost caution: Light evening irrigation protects Wheat during sensitive stages.")
        actions_hi.append("ठंड/पाला सावधानी: संवेदनशील अवस्था में हल्की शाम की सिंचाई गेहूं की रक्षा करती है।")
    elif cool_season and growth_stage == "Sowing":
        actions_en.append("Ensure optimum seedbed moisture and timely basal phosphorus for Wheat root establishment.")
        actions_hi.append("गेहूं की जड़ों के विकास के लिए उचित नमी और समय पर फास्फोरस खाद दें।")

    # Add crop-specific practical note
    crop_tip = {
        "Soybean": ("Use ridge-and-furrow / BBF beds to manage both excess rain and dry spells.", "अधिक बारिश व सूखे दोनों से बचाव हेतु मेड़-नाली (BBF) पद्धति अपनाएं।"),
        "Paddy": ("Monitor leaf folder and blast disease during warm humid transitions.", "उमस भरे मौसम में पत्ता लपेटक और झुलसा रोग की निगरानी करें।"),
        "Cotton": ("Watch for sucking pests (jassids/aphids) and avoid water stagnation around seedlings.", "रस चूसक कीटों पर नज़र रखें और पौधों की जड़ों में पानी न रुकने दें।"),
        "Maize": ("Maintain clean furrows during wet spells; critical irrigation at tasseling/silking.", "गीले मौसम में नालियां साफ रखें और भुट्टा बनने पर नमी सुनिश्चित करें।"),
        "Pulses": ("Seed-treat with Rhizobium/Trichoderma; pulses are highly sensitive to standing water.", "राइजोबियम/ट्राइकोडर्मा से बीज उपचार करें; दलहन जलभराव सहन नहीं करती।"),
        "Wheat": ("Time irrigation strictly at crown root initiation (CRI), tillering, and grain filling.", "शीर्ष जड़ (CRI), कल्ले निकलने और दाना भराव पर समयबद्ध सिंचाई दें।"),
    }.get(crop)
    if crop_tip:
        actions_en.append(crop_tip[0])
        actions_hi.append(crop_tip[1])

    return {
        "risk_level": risk_level,
        "weather_condition": weather_en,
        "weather_condition_hi": weather_hi,
        "why_advisory": {"en": why_en, "hi": why_hi},
        "recommended_actions": {"en": actions_en, "hi": actions_hi},
        "things_to_avoid": {"en": avoid_en, "hi": avoid_hi},
    }
