import argparse
from datetime import timedelta
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.core.constants import DEMO_ACCOUNT_PASSWORD
from app.core.security import hash_password
from app.db.base import Base, utcnow
from app.db.session import SessionLocal, engine
from app.models.entities import (
    ActivityLog,
    BrandProfile,
    Campaign,
    CampaignApplication,
    CampaignMetric,
    Collaboration,
    ContentSubmission,
    CreatorProfile,
    Deliverable,
    Feedback,
    Invitation,
    Message,
    Notification,
    PaymentRecord,
    Proposal,
    ReferenceMaterial,
    SavedCampaign,
    SavedCreator,
    User,
)


def seed_database(db: Session, reset: bool = False) -> dict[str, int]:
    settings = get_settings()
    if settings.APP_ENV != "development" or not settings.ENABLE_DEMO_ACCOUNTS:
        raise RuntimeError("Sample seeding is available only in development when demo accounts are enabled.")

    if reset:
        Base.metadata.drop_all(bind=engine)
        Base.metadata.create_all(bind=engine)

    existing_demo = db.query(User).filter(User.email == "brand@demo.collabos.ai").first()
    if existing_demo and not reset:
        return {
            "brands": db.query(BrandProfile).filter_by(is_sample=True).count(),
            "creators": db.query(CreatorProfile).filter_by(is_sample=True).count(),
            "campaigns": db.query(Campaign).filter_by(is_sample=True).count(),
            "applications": db.query(CampaignApplication).filter_by(is_sample=True).count(),
            "collaborations": db.query(Collaboration).filter_by(is_sample=True).count(),
        }

    now = utcnow()
    demo_pw = hash_password(DEMO_ACCOUNT_PASSWORD)

    # 5 Brands (invented names; first is the demo brand account)
    brand_specs = [
        {
            "email": "brand@demo.collabos.ai",
            "full_name": "Rohan Deshmukh",
            "city": "Nagpur",
            "state": "Maharashtra",
            "business_name": "Orange City Roasters",
            "category": "Food & Cafe",
            "description": "Specialty coffee bar and artisan bakery in Dharampeth, Nagpur known for pour-overs, cold brews, and seasonal brunch plates.",
            "location": "Dharampeth, Nagpur, Maharashtra",
            "website": "https://orangecityroasters.example.com",
            "social_url": "https://instagram.com/orangecityroasters_sample",
            "contact_person": "Rohan Deshmukh",
            "contact_phone": "+91-98230-00101",
            "cover_url": "/images/food.jpg",
        },
        {
            "email": "brand.vastra@demo.collabos.ai",
            "full_name": "Meera Kulkarni",
            "city": "Pune",
            "state": "Maharashtra",
            "business_name": "Vastra Loom Studio",
            "category": "Fashion & Apparel",
            "description": "Contemporary handloom ethnic and fusion wear label crafting breathable cotton kurtas and festive silhouettes in Pune.",
            "location": "Koregaon Park, Pune, Maharashtra",
            "website": "https://vastraloom.example.com",
            "social_url": "https://instagram.com/vastraloom_sample",
            "contact_person": "Meera Kulkarni",
            "contact_phone": "+91-98230-00102",
            "cover_url": "/images/fashion.jpg",
        },
        {
            "email": "brand.pulse@demo.collabos.ai",
            "full_name": "Vikram Joshi",
            "city": "Nagpur",
            "state": "Maharashtra",
            "business_name": "IronPulse Functional Gym",
            "category": "Fitness & Wellness",
            "description": "Strength, mobility, and HIIT training studio in Civil Lines, Nagpur with certified nutrition and recovery programs.",
            "location": "Civil Lines, Nagpur, Maharashtra",
            "website": "https://ironpulsegym.example.com",
            "social_url": "https://instagram.com/ironpulsegym_sample",
            "contact_person": "Vikram Joshi",
            "contact_phone": "+91-98230-00103",
            "cover_url": "/images/fitness.jpg",
        },
        {
            "email": "brand.aura@demo.collabos.ai",
            "full_name": "Snehal Patwardhan",
            "city": "Mumbai",
            "state": "Maharashtra",
            "business_name": "Aura Botanica Salon",
            "category": "Beauty & Salon",
            "description": "Clean skincare facials, botanical hair rituals, and bridal styling lounge located in Bandra West, Mumbai.",
            "location": "Bandra West, Mumbai, Maharashtra",
            "website": "https://aurabotanica.example.com",
            "social_url": "https://instagram.com/aurabotanica_sample",
            "contact_person": "Snehal Patwardhan",
            "contact_phone": "+91-98230-00104",
            "cover_url": "/images/beauty.jpg",
        },
        {
            "email": "brand.sahyadri@demo.collabos.ai",
            "full_name": "Aditya Gokhale",
            "city": "Nashik",
            "state": "Maharashtra",
            "business_name": "Sahyadri Valley Retreat",
            "category": "Hospitality & Travel",
            "description": "Boutique hillside eco-resort and vineyard stay near Igatpuri and Nashik offering weekend wellness getaways.",
            "location": "Trimbak Road, Nashik, Maharashtra",
            "website": "https://sahyadriretreat.example.com",
            "social_url": "https://instagram.com/sahyadriretreat_sample",
            "contact_person": "Aditya Gokhale",
            "contact_phone": "+91-98230-00105",
            "cover_url": "/images/travel.jpg",
        },
    ]

    brand_users: list[User] = []
    for spec in brand_specs:
        u = User(
            email=spec["email"],
            password_hash=demo_pw,
            full_name=spec["full_name"],
            role="brand",
            city=spec["city"],
            state=spec["state"],
            is_sample=True,
        )
        db.add(u)
        db.flush()
        bp = BrandProfile(
            user_id=u.id,
            business_name=spec["business_name"],
            category=spec["category"],
            description=spec["description"],
            location=spec["location"],
            website=spec["website"],
            social_url=spec["social_url"],
            contact_person=spec["contact_person"],
            contact_phone=spec["contact_phone"],
            cover_url=spec["cover_url"],
            is_verified=False,
            is_sample=True,
        )
        db.add(bp)
        brand_users.append(u)

    # 12 Creators (first is the demo creator account)
    creator_specs = [
        {
            "email": "creator@demo.collabos.ai",
            "full_name": "Aarav Saoji",
            "display_name": "Aarav Eats Nagpur",
            "niche": "Food",
            "secondary_niches": ["Lifestyle"],
            "city": "Nagpur",
            "state": "Maharashtra",
            "instagram_url": "https://instagram.com/aaraveats_sample",
            "youtube_url": "https://youtube.com/@aaraveats_sample",
            "followers": 24500,
            "avg_views": 18200,
            "engagement_rate": 5.4,
            "languages": ["Hindi", "Marathi", "English"],
            "starting_budget": 4500,
            "bio": "Exploring Nagpur street food, specialty cafes, and authentic Vidarbha kitchens through crisp 45-second storytelling reels.",
            "collab_preferences": "Paid + tasting invites, cafe launches, menu showcases",
            "audience_info": {"age_range": "18-30", "top_city": "Nagpur", "gender_split": "54% Female / 46% Male"},
            "portfolio_links": ["https://instagram.com/reel/sample-nagpur-cafe", "https://youtube.com/shorts/sample-brunch"],
            "avatar_url": "/images/food.jpg",
        },
        {
            "email": "creator.ananya@demo.collabos.ai",
            "full_name": "Ananya Bhosale",
            "display_name": "Ananya Styles",
            "niche": "Fashion",
            "secondary_niches": ["Beauty", "Lifestyle"],
            "city": "Pune",
            "state": "Maharashtra",
            "instagram_url": "https://instagram.com/ananyastyles_sample",
            "youtube_url": "",
            "followers": 42000,
            "avg_views": 29000,
            "engagement_rate": 4.9,
            "languages": ["English", "Marathi", "Hindi"],
            "starting_budget": 8000,
            "bio": "Handloom styling, workwear capsules, and budget festive lookbooks from Pune.",
            "collab_preferences": "Paid reels, lookbook carousels, studio try-ons",
            "audience_info": {"age_range": "20-34", "top_city": "Pune", "gender_split": "78% Female / 22% Male"},
            "portfolio_links": ["https://instagram.com/reel/sample-handloom-lookbook"],
            "avatar_url": "/images/fashion.jpg",
        },
        {
            "email": "creator.kabir@demo.collabos.ai",
            "full_name": "Kabir Nimbalkar",
            "display_name": "Kabir Lift & Fuel",
            "niche": "Fitness",
            "secondary_niches": ["Food", "Lifestyle"],
            "city": "Nagpur",
            "state": "Maharashtra",
            "instagram_url": "https://instagram.com/kabirlifts_sample",
            "youtube_url": "https://youtube.com/@kabirlifts_sample",
            "followers": 19800,
            "avg_views": 14500,
            "engagement_rate": 6.1,
            "languages": ["Hindi", "English"],
            "starting_budget": 4000,
            "bio": "Natural strength athlete sharing home-cooked protein recipes, gym form breakdowns, and endurance challenges in Nagpur.",
            "collab_preferences": "Gym reviews, sportswear, protein & cafe nutrition",
            "audience_info": {"age_range": "18-29", "top_city": "Nagpur", "gender_split": "68% Male / 32% Female"},
            "portfolio_links": ["https://youtube.com/shorts/sample-hiit-nagpur"],
            "avatar_url": "/images/fitness.jpg",
        },
        {
            "email": "creator.riya@demo.collabos.ai",
            "full_name": "Riya Chitale",
            "display_name": "Riya Roams",
            "niche": "Travel",
            "secondary_niches": ["Food", "Lifestyle"],
            "city": "Mumbai",
            "state": "Maharashtra",
            "instagram_url": "https://instagram.com/riyaroams_sample",
            "youtube_url": "https://youtube.com/@riyaroams_sample",
            "followers": 68000,
            "avg_views": 41000,
            "engagement_rate": 4.3,
            "languages": ["English", "Hindi", "Marathi"],
            "starting_budget": 12000,
            "bio": "Weekend escapes across the Western Ghats, boutique stays, and honest travel itineraries.",
            "collab_preferences": "Hosted staycations, travel gear, regional tourism",
            "audience_info": {"age_range": "22-35", "top_city": "Mumbai", "gender_split": "58% Female / 42% Male"},
            "portfolio_links": ["https://youtube.com/watch?v=sample-sahyadri"],
            "avatar_url": "/images/travel.jpg",
        },
        {
            "email": "creator.tanvi@demo.collabos.ai",
            "full_name": "Tanvi Gadkari",
            "display_name": "Tanvi Glow Journal",
            "niche": "Beauty",
            "secondary_niches": ["Fashion"],
            "city": "Mumbai",
            "state": "Maharashtra",
            "instagram_url": "https://instagram.com/tanviglow_sample",
            "youtube_url": "",
            "followers": 31500,
            "avg_views": 22400,
            "engagement_rate": 5.7,
            "languages": ["Hindi", "English"],
            "starting_budget": 6500,
            "bio": "Ingredient-first skincare routines, salon facial vlogs, and humid-weather hair care.",
            "collab_preferences": "Salon experiences, skincare routines, product reels",
            "audience_info": {"age_range": "19-32", "top_city": "Mumbai", "gender_split": "84% Female / 16% Male"},
            "portfolio_links": ["https://instagram.com/reel/sample-glow-routine"],
            "avatar_url": "/images/beauty.jpg",
        },
        {
            "email": "creator.pranav@demo.collabos.ai",
            "full_name": "Pranav Wankhede",
            "display_name": "Pranav Unplugged",
            "niche": "Music & Entertainment",
            "secondary_niches": ["Lifestyle"],
            "city": "Nagpur",
            "state": "Maharashtra",
            "instagram_url": "https://instagram.com/pranavunplugged_sample",
            "youtube_url": "https://youtube.com/@pranavunplugged_sample",
            "followers": 15200,
            "avg_views": 11800,
            "engagement_rate": 6.4,
            "languages": ["Hindi", "Marathi", "Hinglish"],
            "starting_budget": 3500,
            "bio": "Acoustic indie sessions, local open-mic highlights, and cafe gig vlogs from Central India.",
            "collab_preferences": "Cafe live evenings, music events, audio gear",
            "audience_info": {"age_range": "18-26", "top_city": "Nagpur", "gender_split": "52% Male / 48% Female"},
            "portfolio_links": ["https://youtube.com/watch?v=sample-acoustic"],
            "avatar_url": "/images/studio.jpg",
        },
        {
            "email": "creator.ishaan@demo.collabos.ai",
            "full_name": "Ishaan Kulkarni",
            "display_name": "Nashik Plate Chronicles",
            "niche": "Food",
            "secondary_niches": ["Travel"],
            "city": "Nashik",
            "state": "Maharashtra",
            "instagram_url": "https://instagram.com/nashikplate_sample",
            "youtube_url": "",
            "followers": 12400,
            "avg_views": 9600,
            "engagement_rate": 5.8,
            "languages": ["Marathi", "Hindi"],
            "starting_budget": 3000,
            "bio": "Misal trails, vineyard brunches, and hidden family kitchens in Nashik & Igatpuri.",
            "collab_preferences": "Restaurant launches, resort dining, barter + fee",
            "audience_info": {"age_range": "20-34", "top_city": "Nashik", "gender_split": "50% Female / 50% Male"},
            "portfolio_links": ["https://instagram.com/reel/sample-nashik-brunch"],
            "avatar_url": "/images/food.jpg",
        },
        {
            "email": "creator.sana@demo.collabos.ai",
            "full_name": "Sana Sheikh",
            "display_name": "Sana Everyday",
            "niche": "Lifestyle",
            "secondary_niches": ["Food", "Fashion"],
            "city": "Aurangabad",
            "state": "Maharashtra",
            "instagram_url": "https://instagram.com/sanaeveryday_sample",
            "youtube_url": "https://youtube.com/@sanaeveryday_sample",
            "followers": 28000,
            "avg_views": 19500,
            "engagement_rate": 5.1,
            "languages": ["Hindi", "English", "Hinglish"],
            "starting_budget": 5500,
            "bio": "Day-in-the-life reels, creative desk setups, and regional boutique discoveries in Aurangabad.",
            "collab_preferences": "Lifestyle D2C, cafes, heritage stays",
            "audience_info": {"age_range": "19-30", "top_city": "Aurangabad", "gender_split": "66% Female / 34% Male"},
            "portfolio_links": ["https://instagram.com/reel/sample-day-in-life"],
            "avatar_url": "/images/studio.jpg",
        },
        {
            "email": "creator.devika@demo.collabos.ai",
            "full_name": "Devika Rane",
            "display_name": "Devika Moves",
            "niche": "Fitness",
            "secondary_niches": ["Lifestyle"],
            "city": "Pune",
            "state": "Maharashtra",
            "instagram_url": "https://instagram.com/devikamoves_sample",
            "youtube_url": "https://youtube.com/@devikamoves_sample",
            "followers": 35600,
            "avg_views": 24800,
            "engagement_rate": 5.5,
            "languages": ["English", "Marathi"],
            "starting_budget": 7000,
            "bio": "Pilates, mobility flows, and mindful morning routines for busy founders and students.",
            "collab_preferences": "Wellness studios, activewear, healthy cafes",
            "audience_info": {"age_range": "21-35", "top_city": "Pune", "gender_split": "74% Female / 26% Male"},
            "portfolio_links": ["https://youtube.com/shorts/sample-mobility"],
            "avatar_url": "/images/fitness.jpg",
        },
        {
            "email": "creator.omkar@demo.collabos.ai",
            "full_name": "Omkar Shinde",
            "display_name": "Omkar Frame & Trail",
            "niche": "Travel",
            "secondary_niches": ["Tech & Gadgets"],
            "city": "Nagpur",
            "state": "Maharashtra",
            "instagram_url": "https://instagram.com/omkarframe_sample",
            "youtube_url": "https://youtube.com/@omkarframe_sample",
            "followers": 21900,
            "avg_views": 16400,
            "engagement_rate": 4.8,
            "languages": ["Hindi", "Marathi", "English"],
            "starting_budget": 5000,
            "bio": "Wildlife safaris around Vidarbha, cinematic weekend vlogs, and camera gear breakdowns.",
            "collab_preferences": "Resorts, travel brands, local hospitality",
            "audience_info": {"age_range": "20-34", "top_city": "Nagpur", "gender_split": "61% Male / 39% Female"},
            "portfolio_links": ["https://youtube.com/watch?v=sample-vidarbha-trail"],
            "avatar_url": "/images/travel.jpg",
        },
        {
            "email": "creator.mehak@demo.collabos.ai",
            "full_name": "Mehak Kapoor",
            "display_name": "Mehak Wardrobe",
            "niche": "Fashion",
            "secondary_niches": ["Lifestyle"],
            "city": "Nagpur",
            "state": "Maharashtra",
            "instagram_url": "https://instagram.com/mehakwardrobe_sample",
            "youtube_url": "",
            "followers": 16800,
            "avg_views": 13100,
            "engagement_rate": 6.0,
            "languages": ["Hindi", "English"],
            "starting_budget": 4000,
            "bio": "College-to-work styling, local boutique hauls, and seasonal fabric guides.",
            "collab_preferences": "Apparel try-ons, festive edits, salon collabs",
            "audience_info": {"age_range": "18-27", "top_city": "Nagpur", "gender_split": "80% Female / 20% Male"},
            "portfolio_links": ["https://instagram.com/reel/sample-festive-edit"],
            "avatar_url": "/images/fashion.jpg",
        },
        {
            "email": "creator.rohit@demo.collabos.ai",
            "full_name": "Rohit Mahajan",
            "display_name": "Rohit Tech & Brew",
            "niche": "Tech & Gadgets",
            "secondary_niches": ["Food", "Lifestyle"],
            "city": "Pune",
            "state": "Maharashtra",
            "instagram_url": "https://instagram.com/rohittechbrew_sample",
            "youtube_url": "https://youtube.com/@rohittechbrew_sample",
            "followers": 51000,
            "avg_views": 34000,
            "engagement_rate": 4.6,
            "languages": ["English", "Hindi", "Hinglish"],
            "starting_budget": 9500,
            "bio": "Creator productivity gear, coffee-desk setups, and honest gadget reviews for Indian remote workers.",
            "collab_preferences": "Cafes with coworking, tech accessories, D2C",
            "audience_info": {"age_range": "21-35", "top_city": "Pune", "gender_split": "72% Male / 28% Female"},
            "portfolio_links": ["https://youtube.com/watch?v=sample-desk-setup"],
            "avatar_url": "/images/studio.jpg",
        },
    ]

    creator_users: list[User] = []
    for spec in creator_specs:
        u = User(
            email=spec["email"],
            password_hash=demo_pw,
            full_name=spec["full_name"],
            role="creator",
            city=spec["city"],
            state=spec["state"],
            is_sample=True,
        )
        db.add(u)
        db.flush()
        cp = CreatorProfile(
            user_id=u.id,
            display_name=spec["display_name"],
            niche=spec["niche"],
            secondary_niches=spec["secondary_niches"],
            city=spec["city"],
            state=spec["state"],
            instagram_url=spec["instagram_url"],
            youtube_url=spec["youtube_url"],
            followers=spec["followers"],
            avg_views=spec["avg_views"],
            engagement_rate=spec["engagement_rate"],
            stats_source="self_reported",
            languages=spec["languages"],
            collab_preferences=spec["collab_preferences"],
            audience_info=spec["audience_info"],
            portfolio_links=spec["portfolio_links"],
            starting_budget=spec["starting_budget"],
            bio=spec["bio"],
            avatar_url=spec["avatar_url"],
            is_verified=False,
            is_sample=True,
        )
        db.add(cp)
        creator_users.append(u)

    # 6 Campaigns (5 published, 1 closed)
    campaign_specs = [
        {
            "brand_idx": 0,
            "title": "Winter Pour-Over & Brunch Launch Reels",
            "description": "Showcase our new single-origin pour-over flight and sourdough brunch menu at our Dharampeth cafe. Looking for authentic food storytelling and warm morning cafe vibes.",
            "industry": "Food & Cafe",
            "objective": "Store Footfall & Menu Launch",
            "product_service": "Winter Artisan Brunch & Pour-Over Flight",
            "target_audience": "Coffee lovers & young professionals in Nagpur (18-32)",
            "preferred_niche": "Food",
            "city": "Nagpur",
            "state": "Maharashtra",
            "platform": "instagram",
            "min_followers": 10000,
            "max_followers": 60000,
            "language": "Hindi",
            "min_engagement_rate": 4.0,
            "deliverables": [
                {"type": "ig_reel", "quantity": 1, "description": "45-sec cafe tasting & ambiance reel"},
                {"type": "ig_story", "quantity": 3, "description": "Behind-the-bar pour-over stories with location tag"},
            ],
            "compensation_type": "paid_plus_product",
            "budget_min": 4500,
            "budget_max": 6500,
            "product_details": "Complimentary brunch tasting for two + gift coffee bag",
            "app_days": 14,
            "start_days": 16,
            "sub_days": 22,
            "pub_days": 26,
            "status": "published",
            "cover_image_key": "category.cafe",
        },
        {
            "brand_idx": 0,
            "title": "Acoustic Coffee Evenings — Nagpur Creators",
            "description": "Highlight our Friday acoustic evenings and cold-brew mocktails. Open to food, music, and lifestyle creators based in Nagpur.",
            "industry": "Food & Cafe",
            "objective": "Weekend Event Awareness",
            "product_service": "Friday Acoustic Nights & Cold Brew Bar",
            "target_audience": "College students & indie music fans in Nagpur",
            "preferred_niche": "Lifestyle",
            "city": "Nagpur",
            "state": "Maharashtra",
            "platform": "both",
            "min_followers": 8000,
            "max_followers": 50000,
            "language": "Hinglish",
            "min_engagement_rate": 3.5,
            "deliverables": [
                {"type": "ig_reel", "quantity": 1, "description": "Evening atmosphere & drink highlight reel"},
                {"type": "yt_short", "quantity": 1, "description": "Short clip of the live acoustic set"},
            ],
            "compensation_type": "fixed",
            "budget_min": 5000,
            "budget_max": 5000,
            "product_details": "",
            "app_days": 10,
            "start_days": 12,
            "sub_days": 18,
            "pub_days": 21,
            "status": "published",
            "cover_image_key": "hero.studio",
        },
        {
            "brand_idx": 1,
            "title": "Festive Handloom Capsule Lookbook",
            "description": "Style two breathable handloom kurta sets from our new Pune studio drop with everyday accessories and natural daylight transitions.",
            "industry": "Fashion & Apparel",
            "objective": "D2C Collection Launch",
            "product_service": "Handloom Cotton Kurta Capsule",
            "target_audience": "Women 22-36 across Maharashtra interested in slow fashion",
            "preferred_niche": "Fashion",
            "city": "Pune",
            "state": "Maharashtra",
            "platform": "instagram",
            "min_followers": 15000,
            "max_followers": 80000,
            "language": "English",
            "min_engagement_rate": 4.2,
            "deliverables": [
                {"type": "ig_reel", "quantity": 2, "description": "2 styling transition reels"},
                {"type": "ig_post", "quantity": 1, "description": "4-frame carousel with fabric closeups"},
            ],
            "compensation_type": "range",
            "budget_min": 6000,
            "budget_max": 9500,
            "product_details": "Two complimentary kurta sets shipped to creator",
            "app_days": 18,
            "start_days": 20,
            "sub_days": 28,
            "pub_days": 33,
            "status": "published",
            "cover_image_key": "category.fashion",
        },
        {
            "brand_idx": 2,
            "title": "30-Day Strength & Mobility Challenge",
            "description": "Document a trainer-led functional strength session and recovery zone tour at IronPulse Civil Lines, Nagpur.",
            "industry": "Fitness & Wellness",
            "objective": "Membership Trial Signups",
            "product_service": "Functional Fitness & Recovery Pass",
            "target_audience": "Fitness enthusiasts in Nagpur (20-35)",
            "preferred_niche": "Fitness",
            "city": "Nagpur",
            "state": "Maharashtra",
            "platform": "both",
            "min_followers": 10000,
            "max_followers": 60000,
            "language": "Hindi",
            "min_engagement_rate": 4.5,
            "deliverables": [
                {"type": "ig_reel", "quantity": 1, "description": "Workout breakdown reel"},
                {"type": "yt_short", "quantity": 1, "description": "Mobility tips Short filmed at the studio"},
            ],
            "compensation_type": "fixed",
            "budget_min": 5500,
            "budget_max": 5500,
            "product_details": "3-month studio membership included",
            "app_days": 12,
            "start_days": 14,
            "sub_days": 21,
            "pub_days": 25,
            "status": "published",
            "cover_image_key": "category.fitness",
        },
        {
            "brand_idx": 3,
            "title": "Botanical Hydra-Glow Ritual Experience",
            "description": "Visit our Bandra salon for a clean botanical facial ritual and share an honest step-by-step review.",
            "industry": "Beauty & Salon",
            "objective": "Salon Booking Growth",
            "product_service": "60-Min Botanical Hydra-Glow Facial",
            "target_audience": "Skincare-conscious audiences in Mumbai",
            "preferred_niche": "Beauty",
            "city": "Mumbai",
            "state": "Maharashtra",
            "platform": "instagram",
            "min_followers": 20000,
            "max_followers": 90000,
            "language": "English",
            "min_engagement_rate": 4.0,
            "deliverables": [
                {"type": "ig_reel", "quantity": 1, "description": "Before/after ritual walkthrough reel"},
                {"type": "ig_story", "quantity": 4, "description": "Q&A and booking link stories"},
            ],
            "compensation_type": "negotiable",
            "budget_min": 6000,
            "budget_max": 10000,
            "product_details": "Full complimentary ritual + botanical travel kit",
            "app_days": 15,
            "start_days": 17,
            "sub_days": 24,
            "pub_days": 28,
            "status": "published",
            "cover_image_key": "category.beauty",
        },
        {
            "brand_idx": 4,
            "title": "Monsoon Vineyard & Eco-Stay Vlog (Past Edition)",
            "description": "Weekend storytelling staycation near Igatpuri & Nashik featuring farm-to-table meals and valley trails.",
            "industry": "Hospitality & Travel",
            "objective": "Seasonal Bookings",
            "product_service": "2N/3D Eco-Villa Staycation",
            "target_audience": "Mumbai & Pune weekend travellers",
            "preferred_niche": "Travel",
            "city": "Nashik",
            "state": "Maharashtra",
            "platform": "youtube",
            "min_followers": 15000,
            "max_followers": 100000,
            "language": "Hindi",
            "min_engagement_rate": 3.8,
            "deliverables": [
                {"type": "yt_video", "quantity": 1, "description": "6-8 minute staycation & trail vlog"},
            ],
            "compensation_type": "product",
            "budget_min": 0,
            "budget_max": 4000,
            "product_details": "Hosted 2-night villa stay for two with all meals",
            "app_days": -20,
            "start_days": -15,
            "sub_days": -8,
            "pub_days": -4,
            "status": "closed",
            "cover_image_key": "category.travel",
        },
    ]

    campaigns: list[Campaign] = []
    for spec in campaign_specs:
        c = Campaign(
            brand_id=brand_users[spec["brand_idx"]].id,
            title=spec["title"],
            description=spec["description"],
            industry=spec["industry"],
            objective=spec["objective"],
            product_service=spec["product_service"],
            target_audience=spec["target_audience"],
            preferred_niche=spec["preferred_niche"],
            city=spec["city"],
            state=spec["state"],
            platform=spec["platform"],
            min_followers=spec["min_followers"],
            max_followers=spec["max_followers"],
            language=spec["language"],
            min_engagement_rate=spec["min_engagement_rate"],
            deliverables=spec["deliverables"],
            compensation_type=spec["compensation_type"],
            budget_min=spec["budget_min"],
            budget_max=spec["budget_max"],
            product_details=spec["product_details"],
            application_deadline=now + timedelta(days=spec["app_days"]),
            start_date=now + timedelta(days=spec["start_days"]),
            submission_deadline=now + timedelta(days=spec["sub_days"]),
            publication_deadline=now + timedelta(days=spec["pub_days"]),
            status=spec["status"],
            cover_image_key=spec["cover_image_key"],
            is_sample=True,
        )
        db.add(c)
        db.flush()
        campaigns.append(c)

    # Applications (5+ across varied statuses + 3 that become Collaborations)
    # 1) Demo Creator applied to Campaign 0 -> Accepted -> Collaboration (Submitted with revision history!)
    app_c0_demo = CampaignApplication(
        campaign_id=campaigns[0].id,
        creator_id=creator_users[0].id,
        status="accepted",
        proposed_price=5500,
        content_concept="Morning sunlight pour-over ASMR hook + sourdough brunch plating montage + Nagpur cafe recommendation CTA.",
        proposed_deliverables="1 Instagram Reel (45s) + 3 Stories with location tag",
        expected_timeline="Deliver draft within 4 days of cafe visit",
        portfolio_links=["https://instagram.com/reel/sample-nagpur-cafe"],
        is_sample=True,
    )
    # 2) Creator 5 (Pranav) applied to Campaign 1 -> Accepted -> Collaboration (In Production)
    app_c1_pranav = CampaignApplication(
        campaign_id=campaigns[1].id,
        creator_id=creator_users[5].id,
        status="accepted",
        proposed_price=5000,
        content_concept="Live acoustic snippet blended with cold-brew pour shots and audience reactions.",
        proposed_deliverables="1 Instagram Reel + 1 YouTube Short",
        expected_timeline="5 days after Friday acoustic set",
        portfolio_links=["https://youtube.com/watch?v=sample-acoustic"],
        is_sample=True,
    )
    # 3) Demo Creator applied to Campaign 5 (Travel/Food crossover or Campaign 3) -> Let's give Demo Brand a Completed collaboration too!
    # Let's make Creator 2 (Kabir) on Campaign 0 (or Campaign 3) Completed, OR Demo Creator on Campaign 1 Completed so both Demo accounts see rich history!
    # Actually let's check: Demo Brand owns campaigns[0] and campaigns[1].
    # If Demo Brand owns campaigns[0] (creator=creator_users[0], status=submitted) AND campaigns[1] (creator=creator_users[5], status=in_production)
    # AND let's also create a 3rd collaboration on campaigns[0] or campaigns[1] with creator_users[6] or creator_users[2] that is `completed` with payments and metrics!
    # Even better: let's have Demo Creator also be in a `completed` collab or `in_production` collab? Wait: Unique(campaign_id, creator_id).
    # So:
    # Collab 1: campaign[0] (Orange City Roasters = Demo Brand) + creator_users[0] (Demo Creator) -> status: `submitted` (with revision history!)
    # Collab 2: campaign[1] (Orange City Roasters = Demo Brand) + creator_users[5] (Pranav) -> status: `in_production`
    # Collab 3: campaign[5] (Sahyadri Valley Retreat) + creator_users[0] (Demo Creator) -> status: `completed` (with full payments & metrics!)
    #Wait: let's also ensure Demo Brand has metrics/payments in Collab 1 or an extra collab? No, README says "Collaborations: 3 at different stages: one In Production, one Submitted (revision history present), one Published/Completed with payments and metrics". Having Collab 1 (Demo Brand + Demo Creator, Submitted with revision history), Collab 2 (Demo Brand + Pranav, In Production), Collab 3 (Sahyadri Retreat + Demo Creator, Completed with payments & metrics) means BOTH Demo Brand and Demo Creator immediately see active collaborations, payments, and analytics!

    app_c5_demo = CampaignApplication(
        campaign_id=campaigns[5].id,
        creator_id=creator_users[0].id,
        status="accepted",
        proposed_price=4000,
        content_concept="Farm-to-table breakfast & Sahyadri valley trail food & stay story.",
        proposed_deliverables="1 YouTube Vlog + IG highlight stories",
        expected_timeline="Published within 7 days of stay",
        portfolio_links=["https://youtube.com/shorts/sample-brunch"],
        is_sample=True,
    )

    # Plus 5 non-accepted applications across statuses (applied, shortlisted, negotiating, rejected)
    app_extra_1 = CampaignApplication(
        campaign_id=campaigns[0].id,
        creator_id=creator_users[7].id,  # Sana - applied
        status="applied",
        proposed_price=5500,
        content_concept="Cozy morning coffee & journaling reel from Dharampeth.",
        proposed_deliverables="1 IG Reel + 3 Stories",
        expected_timeline="Within 5 days",
        portfolio_links=["https://instagram.com/reel/sample-day-in-life"],
        is_sample=True,
    )
    app_extra_2 = CampaignApplication(
        campaign_id=campaigns[0].id,
        creator_id=creator_users[6].id,  # Ishaan - shortlisted
        status="shortlisted",
        proposed_price=4800,
        content_concept="Pour-over tasting notes breakdown in Marathi & Hindi.",
        proposed_deliverables="1 IG Reel + 2 Stories",
        expected_timeline="Within 4 days",
        portfolio_links=["https://instagram.com/reel/sample-nashik-brunch"],
        is_sample=True,
    )
    app_extra_3 = CampaignApplication(
        campaign_id=campaigns[1].id,
        creator_id=creator_users[0].id,  # Demo creator - negotiating on campaign 1
        status="negotiating",
        proposed_price=5500,
        content_concept="Evening cold brew tasting paired with acoustic night highlights.",
        proposed_deliverables="1 IG Reel + 1 YT Short",
        expected_timeline="3 days after Friday event",
        portfolio_links=["https://instagram.com/reel/sample-nagpur-cafe"],
        is_sample=True,
    )
    app_extra_4 = CampaignApplication(
        campaign_id=campaigns[2].id,
        creator_id=creator_users[1].id,  # Ananya - shortlisted
        status="shortlisted",
        proposed_price=8500,
        content_concept="3-way styling reel showing handloom kurta from office to dinner.",
        proposed_deliverables="2 IG Reels + 1 Carousel",
        expected_timeline="7 days post garment delivery",
        portfolio_links=["https://instagram.com/reel/sample-handloom-lookbook"],
        is_sample=True,
    )
    app_extra_5 = CampaignApplication(
        campaign_id=campaigns[3].id,
        creator_id=creator_users[10].id,  # Mehak - rejected
        status="rejected",
        proposed_price=4500,
        content_concept="Gym outfit transition video.",
        proposed_deliverables="1 IG Reel",
        expected_timeline="5 days",
        portfolio_links=["https://instagram.com/reel/sample-festive-edit"],
        rejection_reason="Looking for creators primarily focused on strength and functional fitness routines.",
        is_sample=True,
    )

    for a in [app_c0_demo, app_c1_pranav, app_c5_demo, app_extra_1, app_extra_2, app_extra_3, app_extra_4, app_extra_5]:
        db.add(a)
    db.flush()

    # Negotiation proposals on negotiating application
    db.add(
        Proposal(
            application_id=app_extra_3.id,
            author_id=creator_users[0].id,
            author_role="creator",
            amount=5500,
            terms="1 IG Reel + 1 YT Short + raw vertical b-roll clips",
            message="Including raw b-roll clips for your cafe page along with the main deliverables.",
            status="proposed",
            is_sample=True,
        )
    )
    db.add(
        Proposal(
            application_id=app_extra_3.id,
            author_id=brand_users[0].id,
            author_role="brand",
            amount=5000,
            terms="1 IG Reel + 1 YT Short + complimentary cold brew flight",
            message="Our fixed cash budget is ₹5,000 plus complimentary drinks for your crew.",
            status="countered",
            is_sample=True,
        )
    )

    # Collaboration 1: Submitted (with revision history)
    collab1 = Collaboration(
        campaign_id=campaigns[0].id,
        brand_id=brand_users[0].id,
        creator_id=creator_users[0].id,
        application_id=app_c0_demo.id,
        status="submitted",
        agreed_amount=5500,
        compensation_type="paid_plus_product",
        product_details="Complimentary brunch tasting for two + coffee bag",
        advance_amount=2000,
        deliverables_summary="1 Instagram Reel (45s) + 3 Instagram Stories",
        started_at=now - timedelta(days=5),
        is_sample=True,
    )
    # Collaboration 2: In Production
    collab2 = Collaboration(
        campaign_id=campaigns[1].id,
        brand_id=brand_users[0].id,
        creator_id=creator_users[5].id,
        application_id=app_c1_pranav.id,
        status="in_production",
        agreed_amount=5000,
        compensation_type="fixed",
        product_details="",
        advance_amount=2500,
        deliverables_summary="1 Instagram Reel + 1 YouTube Short",
        started_at=now - timedelta(days=2),
        is_sample=True,
    )
    # Collaboration 3: Completed with payments and metrics
    collab3 = Collaboration(
        campaign_id=campaigns[5].id,
        brand_id=brand_users[4].id,
        creator_id=creator_users[0].id,
        application_id=app_c5_demo.id,
        status="completed",
        agreed_amount=4000,
        compensation_type="product",
        product_details="Hosted 2-night eco-villa stay + ₹4,000 travel reimbursement",
        advance_amount=2000,
        deliverables_summary="1 YouTube Staycation & Food Vlog",
        publication_url="https://youtube.com/watch?v=sample-sahyadri-vlog",
        published_at=now - timedelta(days=6),
        completion_note="All deliverables published, metrics logged, and reimbursement settled.",
        started_at=now - timedelta(days=14),
        completed_at=now - timedelta(days=3),
        is_sample=True,
    )
    db.add_all([collab1, collab2, collab3])
    db.flush()

    # Deliverables
    d1a = Deliverable(
        collaboration_id=collab1.id,
        type="ig_reel",
        description="45-sec pour-over & brunch montage",
        quantity=1,
        due_date=now + timedelta(days=3),
        status="submitted",
        is_sample=True,
    )
    d1b = Deliverable(
        collaboration_id=collab1.id,
        type="ig_story",
        description="3 behind-the-bar stories with cafe tag",
        quantity=3,
        due_date=now + timedelta(days=4),
        status="in_progress",
        is_sample=True,
    )
    d2a = Deliverable(
        collaboration_id=collab2.id,
        type="ig_reel",
        description="Acoustic night & cold brew highlight reel",
        quantity=1,
        due_date=now + timedelta(days=5),
        status="in_progress",
        is_sample=True,
    )
    d3a = Deliverable(
        collaboration_id=collab3.id,
        type="yt_video",
        description="6-min Sahyadri eco-villa & local breakfast vlog",
        quantity=1,
        due_date=now - timedelta(days=7),
        status="approved",
        is_sample=True,
    )
    db.add_all([d1a, d1b, d2a, d3a])
    db.flush()

    # Reference materials
    db.add_all([
        ReferenceMaterial(
            collaboration_id=collab1.id,
            title="Winter Menu Tasting Notes & Shot List",
            url="https://orangecityroasters.example.com/brief/winter-brunch",
            notes="Please highlight the orange-zest cold brew and sourdough avocado toast.",
            added_by=brand_users[0].id,
            is_sample=True,
        ),
        ReferenceMaterial(
            collaboration_id=collab2.id,
            title="Friday Acoustic Lineup & Lighting Guide",
            url="https://orangecityroasters.example.com/brief/acoustic-friday",
            notes="Best warm corner lighting is near the vinyl shelf between 7:30 PM and 8:30 PM.",
            added_by=brand_users[0].id,
            is_sample=True,
        ),
    ])

    # Versioned submissions & revision history on collab1
    sub1_v1 = ContentSubmission(
        collaboration_id=collab1.id,
        deliverable_id=d1a.id,
        version=1,
        content_url="https://drive.google.com/file/d/sample-winter-brunch-v1",
        notes="First cut with morning lighting and natural pour-over audio.",
        status="revision_requested",
        submitted_at=now - timedelta(days=3),
        reviewed_at=now - timedelta(days=2),
        is_sample=True,
    )
    sub1_v2 = ContentSubmission(
        collaboration_id=collab1.id,
        deliverable_id=d1a.id,
        version=2,
        content_url="https://drive.google.com/file/d/sample-winter-brunch-v2",
        notes="Updated opening 3-second hook with close-up pour shot and clearer Dharampeth address overlay.",
        status="submitted",
        submitted_at=now - timedelta(days=1),
        is_sample=True,
    )
    sub3_v1 = ContentSubmission(
        collaboration_id=collab3.id,
        deliverable_id=d3a.id,
        version=1,
        content_url="https://drive.google.com/file/d/sample-sahyadri-final",
        notes="Full 7-minute vlog edit ready for review.",
        status="approved",
        submitted_at=now - timedelta(days=8),
        reviewed_at=now - timedelta(days=7),
        is_sample=True,
    )
    db.add_all([sub1_v1, sub1_v2, sub3_v1])
    db.flush()

    db.add_all([
        Feedback(
            submission_id=sub1_v1.id,
            author_id=brand_users[0].id,
            kind="revision_request",
            body="Great energy! Could we open with the steaming pour-over closeup in the first 3 seconds and add 'Dharampeth, Nagpur' in the caption overlay?",
            is_sample=True,
        ),
        Feedback(
            submission_id=sub3_v1.id,
            author_id=brand_users[4].id,
            kind="approval",
            body="Loved the valley drone shots and breakfast showcase. Approved for publication!",
            is_sample=True,
        ),
    ])

    # Payments
    db.add_all([
        PaymentRecord(
            collaboration_id=collab1.id,
            kind="advance",
            amount=2000,
            due_date=now - timedelta(days=4),
            paid_on=now - timedelta(days=4),
            transaction_reference="SAMPLE-UPI-9012",
            invoice_status="acknowledged",
            note="40% advance recorded upon kickoff",
            recorded_by=brand_users[0].id,
            is_sample=True,
        ),
        PaymentRecord(
            collaboration_id=collab2.id,
            kind="advance",
            amount=2500,
            due_date=now - timedelta(days=1),
            paid_on=now - timedelta(days=1),
            transaction_reference="SAMPLE-UPI-9045",
            invoice_status="issued",
            note="50% advance recorded",
            recorded_by=brand_users[0].id,
            is_sample=True,
        ),
        PaymentRecord(
            collaboration_id=collab3.id,
            kind="advance",
            amount=2000,
            due_date=now - timedelta(days=12),
            paid_on=now - timedelta(days=12),
            transaction_reference="SAMPLE-NEFT-4410",
            invoice_status="acknowledged",
            note="Travel advance",
            recorded_by=brand_users[4].id,
            is_sample=True,
        ),
        PaymentRecord(
            collaboration_id=collab3.id,
            kind="final",
            amount=2000,
            due_date=now - timedelta(days=3),
            paid_on=now - timedelta(days=3),
            transaction_reference="SAMPLE-NEFT-4499",
            invoice_status="acknowledged",
            note="Final travel settlement after vlog publication",
            recorded_by=brand_users[4].id,
            is_sample=True,
        ),
    ])

    # Metrics on collab3
    db.add_all([
        CampaignMetric(
            collaboration_id=collab3.id,
            deliverable_id=d3a.id,
            views=24800,
            reach=19400,
            likes=1620,
            comments=142,
            shares=210,
            saves=315,
            source="manual_creator_reported",
            recorded_by=creator_users[0].id,
            recorded_on=now - timedelta(days=4),
            note="48-hour post-publication snapshot (manually entered)",
            is_sample=True,
        ),
        CampaignMetric(
            collaboration_id=collab3.id,
            deliverable_id=d3a.id,
            views=31200,
            reach=24100,
            likes=2050,
            comments=185,
            shares=265,
            saves=410,
            source="manual_creator_reported",
            recorded_by=creator_users[0].id,
            recorded_on=now - timedelta(days=2),
            note="7-day cumulative snapshot (manually entered)",
            is_sample=True,
        ),
    ])

    # Messages & Activity logs
    db.add_all([
        Message(
            collaboration_id=collab1.id,
            sender_id=brand_users[0].id,
            body="Welcome aboard Aarav! Looking forward to the Winter Brunch reel.",
            is_sample=True,
        ),
        Message(
            collaboration_id=collab1.id,
            sender_id=creator_users[0].id,
            body="Thanks Rohan! Uploaded v2 with the revised 3-second pour-over opening hook.",
            is_sample=True,
        ),
        Message(
            collaboration_id=collab2.id,
            sender_id=brand_users[0].id,
            body="Stage setup starts at 7 PM this Friday — feel free to arrive 30 minutes early for soundcheck b-roll.",
            is_sample=True,
        ),
    ])

    db.add_all([
        ActivityLog(
            actor_id=creator_users[0].id,
            entity_type="collaboration",
            entity_id=collab1.id,
            action="submission_uploaded",
            from_status="revision_requested",
            to_status="submitted",
            metadata_json={"version": 2},
            timestamp=now - timedelta(days=1),
            is_sample=True,
        ),
        ActivityLog(
            actor_id=brand_users[0].id,
            entity_type="collaboration",
            entity_id=collab2.id,
            action="status_transition",
            from_status="accepted",
            to_status="in_production",
            metadata_json={},
            timestamp=now - timedelta(days=2),
            is_sample=True,
        ),
        ActivityLog(
            actor_id=brand_users[4].id,
            entity_type="collaboration",
            entity_id=collab3.id,
            action="status_transition",
            from_status="published",
            to_status="completed",
            metadata_json={"note": "Completed cleanly"},
            timestamp=now - timedelta(days=3),
            is_sample=True,
        ),
    ])

    # Invitations, Shortlist, Saved Campaigns, Notifications
    db.add(
        Invitation(
            campaign_id=campaigns[0].id,
            brand_id=brand_users[0].id,
            creator_id=creator_users[2].id,
            message="Hi Kabir, we are launching a high-protein breakfast bowl alongside our winter coffee menu. Would love to collaborate!",
            offered_amount=5000,
            status="pending",
            is_sample=True,
        )
    )
    db.add(
        Invitation(
            campaign_id=campaigns[1].id,
            brand_id=brand_users[0].id,
            creator_id=creator_users[0].id,
            message="Would you like to cover our Friday acoustic coffee evening too?",
            offered_amount=5000,
            status="pending",
            is_sample=True,
        )
    )
    db.add(SavedCreator(brand_id=brand_users[0].id, creator_id=creator_users[0].id, note="Strong Nagpur food audience", is_sample=True))
    db.add(SavedCreator(brand_id=brand_users[0].id, creator_id=creator_users[2].id, note="Great Nagpur fitness crossover", is_sample=True))
    db.add(SavedCampaign(creator_id=creator_users[0].id, campaign_id=campaigns[3].id, is_sample=True))

    db.add_all([
        Notification(
            user_id=brand_users[0].id,
            type="submission",
            title="New content submission (v2)",
            body="Aarav Eats Nagpur uploaded v2 for Winter Pour-Over & Brunch Launch Reels.",
            link=f"/brand/collaborations/{collab1.id}",
            is_read=False,
            is_sample=True,
        ),
        Notification(
            user_id=brand_users[0].id,
            type="application",
            title="New campaign application",
            body="Sana Everyday applied to Winter Pour-Over & Brunch Launch Reels.",
            link=f"/brand/campaigns/{campaigns[0].id}",
            is_read=False,
            is_sample=True,
        ),
        Notification(
            user_id=creator_users[0].id,
            type="invitation",
            title="New brand invitation",
            body="Orange City Roasters invited you to Acoustic Coffee Evenings — Nagpur Creators.",
            link="/creator/invitations",
            is_read=False,
            is_sample=True,
        ),
        Notification(
            user_id=creator_users[0].id,
            type="negotiation",
            title="Counter-proposal received",
            body="Orange City Roasters countered with ₹5,000 for Acoustic Coffee Evenings.",
            link="/creator/applications",
            is_read=False,
            is_sample=True,
        ),
    ])

    db.commit()
    return {
        "brands": len(brand_users),
        "creators": len(creator_users),
        "campaigns": len(campaigns),
        "applications": 8,
        "collaborations": 3,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed CollabOS AI database with sample data.")
    parser.add_argument("--reset", action="store_true", help="Drop and recreate tables before seeding.")
    args = parser.parse_args()
    with SessionLocal() as db:
        summary = seed_database(db, reset=args.reset)
        print(f"Seeded CollabOS AI sample data: {summary}")


if __name__ == "__main__":
    main()
