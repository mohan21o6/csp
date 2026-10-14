from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from app.models import User, Department, Report, ReportTimeline, ReportImage, IntegrationConfig, Notification, AuditLog
from app.core.security import get_password_hash

def seed_initial_data(db: Session):
    # Check if already seeded
    if db.query(User).count() > 0:
        return

    print("Seeding initial StagniSafe demo data...")
    now = datetime.now(timezone.utc)

    # 1. Departments — Andhra Pradesh Municipal Bodies
    dept_sanitation = Department(
        name="Sanitation & Vector Control Wing",
        municipality="Vijayawada Municipal Corporation",
        description="Larvicide spraying, fogging, open water chemical treatment & anti-mosquito drives.",
        contact_email="vectorcontrol@vmc.ap.gov.in",
        contact_phone="+91 866 2578 901",
        active=True
    )
    dept_drainage = Department(
        name="Stormwater Drains & Desilting Division",
        municipality="Vijayawada Municipal Corporation",
        description="Storm drain unclogging, box culvert desilting, and suction pump deployment.",
        contact_email="stormwater@vmc.ap.gov.in",
        contact_phone="+91 866 2578 902",
        active=True
    )
    dept_health = Department(
        name="Public Health & Epidemic Prevention Cell",
        municipality="Vijayawada Municipal Corporation",
        description="Disease surveillance, rapid testing coordination, and sanitary audits.",
        contact_email="publichealth@vmc.ap.gov.in",
        contact_phone="+91 866 2578 903",
        active=True
    )
    dept_dewatering = Department(
        name="Emergency Waterlogging Rapid Action Cell",
        municipality="Vijayawada Municipal Corporation",
        description="Heavy mobile pumps, submersibles, and quick drainage clearing during downpours.",
        contact_email="rapidresponse@vmc.ap.gov.in",
        contact_phone="+91 866 2578 904",
        active=True
    )
    db.add_all([dept_sanitation, dept_drainage, dept_health, dept_dewatering])
    db.commit()

    # 2. Users
    pwd_hash = get_password_hash("Password123!")

    citizen = User(
        full_name="Rohan Sharma",
        email="citizen@stagnisafe.org",
        phone="9876543210",
        password_hash=pwd_hash,
        role="citizen",
        preferred_language="en",
        account_status="active"
    )
    ward_officer = User(
        full_name="K. Suresh Kumar",
        email="ward.officer@stagnisafe.org",
        phone="9876543211",
        password_hash=pwd_hash,
        role="ward_officer",
        assigned_ward="Pedda Amiram Ward - West Godavari",
        assigned_municipality="Pedda Amiram Gram Panchayat",
        assigned_district="West Godavari",
        preferred_language="te",
        account_status="active"
    )
    municipal_admin = User(
        full_name="Dr. Ananya Reddy",
        email="municipal.admin@stagnisafe.org",
        phone="9876543212",
        password_hash=pwd_hash,
        role="municipal_admin",
        assigned_municipality="Vijayawada Municipal Corporation",
        assigned_district="Krishna",
        preferred_language="en",
        account_status="active"
    )
    collector = User(
        full_name="Rajesh Verma IAS",
        email="collector@stagnisafe.org",
        phone="9876543213",
        password_hash=pwd_hash,
        role="district_collector",
        assigned_district="Krishna",
        preferred_language="hi",
        account_status="active"
    )
    sysadmin = User(
        full_name="StagniSafe System Administrator",
        email="admin@stagnisafe.org",
        phone="9876543214",
        password_hash=pwd_hash,
        role="system_admin",
        preferred_language="en",
        account_status="active"
    )
    db.add_all([citizen, ward_officer, municipal_admin, collector, sysadmin])
    db.commit()

    # 3. Sample Reports
    # Location: Pedda Amiram, Andhra Pradesh, India
    # Address: Gfwp+P5h, Pedamiram, Pedda Amiram, Andhra Pradesh 534204, India
    # Coordinates: 16.546581, 81.485414
    # Date/Time: 13 October 2026, 11:59 AM IST (GMT+05:30)
    PEDDA_AMIRAM_LAT = 16.546581
    PEDDA_AMIRAM_LON = 81.485414
    PEDDA_AMIRAM_LOCALITY = "Pedamiram, Pedda Amiram"
    PEDDA_AMIRAM_LANDMARK = "Gfwp+P5h, Pedda Amiram, Andhra Pradesh 534204"
    PEDDA_AMIRAM_WARD = "Pedda Amiram Ward - West Godavari"
    PEDDA_AMIRAM_MUNICIPALITY = "Pedda Amiram Gram Panchayat"

    reports_data = [
        {
            "report_id": "STG-2026-1001",
            "reporter_id": citizen.id,
            "reporter_name": "Rohan Sharma",
            "reporter_phone": "9876543210",
            "issue_category": "Stagnant Water",
            "description": "Deep puddle of foul-smelling stagnant water accumulated near Benz Circle after heavy rains. Mosquito larvae clearly visible near the pedestrian walkway on MG Road.",
            "original_language": "en",
            "state": "Andhra Pradesh",
            "district": "Krishna",
            "ward": "Ward 10 - Benz Circle, Vijayawada",
            "locality": "Benz Circle, Vijayawada",
            "landmark": "Near RTC Bus Stand, Vijayawada",
            "latitude": 16.5062,
            "longitude": 80.6480,
            "municipality": "Vijayawada Municipal Corporation",
            "priority": "High",
            "status": "In Progress",
            "anonymous": False,
            "near_sensitive_location": True,
            "estimated_water_depth": "8 to 12 inches",
            "standing_duration_days": 4,
            "assigned_dept": dept_drainage,
            "officer_name": "K. Suresh Kumar",
            "created_offset_days": 3,
            "sla_offset_hours": -4  # Overdue
        },
        {
            "report_id": "STG-2026-1002",
            "reporter_id": citizen.id,
            "reporter_name": "Rohan Sharma",
            "reporter_phone": "9876543210",
            "issue_category": "Mosquito Breeding",
            "description": "Water logging inside vacant plot near Seethammadhara area with heavy weeds. Severe mosquito swarms emerging in the evenings, posing high dengue risk for adjacent apartments in Visakhapatnam.",
            "original_language": "en",
            "state": "Andhra Pradesh",
            "district": "Visakhapatnam",
            "ward": "Ward 25 - Seethammadhara, Visakhapatnam",
            "locality": "Seethammadhara, Visakhapatnam",
            "landmark": "Near Rama Talkies Road, Visakhapatnam",
            "latitude": 17.7218,
            "longitude": 83.3002,
            "municipality": "Visakhapatnam Municipal Corporation",
            "priority": "Critical",
            "status": "Verified",
            "anonymous": False,
            "near_sensitive_location": True,
            "estimated_water_depth": "6 inches",
            "standing_duration_days": 8,
            "assigned_dept": dept_sanitation,
            "officer_name": "K. Suresh Kumar",
            "created_offset_days": 5,
            "sla_offset_hours": 12
        },
        {
            "report_id": "STG-2026-1003",
            "reporter_id": None,
            "reporter_name": "Priya Varma",
            "reporter_phone": "9871122334",
            "issue_category": "Blocked Drain",
            "description": "Concrete stormwater channel choked with plastic waste and silt near Pedda Amiram village road, causing wastewater to back up during morning hours.",
            "original_language": "en",
            "ward": PEDDA_AMIRAM_WARD,
            "locality": PEDDA_AMIRAM_LOCALITY,
            "landmark": PEDDA_AMIRAM_LANDMARK,
            "latitude": PEDDA_AMIRAM_LAT,
            "longitude": PEDDA_AMIRAM_LON,
            "municipality": PEDDA_AMIRAM_MUNICIPALITY,
            "priority": "High",
            "status": "Assigned",
            "anonymous": True,
            "near_sensitive_location": True,
            "estimated_water_depth": "Foot-deep overflow",
            "standing_duration_days": 3,
            "assigned_dept": dept_drainage,
            "officer_name": "T. Naresh (Field Inspector)",
            "created_offset_days": 2,
            "sla_offset_hours": 36
        },
        {
            "report_id": "STG-2026-1004",
            "reporter_id": None,
            "reporter_name": "Mohammed Farooq",
            "reporter_phone": "9882233445",
            "issue_category": "Construction-Site Water",
            "description": "Construction excavation pit left open at Pedda Amiram site. Huge reservoir of dark green standing water, green algae, and heavy mosquito breeding observed.",
            "original_language": "en",
            "ward": PEDDA_AMIRAM_WARD,
            "locality": PEDDA_AMIRAM_LOCALITY,
            "landmark": PEDDA_AMIRAM_LANDMARK,
            "latitude": PEDDA_AMIRAM_LAT,
            "longitude": PEDDA_AMIRAM_LON,
            "municipality": PEDDA_AMIRAM_MUNICIPALITY,
            "priority": "Critical",
            "status": "Under Review",
            "anonymous": False,
            "near_sensitive_location": False,
            "estimated_water_depth": "Over 3 feet deep",
            "standing_duration_days": 14,
            "assigned_dept": None,
            "officer_name": None,
            "created_offset_days": 1,
            "sla_offset_hours": 40
        },
        {
            "report_id": "STG-2026-1005",
            "reporter_id": citizen.id,
            "reporter_name": "Rohan Sharma",
            "reporter_phone": "9876543210",
            "issue_category": "Foul Smell",
            "description": "Stagnant sludge overflowing from damaged manhole near Brindavanam community park in Guntur. Unbearable odor and flies entering nearby homes and commercial establishments.",
            "original_language": "en",
            "state": "Andhra Pradesh",
            "district": "Guntur",
            "ward": "Ward 14 - Brindavanam, Guntur",
            "locality": "Brindavanam, Guntur",
            "landmark": "Near Old Bus Stand, Guntur",
            "latitude": 16.3067,
            "longitude": 80.4365,
            "municipality": "Guntur Municipal Corporation",
            "priority": "High",
            "status": "Resolved",
            "anonymous": False,
            "near_sensitive_location": True,
            "estimated_water_depth": "Sludge layer",
            "standing_duration_days": 5,
            "assigned_dept": dept_drainage,
            "officer_name": "K. Suresh Kumar",
            "created_offset_days": 6,
            "sla_offset_hours": 0,
            "resolution_notes": "Super sucker suction unit deployed. Manhole cover repaired and sealed. Bleaching powder and anti-larval spray completed across 200m perimeter."
        },
        {
            "report_id": "STG-2026-1006",
            "reporter_id": None,
            "reporter_name": "Lakshmi Narayana",
            "reporter_phone": "9845566778",
            "issue_category": "Waterlogging",
            "description": "Continuous waterlogging near the village road in Pedda Amiram preventing auto-rickshaws and two-wheelers from passing. Water depth approx 1.5 feet.",
            "original_language": "te",
            "ward": PEDDA_AMIRAM_WARD,
            "locality": PEDDA_AMIRAM_LOCALITY,
            "landmark": PEDDA_AMIRAM_LANDMARK,
            "latitude": PEDDA_AMIRAM_LAT,
            "longitude": PEDDA_AMIRAM_LON,
            "municipality": PEDDA_AMIRAM_MUNICIPALITY,
            "priority": "Critical",
            "status": "In Progress",
            "anonymous": False,
            "near_sensitive_location": False,
            "estimated_water_depth": "1.5 feet",
            "standing_duration_days": 2,
            "assigned_dept": dept_dewatering,
            "officer_name": "V. Rakesh (Emergency Wing)",
            "created_offset_days": 2,
            "sla_offset_hours": 20
        },
        {
            "report_id": "STG-2026-1007",
            "reporter_id": None,
            "reporter_name": "Venkat Rao",
            "reporter_phone": "9812345678",
            "issue_category": "Stagnant Water",
            "description": "Small depression on roadside in Pedda Amiram accumulating runoff water from nearby fields and market area washing.",
            "original_language": "en",
            "ward": PEDDA_AMIRAM_WARD,
            "locality": PEDDA_AMIRAM_LOCALITY,
            "landmark": PEDDA_AMIRAM_LANDMARK,
            "latitude": PEDDA_AMIRAM_LAT,
            "longitude": PEDDA_AMIRAM_LON,
            "municipality": PEDDA_AMIRAM_MUNICIPALITY,
            "priority": "Medium",
            "status": "Submitted",
            "anonymous": False,
            "near_sensitive_location": False,
            "estimated_water_depth": "3 inches",
            "standing_duration_days": 2,
            "assigned_dept": None,
            "officer_name": None,
            "created_offset_days": 1,
            "sla_offset_hours": 72
        },
        {
            "report_id": "STG-2026-1008",
            "reporter_id": None,
            "reporter_name": "Anil Reddy",
            "reporter_phone": "9701122334",
            "issue_category": "Overflowing Drain",
            "description": "Drain overflowing with household greywater in Jagannaickpur lane near Municipal Market, Kakinada. Pedestrians forced to step in sewage water near dense residential area.",
            "original_language": "hi",
            "state": "Andhra Pradesh",
            "district": "Kakinada",
            "ward": "Ward 8 - Jagannaickpur, Kakinada",
            "locality": "Jagannaickpur, Kakinada",
            "landmark": "Near Municipal Market, Kakinada",
            "latitude": 16.9891,
            "longitude": 82.2475,
            "municipality": "Kakinada Municipal Corporation",
            "priority": "High",
            "status": "Resolved",
            "anonymous": False,
            "near_sensitive_location": True,
            "estimated_water_depth": "5 inches",
            "standing_duration_days": 4,
            "assigned_dept": dept_sanitation,
            "officer_name": "K. Suresh Kumar",
            "created_offset_days": 8,
            "sla_offset_hours": 0,
            "resolution_notes": "Obstruction removed by sanitary workers. High-pressure jetting performed. Chemical larvicide applied in open drain channel."
        }
    ]

    for item in reports_data:
        created_time = now - timedelta(days=item["created_offset_days"])
        sla_time = now + timedelta(hours=item["sla_offset_hours"])
        rep = Report(
            report_id=item["report_id"],
            reporter_id=item["reporter_id"],
            reporter_name=item["reporter_name"],
            reporter_phone=item["reporter_phone"],
            issue_category=item["issue_category"],
            description=item["description"],
            original_language=item["original_language"],
            state=item.get("state", "Andhra Pradesh"),
            district=item.get("district", "West Godavari"),
            municipality=item.get("municipality", "Pedda Amiram Gram Panchayat"),
            ward=item["ward"],
            locality=item["locality"],
            landmark=item["landmark"],
            latitude=item["latitude"],
            longitude=item["longitude"],
            priority=item["priority"],
            status=item["status"],
            anonymous=item["anonymous"],
            near_sensitive_location=item["near_sensitive_location"],
            estimated_water_depth=item["estimated_water_depth"],
            standing_duration_days=item["standing_duration_days"],
            assigned_department_id=item["assigned_dept"].id if item["assigned_dept"] else None,
            assigned_officer_name=item["officer_name"],
            sla_due_date=sla_time,
            resolution_timestamp=now - timedelta(days=1) if item["status"] == "Resolved" else None,
            resolution_notes=item.get("resolution_notes"),
            created_at=created_time,
            updated_at=now
        )
        db.add(rep)
        db.commit()
        db.refresh(rep)

        # Initial submission timeline
        t1 = ReportTimeline(
            report_id=rep.id,
            actor_name=item["reporter_name"],
            actor_role="Citizen",
            event_type="submitted",
            previous_status=None,
            new_status="Submitted",
            public_message=f"Report logged with {rep.priority} priority in {rep.ward}.",
            created_at=created_time
        )
        db.add(t1)

        # Subsequent timelines depending on status
        if rep.status in ["Verified", "Assigned", "In Progress", "Resolved"]:
            t2 = ReportTimeline(
                report_id=rep.id,
                actor_name="K. Suresh Kumar",
                actor_role="Ward Officer",
                event_type="verified",
                previous_status="Submitted",
                new_status="Verified",
                public_message="On-site inspection completed. Vector risk confirmed.",
                internal_note="High mosquito density observed. Recommend rapid larvicide and suction dewatering.",
                created_at=created_time + timedelta(hours=4)
            )
            db.add(t2)

        if rep.status in ["Assigned", "In Progress", "Resolved"]:
            dept_name = item["assigned_dept"].name if item["assigned_dept"] else "Sanitation Division"
            t3 = ReportTimeline(
                report_id=rep.id,
                actor_name="Dr. Ananya Reddy",
                actor_role="Municipal Admin",
                event_type="assigned",
                previous_status="Verified",
                new_status="Assigned",
                public_message=f"Work order issued to {dept_name}. Field officer assigned.",
                internal_note="Target turnaround: 24 hours.",
                created_at=created_time + timedelta(hours=8)
            )
            db.add(t3)

        if rep.status in ["In Progress", "Resolved"]:
            t4 = ReportTimeline(
                report_id=rep.id,
                actor_name=item["officer_name"] or "Field Officer",
                actor_role="Ward Officer",
                event_type="in_progress",
                previous_status="Assigned",
                new_status="In Progress",
                public_message="De-watering crew and suction machinery deployed on site. Clearing blocked conduit.",
                internal_note="Crew equipped with 10HP suction pump and Temephos 50% EC larvicide.",
                created_at=created_time + timedelta(hours=14)
            )
            db.add(t4)

        if rep.status == "Resolved":
            t5 = ReportTimeline(
                report_id=rep.id,
                actor_name=item["officer_name"] or "Field Officer",
                actor_role="Ward Officer",
                event_type="resolved",
                previous_status="In Progress",
                new_status="Resolved",
                public_message=f"Resolved: {item.get('resolution_notes')}",
                internal_note="Site inspected post-drainage. Free of standing water and mosquito larvae.",
                created_at=now - timedelta(days=1)
            )
            db.add(t5)

        db.commit()

    print("Demo data seeded successfully with 8 reports, 4 departments, and 5 users.")
