"""
StagniSafe Intelligent Civic Priority Engine
A deterministic, multi-criteria civic risk scoring engine designed for municipal vector control
and stagnant water management.

Factors evaluated:
1. Category Base Severity (vector breeding, disease vector incubation risk)
2. Stagnation Duration (larval development cycle: egg -> larva -> pupa -> adult takes 7-10 days)
3. Water Depth / Volume Accumulation (shallow puddle vs ankle vs knee vs deep pit)
4. Proximity to Sensitive Locations (schools, hospitals, pediatric clinics, transit stops)
5. Population Density (high density market/slum/transit hub vs dense residential vs low density)
6. On-site Officer Verification (corroboration by municipal field inspector)
7. Historical Locality Recurrence (chronic hotspot recurrence boost)
"""

from typing import Dict, Any, List, Optional

def calculate_suggested_priority(
    category: str,
    duration_days: int = 1,
    near_sensitive: bool = False,
    water_depth: Optional[str] = None,
    population_density: Optional[str] = None,
    is_verified: bool = False,
    historical_recurrence_count: int = 0
) -> Dict[str, Any]:
    """
    Computes a transparent priority classification (Low, Medium, High, Critical)
    with an itemized point breakdown and rationale explanations.
    """
    score = 0
    breakdown: List[Dict[str, Any]] = []

    # 1. Category Base Severity Factor
    category_weights = {
        "Mosquito Breeding": (4, "Active vector breeding confirmed on surface (highest dengue/malaria transmission hazard)."),
        "Overflowing Drain": (3, "Blackwater/sludge overflow with severe enteric and vector pathogen risk."),
        "Waterlogging": (3, "Major street waterlogging restricting pedestrian and emergency transit."),
        "Foul Smell": (2, "Septic anaerobic decomposition and hazardous gas emission."),
        "Blocked Drain": (2, "Restricted drainage flow leading to upstream backflow."),
        "Construction-Site Water": (3, "Unattended excavation pit water reservoir harboring Aedes larvae."),
        "Stagnant Water": (2, "Standard open standing water pool."),
        "Other Sanitation Issue": (1, "General municipal sanitation complaint.")
    }

    cat_pts, cat_desc = category_weights.get(category, (1, f"Category '{category}' assigned baseline weight."))
    score += cat_pts
    breakdown.append({
        "factor": "Issue Category",
        "value": category,
        "points": cat_pts,
        "detail": cat_desc
    })

    # 2. Duration Factor (Vector incubation cycle)
    if duration_days >= 14:
        dur_pts = 5
        dur_desc = f"Stagnant for {duration_days} days — multiple mosquito incubation cycles complete."
    elif duration_days >= 7:
        dur_pts = 4
        dur_desc = f"Stagnant for {duration_days} days — larval/pupal emergence cycle fully active."
    elif duration_days >= 3:
        dur_pts = 2
        dur_desc = f"Stagnant for {duration_days} days — early vector colonization window."
    else:
        dur_pts = 1
        dur_desc = f"Fresh standing water ({duration_days} day)."

    score += dur_pts
    breakdown.append({
        "factor": "Stagnation Duration",
        "value": f"{duration_days} days",
        "points": dur_pts,
        "detail": dur_desc
    })

    # 3. Water Depth / Stagnation Volume Factor
    depth_str = str(water_depth or "").lower()
    if any(w in depth_str for w in ["> 3", "waist", "deep pit", "excavation", "over 3"]):
        depth_pts = 3
        depth_desc = "Deep water excavation (> 3 feet) posing drowning & extensive vector hazard."
    elif any(w in depth_str for w in ["knee", "1-2 feet", "1.5", "deep waterlogging"]):
        depth_pts = 2
        depth_desc = "Significant water accumulation (knee deep / 1-2 feet)."
    elif any(w in depth_str for w in ["ankle", "3-6", "foot-deep"]):
        depth_pts = 1
        depth_desc = "Ankle-deep surface accumulation (3-6 inches)."
    else:
        depth_pts = 0
        depth_desc = "Shallow surface puddle (< 3 inches)."

    score += depth_pts
    breakdown.append({
        "factor": "Water Depth & Volume",
        "value": water_depth or "Shallow",
        "points": depth_pts,
        "detail": depth_desc
    })

    # 4. Proximity to Sensitive Locations
    if near_sensitive:
        sens_pts = 4
        sens_desc = "Immediate proximity to sensitive public facility (school, hospital, clinic, or childcare)."
        score += sens_pts
        breakdown.append({
            "factor": "Sensitive Location Proximity",
            "value": "Yes",
            "points": sens_pts,
            "detail": sens_desc
        })

    # 5. Population Density
    pop_str = str(population_density or "").lower()
    if any(p in pop_str for p in ["high", "market", "slum", "transit", "dense commercial"]):
        pop_pts = 3
        pop_desc = "High population density / transit zone (elevated human-vector exposure rate)."
    elif any(p in pop_str for p in ["medium", "residential", "apartment"]):
        pop_pts = 2
        pop_desc = "Standard residential neighborhood density."
    elif any(p in pop_str for p in ["low", "rural", "open", "sparsely"]):
        pop_pts = 1
        pop_desc = "Low density or peripheral open land."
    else:
        pop_pts = 0
        pop_desc = "Baseline density assumed."

    if pop_pts > 0:
        score += pop_pts
        breakdown.append({
            "factor": "Population Exposure Density",
            "value": population_density or "Unspecified",
            "points": pop_pts,
            "detail": pop_desc
        })

    # 6. Historical Complaint Information / Hotspot Recurrence
    if historical_recurrence_count >= 3:
        hist_pts = 3
        hist_desc = f"Known chronic drainage failure hotspot ({historical_recurrence_count}+ prior reports logged)."
    elif historical_recurrence_count >= 1:
        hist_pts = 1
        hist_desc = f"Recurring report location ({historical_recurrence_count} prior report)."
    else:
        hist_pts = 0
        hist_desc = "No prior recorded incidents in this exact cluster."

    if hist_pts > 0:
        score += hist_pts
        breakdown.append({
            "factor": "Historical Hotspot Recurrence",
            "value": f"{historical_recurrence_count} prior incidents",
            "points": hist_pts,
            "detail": hist_desc
        })

    # 7. Municipal Field Verification
    if is_verified:
        ver_pts = 2
        ver_desc = "Physical on-site inspection confirmed by municipal ward officer."
        score += ver_pts
        breakdown.append({
            "factor": "Field Verification",
            "value": "Verified by Inspector",
            "points": ver_pts,
            "detail": ver_desc
        })

    # Priority Tier Thresholds
    # Max realistic score ~ 24
    if score >= 12:
        priority = "Critical"
    elif score >= 8:
        priority = "High"
    elif score >= 4:
        priority = "Medium"
    else:
        priority = "Low"

    rationale_items = [b["detail"] for b in breakdown if b["points"] > 0]
    rationale = "; ".join(rationale_items) if rationale_items else "Standard civic priority assignment."

    return {
        "suggested_priority": priority,
        "score": score,
        "max_possible_score": 24,
        "breakdown": breakdown,
        "rationale": rationale,
        "methodology": "Deterministic Multi-Criteria Civic Vector Risk Model (Rule-Based)"
    }
