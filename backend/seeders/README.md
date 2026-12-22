# Database Seeder

This folder contains the database seeding script for creating sample/demo data for the CollabOS AI platform.

## Running the Seeder

From the project root:
```bash
./scripts/seed.sh              # Seed with existing data (no reset)
./scripts/seed.sh --reset      # Drop all tables and reseed
```

Or directly:
```bash
cd backend
.venv/Scripts/python.exe -m seeders.seed           # No reset
.venv/Scripts/python.exe -m seeders.seed --reset     # With reset
```

## What the Seeder Creates

### Users & Profiles

**5 Brand Accounts** (is_sample=True):
1. **brand@demo.collabos.ai** (Demo Brand) - Orange City Roasters (Food & Cafe, Nagpur)
2. **brand.vastra@demo.collabos.ai** - Vastra Loom Studio (Fashion & Apparel, Pune)
3. **brand.pulse@demo.collabos.ai** - IronPulse Functional Gym (Fitness & Wellness, Nagpur)
4. **brand.aura@demo.collabos.ai** - Aura Botanica Salon (Beauty & Salon, Mumbai)
5. **brand.sahyadri@demo.collabos.ai** - Sahyadri Valley Retreat (Hospitality & Travel, Nashik)

All brands have:
- User account with hashed password (Demo@12345)
- BrandProfile with business details, category, location, contact info
- is_sample=True flag for easy filtering

**12 Creator Accounts** (is_sample=True):
1. **creator@demo.collabos.ai** (Demo Creator) - Aarav Eats Nagpur (Food, 24.5K followers)
2. **creator.ananya@demo.collabos.ai** - Ananya Styles (Fashion, 42K followers)
3. **creator.kabir@demo.collabos.ai** - Kabir Lift & Fuel (Fitness, 19.8K followers)
4. **creator.riya@demo.collabos.ai** - Riya Roams (Travel, 68K followers)
5. **creator.tanvi@demo.collabos.ai** - Tanvi Glow Journal (Beauty, 31.5K followers)
6. **creator.pranav@demo.collabos.ai** - Pranav Unplugged (Music & Entertainment, 15.2K followers)
7. **creator.ishaan@demo.collabos.ai** - Nashik Plate Chronicles (Food, 12.4K followers)
8. **creator.sana@demo.collabos.ai** - Sana Everyday (Lifestyle, 28K followers)
9. **creator.devika@demo.collabos.ai** - Devika Moves (Fitness, 35.6K followers)
10. **creator.omkar@demo.collabos.ai** - Omkar Frame & Trail (Travel, 21.9K followers)
11. **creator.mehak@demo.collabos.ai** - Mehak Wardrobe (Fashion, 16.8K followers)
12. **creator.rohit@demo.collabos.ai** - Rohit Tech & Brew (Tech & Gadgets, 51K followers)

All creators have:
- User account with hashed password (Demo@12345)
- CreatorProfile with niche, social metrics, languages, budget, bio
- is_sample=True flag for easy filtering

### Campaigns

**6 Campaigns** (5 published, 1 closed):
1. **Winter Pour-Over & Brunch Launch Reels** - Orange City Roasters (published)
2. **Acoustic Coffee Evenings — Nagpur Creators** - Orange City Roasters (published)
3. **Festive Handloom Capsule Lookbook** - Vastra Loom Studio (published)
4. **30-Day Strength & Mobility Challenge** - IronPulse Functional Gym (published)
5. **Botanical Hydra-Glow Ritual Experience** - Aura Botanica Salon (published)
6. **Monsoon Vineyard & Eco-Stay Vlog (Past Edition)** - Sahyadri Valley Retreat (closed)

Each campaign includes:
- Full campaign details (title, description, objective, target audience)
- Deliverables specification (type, quantity, description)
- Compensation type and budget ranges
- Application/start/submission/publication deadlines
- Platform preference (instagram, youtube, or both)

### Campaign Applications

**8 Applications** across various statuses:
- **accepted**: 3 (became collaborations)
- **applied**: 1
- **shortlisted**: 2
- **negotiating**: 1 (with 2 proposal entries)
- **rejected**: 1 (with rejection reason)

### Collaborations

**3 Collaborations** at different stages:

1. **Collab 1** (Submitted with revision history):
   - Demo Brand + Demo Creator
   - Campaign: Winter Pour-Over & Brunch Launch Reels
   - Status: submitted
   - 2 content submission versions (v1 revision requested, v2 submitted)
   - 2 feedback entries
   - 1 advance payment recorded
   - 2 deliverables (1 submitted, 1 in_progress)
   - 2 messages exchanged
   - 1 reference material

2. **Collab 2** (In Production):
   - Demo Brand + Pranav Unplugged
   - Campaign: Acoustic Coffee Evenings
   - Status: in_production
   - 1 advance payment recorded
   - 1 deliverable in_progress
   - 1 message exchanged
   - 1 reference material

3. **Collab 3** (Completed with payments & metrics):
   - Sahyadri Valley Retreat + Demo Creator
   - Campaign: Monsoon Vineyard & Eco-Stay Vlog
   - Status: completed
   - 2 payments (advance + final)
   - 2 metric snapshots (48-hour and 7-day)
   - 1 approved content submission
   - 1 approved feedback

### Additional Entities

- **Deliverables**: 4 total across collaborations
- **Reference Materials**: 2 (brief documents)
- **Content Submissions**: 3 (with version history)
- **Feedback**: 2 (1 revision request, 1 approval)
- **Payment Records**: 4 (2 advances on collab1 & collab2, 2 payments on collab3)
- **Campaign Metrics**: 2 metric snapshots on completed collab
- **Messages**: 3 messages across collaborations
- **Activity Logs**: 3 status transition/activity entries
- **Invitations**: 2 pending brand invitations
- **Saved Creators**: 2 saved by Demo Brand
- **Saved Campaigns**: 1 saved by Demo Creator
- **Notifications**: 4 unread notifications
- **Proposals**: 2 negotiation proposals on one application

## Summary

After running the seeder, the database will contain:
- **17 Users** (5 brands + 12 creators)
- **5 Brand Profiles**
- **12 Creator Profiles**
- **6 Campaigns**
- **8 Campaign Applications**
- **3 Collaborations**
- Plus all related entities (deliverables, submissions, payments, metrics, messages, etc.)

All sample data is marked with `is_sample=True` for easy filtering and cleanup in production.
