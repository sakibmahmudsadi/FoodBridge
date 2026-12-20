# New Volunteer Features

## 1. Proof of delivery photo
- `POST /delivery-records/assignments/:assignmentId/report` now accepts
  multipart form-data with an optional image field named `proofPhoto`
  (image only, max 5 MB). Old JSON requests still work.
- Photo is saved in `uploads/delivery-proofs/` and served at
  `/uploads/delivery-proofs/<filename>`. The path is stored in the new
  `proof_photo_path` column and returned as `proofPhotoPath`.

## 2. Ratings & badges
- `POST /delivery-records/:id/rating` (NGO) — rate a CONFIRMED delivery,
  body `{ "stars": 1-5, "comment": "optional" }`. One rating per delivery.
- `GET /volunteers/:id/ratings` (NGO/admin) — average rating + list.
- Badges are computed in stats: First Delivery, 10/25/50/100 Deliveries,
  Top Rated (average >= 4.5 with at least 5 ratings).

## 3. Delivery history & stats
- `GET /volunteers/me/history` (volunteer) — own deliveries with donation
  title, quantity, unit, status, proof photo, stars received.
- `GET /volunteers/me/stats` (volunteer) — total confirmed deliveries,
  quantity by unit, estimated hours, average rating, badges.
- `GET /volunteers/:id/stats` (NGO/admin) — same for any volunteer.

## Database note
New table `volunteer_ratings` and new column `delivery_records.proof_photo_path`.
Run once with `DB_SYNC=true` (dev) or create a migration for production.
