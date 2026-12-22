NICHES = [
    "Food",
    "Fashion",
    "Fitness",
    "Travel",
    "Lifestyle",
    "Beauty",
    "Music & Entertainment",
    "Tech & Gadgets",
]

RELATED_NICHES: dict[str, set[str]] = {
    "Food": {"Lifestyle", "Travel"},
    "Fashion": {"Beauty", "Lifestyle"},
    "Fitness": {"Lifestyle", "Food"},
    "Travel": {"Food", "Lifestyle"},
    "Lifestyle": {"Food", "Fashion", "Beauty", "Travel", "Fitness"},
    "Beauty": {"Fashion", "Lifestyle"},
    "Music & Entertainment": {"Lifestyle"},
    "Tech & Gadgets": {"Lifestyle", "Music & Entertainment"},
}

INDUSTRIES = [
    "Food & Cafe",
    "Fashion & Apparel",
    "Fitness & Wellness",
    "Beauty & Salon",
    "Hospitality & Travel",
    "D2C & Lifestyle",
    "Events & Entertainment",
    "Retail & Local Business",
]

LANGUAGES = [
    "Hindi",
    "Marathi",
    "English",
    "Hinglish",
    "Gujarati",
    "Tamil",
    "Telugu",
    "Kannada",
]

CITIES = [
    {"city": "Nagpur", "state": "Maharashtra"},
    {"city": "Pune", "state": "Maharashtra"},
    {"city": "Mumbai", "state": "Maharashtra"},
    {"city": "Nashik", "state": "Maharashtra"},
    {"city": "Aurangabad", "state": "Maharashtra"},
    {"city": "Thane", "state": "Maharashtra"},
    {"city": "Kolhapur", "state": "Maharashtra"},
    {"city": "Bengaluru", "state": "Karnataka"},
    {"city": "Delhi", "state": "Delhi"},
    {"city": "Hyderabad", "state": "Telangana"},
    {"city": "Remote / Any", "state": "Any"},
]

DELIVERABLE_TYPES = [
    {"value": "ig_reel", "label": "Instagram Reel"},
    {"value": "ig_story", "label": "Instagram Story"},
    {"value": "ig_post", "label": "Instagram Post"},
    {"value": "yt_short", "label": "YouTube Short"},
    {"value": "yt_video", "label": "YouTube Video"},
    {"value": "other", "label": "Other"},
]

COMPENSATION_TYPES = [
    {"value": "fixed", "label": "Fixed budget"},
    {"value": "range", "label": "Budget range"},
    {"value": "product", "label": "Product exchange"},
    {"value": "paid_plus_product", "label": "Paid + product"},
    {"value": "negotiable", "label": "Negotiable"},
]

INDUSTRY_TO_IMAGE_KEY = {
    "Food & Cafe": "category.cafe",
    "Fashion & Apparel": "category.fashion",
    "Fitness & Wellness": "category.fitness",
    "Beauty & Salon": "category.beauty",
    "Hospitality & Travel": "category.travel",
    "D2C & Lifestyle": "category.fashion",
    "Events & Entertainment": "hero.studio",
    "Retail & Local Business": "hero.studio",
}

DEMO_ACCOUNT_PASSWORD = "Demo@12345"
