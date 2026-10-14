def calculate_suggested_priority(
    category: str,
    duration_days: int = 1,
    near_sensitive: bool = False,
    water_depth: str = None
) -> dict:
    score = 0
    reasons = []

    # Category weight
    high_risk_categories = {"Mosquito Breeding", "Overflowing Drain", "Waterlogging"}
    critical_categories = {"Foul Smell", "Open Drain"}

    if category in high_risk_categories:
        score += 3
        reasons.append(f"Category '{category}' has significant public health/vector risk.")
    elif category == "Blocked Drain":
        score += 2
        reasons.append("Blocked drainage restricts stormwater flow.")
    elif category == "Construction-Site Water":
        score += 2
        reasons.append("Unattended construction water fosters mosquito breeding.")
    else:
        score += 1

    # Duration weight
    if duration_days >= 7:
        score += 4
        reasons.append(f"Stagnant for {duration_days} days (vector larvae incubation cycle complete).")
    elif duration_days >= 3:
        score += 2
        reasons.append(f"Stagnant for {duration_days} days.")
    
    # Sensitive location weight (schools, hospitals, bus stands, dense residential)
    if near_sensitive:
        score += 4
        reasons.append("Proximity to sensitive public area (school, hospital, or public gathering).")

    # Water depth
    if water_depth and any(w in str(water_depth).lower() for w in ["knee", "deep", "> 1", "waist", "heavy"]):
        score += 2
        reasons.append(f"Deep water accumulation reported ({water_depth}).")

    if score >= 8:
        priority = "Critical"
    elif score >= 5:
        priority = "High"
    elif score >= 3:
        priority = "Medium"
    else:
        priority = "Low"

    return {
        "suggested_priority": priority,
        "score": score,
        "rationale": "; ".join(reasons) if reasons else "Standard civic priority."
    }
