from datetime import datetime, timedelta, timezone
from secrets import token_urlsafe
from hashlib import sha256
from hmac import compare_digest
from collections import defaultdict, deque
from time import monotonic
from pathlib import Path
from fastapi.responses import FileResponse
from fastapi import FastAPI, Depends, HTTPException, Query, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from sqlalchemy import and_, inspect, text
from .database import Base, engine, get_db, settings, SessionLocal
from .models import Admin, AuditLog, Bike, Booking, RentalRoute, Review, GalleryImage, ContactMessage
from .schemas import LoginIn, PasswordChange, TokenOut, BikeOut, BikeUpdate, BikeCreate, BookingCreate, BookingOut, BookingCreated, BookingLookupIn, StatusUpdate, RouteOut, RouteCreate, RouteUpdate, ReviewCreate, ReviewOut, GalleryImageCreate, GalleryImageOut, ContactMessageCreate, ContactMessageOut
from .security import hash_password, verify_password, create_access_token, current_admin

app = FastAPI(title="MTB Adventure Rental API", version="1.0.0")
_request_windows: dict[str, deque[float]] = defaultdict(deque)

@app.middleware("http")
async def limit_sensitive_requests(request: Request, call_next):
    limits = {"/api/admin/login": (8, 60), "/api/bookings": (12, 60), "/api/bookings/lookup": (12, 60), "/api/reviews": (8, 60), "/api/contact": (8, 60)}
    limit = limits.get(request.url.path)
    if request.method == "POST" and limit:
        maximum, seconds = limit
        client = request.client.host if request.client else "unknown"
        key = f"{client}:{request.url.path}"
        now = monotonic()
        window = _request_windows[key]
        while window and now - window[0] >= seconds:
            window.popleft()
        if len(window) >= maximum:
            return JSONResponse(status_code=429, content={"detail": "Too many requests. Please try again shortly."}, headers={"Retry-After": str(seconds)})
        window.append(now)
    return await call_next(request)
UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")
FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if (FRONTEND_DIST / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="frontend-assets")
origins = [x.strip() for x in settings.cors_origins.split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

def seed():
    Base.metadata.create_all(bind=engine)
    # Add fields introduced after the first SQLite version without dropping user data.
    additions = {
        "bikes": {
            "frame_size": "VARCHAR(80) NOT NULL DEFAULT 'To be confirmed'",
            "wheel_size": "VARCHAR(80) NOT NULL DEFAULT 'To be confirmed'",
            "features": "TEXT NOT NULL DEFAULT ''",
        },
        "bookings": {
            "customer_message": "TEXT NOT NULL DEFAULT ''",
            "lookup_token_hash": "VARCHAR(64) NOT NULL DEFAULT ''",
        },
        "routes": {
            "photo_url": "VARCHAR(500) NOT NULL DEFAULT ''",
            "difficulty": "VARCHAR(80) NOT NULL DEFAULT 'To be verified'",
            "road_condition": "VARCHAR(160) NOT NULL DEFAULT 'To be verified'",
            "terrain": "VARCHAR(160) NOT NULL DEFAULT 'To be verified'",
            "best_time": "VARCHAR(160) NOT NULL DEFAULT 'To be verified'",
            "safety_note": "TEXT NOT NULL DEFAULT 'Check local conditions before riding.'",
        },
    }
    with engine.begin() as connection:
        for table, columns in additions.items():
            existing = {column["name"] for column in inspect(connection).get_columns(table)}
            for name, definition in columns.items():
                if name not in existing:
                    connection.execute(text(f"ALTER TABLE {table} ADD COLUMN {name} {definition}"))
    db = SessionLocal()
    try:
        if not db.query(Admin).filter(Admin.email == settings.admin_email).first():
            db.add(Admin(email=settings.admin_email, password_hash=hash_password(settings.admin_password)))
        if db.query(Bike).count() == 0:
            db.add_all([
                Bike(name="MTB Bike 01", model="Mountain bike", description="A comfortable bike for exploring local roads and trails. Update specifications before publishing.", gears="To be confirmed", image_url="", active=True),
                Bike(name="MTB Bike 02", model="Mountain bike", description="A second bike for friends and paired rides. Update specifications before publishing.", gears="To be confirmed", image_url="", active=True)
            ])
        if db.query(RentalRoute).count() == 0:
            db.add(RentalRoute(title="Chota Balu to Bada Balu", start_location="Chota Balu", end_location="Bada Balu",
                description="Explore this route at a safe pace. Verify access, road surface, distance, traffic and local conditions before riding.",
                distance_note="To be verified", duration_note="To be verified",
                map_url="https://www.google.com/maps/search/?api=1&query=Chota+Balu+to+Bada+Balu+Andaman"))
        db.commit()
    finally:
        db.close()

def record_admin_action(db: Session, admin: Admin, action: str, record_type: str = "", record_id: int | str = ""):
    db.add(AuditLog(admin_id=admin.id, action=action, record_type=record_type, record_id=str(record_id)))

@app.on_event("startup")
def on_startup():
    if settings.environment.lower() == "production":
        if len(settings.secret_key) < 32 or settings.secret_key in ["unsafe-development-key", "replace-this-with-a-long-random-secret-before-running"] or settings.secret_key.lower().startswith(("generate-", "replace-this-placeholder", "change-me")):
            raise RuntimeError("Production requires a unique SECRET_KEY of at least 32 characters.")
        if settings.admin_password == "ChangeMe-Immediately-123!":
            raise RuntimeError("Set a private ADMIN_PASSWORD before starting in production.")
    seed()
    if settings.environment.lower() == "production":
        with SessionLocal() as db:
            admin = db.query(Admin).filter(Admin.email == settings.admin_email).first()
            if admin and verify_password("ChangeMe-Immediately-123!", admin.password_hash):
                raise RuntimeError("The saved admin password is still the example password. Change it in /admin before production startup.")

@app.get("/")
def health():
    index = FRONTEND_DIST / "index.html"
    if index.is_file():
        return FileResponse(index)
    return {"message": "MTB Adventure Rental API is running"}

@app.get("/health")
def health_check():
    return {"status": "ok"}

@app.get("/api/bikes", response_model=list[BikeOut])
def list_bikes(db: Session = Depends(get_db)):
    return db.query(Bike).filter(Bike.active == True).order_by(Bike.id).all()

@app.get("/api/routes", response_model=list[RouteOut])
def list_routes(db: Session = Depends(get_db)):
    return db.query(RentalRoute).filter(RentalRoute.active == True).all()

def calculate_price(bike: Bike, hours: float):
    # Price remains unset until configured by the owner.
    if hours <= 1 and bike.hourly_rate is not None:
        return bike.hourly_rate
    if hours <= 2 and bike.hourly_rate is not None:
        return bike.hourly_rate * hours
    if hours <= 6 and bike.half_day_rate is not None:
        return bike.half_day_rate
    if hours <= 24 and bike.full_day_rate is not None:
        return bike.full_day_rate
    if bike.hourly_rate is not None:
        return bike.hourly_rate * hours
    return None

def ensure_no_conflict(db: Session, bike_id: int, start_at: datetime, end_at: datetime):
    conflicts = db.query(Booking).filter(
        Booking.bike_id == bike_id,
        Booking.status.in_(["pending", "approved"]),
        Booking.start_at < end_at,
        Booking.end_at > start_at
    ).first()
    if conflicts:
        raise HTTPException(status_code=409, detail="This bicycle is already requested for part of that time. Please choose another time or bike.")

@app.post("/api/bookings", response_model=BookingCreated)
def create_booking(payload: BookingCreate, db: Session = Depends(get_db)):
    bike = db.query(Bike).filter(Bike.id == payload.bike_id, Bike.active == True).first()
    if not bike:
        raise HTTPException(status_code=404, detail="Bicycle not found or unavailable")
    start = payload.start_at
    if start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
    start = start.astimezone(timezone.utc)
    if start < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Choose a future pickup time")
    end = start + timedelta(hours=payload.duration_hours)
    ensure_no_conflict(db, bike.id, start, end)
    lookup_token = token_urlsafe(32)
    booking = Booking(reference="MTB-" + token_urlsafe(5).upper().replace("-", "")[:8],
        bike_id=bike.id, customer_name=payload.customer_name.strip(), phone=payload.phone.strip(),
        email=str(payload.email) if payload.email else None, start_at=start, end_at=end,
        duration_hours=payload.duration_hours, quoted_price=calculate_price(bike, payload.duration_hours), status="pending",
        customer_message=payload.customer_message.strip(), lookup_token_hash=sha256(lookup_token.encode()).hexdigest())
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return BookingCreated.model_validate(booking).model_copy(update={"lookup_token": lookup_token})

@app.post("/api/bookings/lookup", response_model=BookingOut)
def lookup_booking(payload: BookingLookupIn, db: Session = Depends(get_db)):
    booking = db.query(Booking).filter(Booking.reference == payload.reference.strip().upper()).first()
    token_hash = sha256(payload.lookup_token.encode()).hexdigest()
    if not booking or not booking.lookup_token_hash or not compare_digest(booking.lookup_token_hash, token_hash):
        raise HTTPException(status_code=404, detail="Booking not found. Check your reference and private access code.")
    return booking

@app.post("/api/bookings/{reference}/cancel", response_model=BookingOut)
def cancel_booking(reference: str, payload: BookingLookupIn, db: Session = Depends(get_db)):
    booking = db.query(Booking).filter(Booking.reference == reference.strip().upper()).first()
    token_hash = sha256(payload.lookup_token.encode()).hexdigest()
    if not booking or not booking.lookup_token_hash or not compare_digest(booking.lookup_token_hash, token_hash):
        raise HTTPException(status_code=404, detail="Booking not found. Check your reference and private access code.")
    if booking.status not in ["pending", "approved"]:
        raise HTTPException(status_code=409, detail=f"A {booking.status} booking cannot be cancelled.")
    booking.status = "cancelled"
    db.commit()
    db.refresh(booking)
    return booking

@app.post("/api/admin/login", response_model=TokenOut)
def admin_login(payload: LoginIn, db: Session = Depends(get_db)):
    admin = db.query(Admin).filter(Admin.email == payload.email).first()
    if not admin or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    record_admin_action(db, admin, "admin.login")
    db.commit()
    return TokenOut(access_token=create_access_token(admin.email, admin.password_hash))

@app.post("/api/admin/change-password")
def admin_change_password(payload: PasswordChange, db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    if not verify_password(payload.current_password, admin.password_hash):
        raise HTTPException(status_code=403, detail="Current password is incorrect")
    if payload.new_password == payload.current_password:
        raise HTTPException(status_code=422, detail="Choose a different new password")
    admin.password_hash = hash_password(payload.new_password)
    record_admin_action(db, admin, "admin.password_changed", "admin", admin.id)
    db.commit()
    return {"message": "Admin password changed."}

@app.get("/api/admin/bookings", response_model=list[BookingOut])
def admin_bookings(status: str | None = None, search: str | None = None, start_from: datetime | None = None, start_to: datetime | None = None, db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    query = db.query(Booking)
    if status:
        if status not in ["pending", "approved", "rejected", "cancelled", "completed"]:
            raise HTTPException(status_code=400, detail="Invalid booking status filter")
        query = query.filter(Booking.status == status)
    if search:
        query = query.filter((Booking.reference.ilike(f"%{search.strip()}%")) | (Booking.customer_name.ilike(f"%{search.strip()}%")) | (Booking.phone.ilike(f"%{search.strip()}%")))
    if start_from:
        query = query.filter(Booking.start_at >= start_from)
    if start_to:
        query = query.filter(Booking.start_at <= start_to)
    return query.order_by(Booking.created_at.desc()).all()

@app.patch("/api/admin/bookings/{booking_id}", response_model=BookingOut)
def update_booking(booking_id: int, payload: StatusUpdate, db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    if payload.status not in ["approved", "rejected", "pending", "cancelled", "completed"]:
        raise HTTPException(status_code=400, detail="Invalid booking status")
    booking = db.query(Booking).filter(Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    if payload.status == "approved":
        ensure_no_conflict(db, booking.bike_id, booking.start_at, booking.end_at)
    booking.status = payload.status
    record_admin_action(db, admin, f"booking.{payload.status}", "booking", booking.id)
    db.commit()
    db.refresh(booking)
    return booking

@app.get("/api/admin/bikes", response_model=list[BikeOut])
def admin_bikes(db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    return db.query(Bike).order_by(Bike.id).all()

@app.patch("/api/admin/bikes/{bike_id}", response_model=BikeOut)
def update_bike(bike_id: int, payload: BikeUpdate, db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    bike = db.query(Bike).filter(Bike.id == bike_id).first()
    if not bike:
        raise HTTPException(status_code=404, detail="Bicycle not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(bike, key, value)
    record_admin_action(db, admin, "bike.updated", "bike", bike.id)
    db.commit()
    db.refresh(bike)
    return bike

@app.post("/api/admin/bikes", response_model=BikeOut, status_code=201)
def add_bike(payload: BikeCreate, db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    bike = Bike(**payload.model_dump())
    db.add(bike)
    db.flush()
    record_admin_action(db, admin, "bike.created", "bike", bike.id)
    db.commit()
    db.refresh(bike)
    return bike

@app.delete("/api/admin/bikes/{bike_id}", status_code=204)
def delete_bike(bike_id: int, db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    bike = db.query(Bike).filter(Bike.id == bike_id).first()
    if not bike:
        raise HTTPException(status_code=404, detail="Bicycle not found")
    if db.query(Booking).filter(Booking.bike_id == bike_id).first():
        raise HTTPException(status_code=409, detail="This bicycle has booking history. Mark it unavailable instead of deleting it.")
    db.delete(bike)
    record_admin_action(db, admin, "bike.deleted", "bike", bike_id)
    db.commit()

@app.post("/api/admin/routes", response_model=RouteOut)
def add_route(payload: RouteCreate, db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    route = RentalRoute(**payload.model_dump())
    db.add(route)
    db.flush()
    record_admin_action(db, admin, "route.created", "route", route.id)
    db.commit()
    db.refresh(route)
    return route

@app.get("/api/admin/routes", response_model=list[RouteOut])
def admin_routes(db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    return db.query(RentalRoute).order_by(RentalRoute.id).all()

@app.patch("/api/admin/routes/{route_id}", response_model=RouteOut)
def update_route(route_id: int, payload: RouteUpdate, db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    route = db.query(RentalRoute).filter(RentalRoute.id == route_id).first()
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(route, key, value)
    record_admin_action(db, admin, "route.updated", "route", route.id)
    db.commit()
    db.refresh(route)
    return route

@app.delete("/api/admin/routes/{route_id}", status_code=204)
def delete_route(route_id: int, db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    route = db.query(RentalRoute).filter(RentalRoute.id == route_id).first()
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    db.delete(route)
    record_admin_action(db, admin, "route.deleted", "route", route_id)
    db.commit()

@app.get("/api/reviews", response_model=list[ReviewOut])
def list_reviews(db: Session = Depends(get_db)):
    return db.query(Review).filter(Review.approved == True).order_by(Review.created_at.desc()).all()

@app.post("/api/reviews", status_code=201)
def submit_review(payload: ReviewCreate, db: Session = Depends(get_db)):
    review = Review(**payload.model_dump())
    db.add(review)
    db.commit()
    return {"message": "Thanks for sharing your feedback. It will be reviewed before publication."}

@app.get("/api/admin/reviews", response_model=list[ReviewOut])
def admin_reviews(db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    return db.query(Review).order_by(Review.created_at.desc()).all()

@app.patch("/api/admin/reviews/{review_id}")
def moderate_review(review_id: int, approved: bool = Query(...), db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    review.approved = approved
    record_admin_action(db, admin, "review.moderated", "review", review_id)
    db.commit()
    return {"message": "Review moderation saved."}

@app.delete("/api/admin/reviews/{review_id}", status_code=204)
def delete_review(review_id: int, db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    db.delete(review)
    record_admin_action(db, admin, "review.deleted", "review", review_id)
    db.commit()

@app.get("/api/gallery", response_model=list[GalleryImageOut])
def list_gallery(db: Session = Depends(get_db)):
    return db.query(GalleryImage).filter(GalleryImage.active == True).order_by(GalleryImage.id.desc()).all()

@app.get("/api/admin/gallery", response_model=list[GalleryImageOut])
def admin_gallery(db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    return db.query(GalleryImage).order_by(GalleryImage.id.desc()).all()

@app.post("/api/admin/gallery", response_model=GalleryImageOut, status_code=201)
def add_gallery_image(payload: GalleryImageCreate, db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    if not payload.image_url.startswith(("https://", "/")):
        raise HTTPException(status_code=422, detail="Use a secure https image URL or an application-hosted path.")
    image = GalleryImage(**payload.model_dump())
    db.add(image)
    db.flush()
    record_admin_action(db, admin, "gallery.created", "gallery_image", image.id)
    db.commit()
    db.refresh(image)
    return image

@app.post("/api/admin/uploads", status_code=201)
async def upload_image(file: UploadFile = File(...), admin: Admin = Depends(current_admin)):
    allowed = {".jpg": ("image/jpeg",), ".jpeg": ("image/jpeg",), ".png": ("image/png",), ".webp": ("image/webp",)}
    extension = Path(file.filename or "").suffix.lower()
    if extension not in allowed or file.content_type not in allowed[extension]:
        raise HTTPException(status_code=415, detail="Upload a JPG, PNG, or WebP image.")
    content = await file.read(5 * 1024 * 1024 + 1)
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Images must be 5 MB or smaller.")
    valid_signature = (
        (extension in [".jpg", ".jpeg"] and content.startswith(b"\xff\xd8\xff")) or
        (extension == ".png" and content.startswith(b"\x89PNG\r\n\x1a\n")) or
        (extension == ".webp" and content.startswith(b"RIFF") and content[8:12] == b"WEBP")
    )
    if not valid_signature:
        raise HTTPException(status_code=415, detail="The image content does not match its file type.")
    filename = f"{token_urlsafe(18)}{extension}"
    (UPLOAD_DIR / filename).write_bytes(content)
    return {"url": f"/uploads/{filename}"}

@app.delete("/api/admin/gallery/{image_id}", status_code=204)
def delete_gallery_image(image_id: int, db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    image = db.query(GalleryImage).filter(GalleryImage.id == image_id).first()
    if not image:
        raise HTTPException(status_code=404, detail="Image not found")
    db.delete(image)
    record_admin_action(db, admin, "gallery.deleted", "gallery_image", image_id)
    db.commit()

@app.post("/api/contact", status_code=201)
def submit_contact_message(payload: ContactMessageCreate, db: Session = Depends(get_db)):
    message = ContactMessage(**payload.model_dump())
    db.add(message)
    db.commit()
    return {"message": "Thanks for getting in touch. Your note has been sent to the rental team."}

@app.get("/api/admin/contact", response_model=list[ContactMessageOut])
def admin_contact_messages(db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    return db.query(ContactMessage).order_by(ContactMessage.created_at.desc()).all()

@app.patch("/api/admin/contact/{message_id}")
def mark_contact_read(message_id: int, read: bool = Query(True), db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    message = db.query(ContactMessage).filter(ContactMessage.id == message_id).first()
    if not message:
        raise HTTPException(status_code=404, detail="Contact message not found")
    message.read = read
    record_admin_action(db, admin, "contact.read_updated", "contact_message", message_id)
    db.commit()
    return {"message": "Contact message updated."}

@app.get("/api/admin/summary")
def admin_summary(db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    bookings = db.query(Booking).all()
    return {
        "total_bookings": len(bookings),
        "pending": sum(b.status == "pending" for b in bookings),
        "approved": sum(b.status == "approved" for b in bookings),
        "rejected": sum(b.status == "rejected" for b in bookings),
        "cancelled": sum(b.status == "cancelled" for b in bookings),
        "completed": sum(b.status == "completed" for b in bookings),
        "available_bikes": db.query(Bike).filter(Bike.active == True).count(),
        "unavailable_bikes": db.query(Bike).filter(Bike.active == False).count(),
        "known_revenue": round(sum((b.quoted_price or 0) for b in bookings if b.status in ["approved", "completed"]), 2),
        "revenue_note": "Revenue is estimated from configured rental rates; record actual payments separately."
    }

@app.get("/api/admin/audit-logs")
def admin_audit_logs(limit: int = Query(100, ge=1, le=500), db: Session = Depends(get_db), admin: Admin = Depends(current_admin)):
    return db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()

@app.get("/{path:path}")
def frontend_route(path: str):
    # Let API misses stay API 404s instead of returning the SPA document.
    if path == "api" or path.startswith("api/") or path == "uploads" or path.startswith("uploads/"):
        raise HTTPException(status_code=404, detail="Not found")
    index = FRONTEND_DIST / "index.html"
    if index.is_file():
        return FileResponse(index)
    raise HTTPException(status_code=404, detail="Not found")
