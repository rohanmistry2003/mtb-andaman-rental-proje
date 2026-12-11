from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .database import Base

def utcnow():
    return datetime.now(timezone.utc)

class Admin(Base):
    __tablename__ = "admins"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    admin_id: Mapped[int | None] = mapped_column(ForeignKey("admins.id", ondelete="SET NULL"), nullable=True, index=True)
    action: Mapped[str] = mapped_column(String(100), index=True)
    record_type: Mapped[str] = mapped_column(String(80), default="")
    record_id: Mapped[str] = mapped_column(String(80), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)
    admin: Mapped["Admin | None"] = relationship()

class Bike(Base):
    __tablename__ = "bikes"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    model: Mapped[str] = mapped_column(String(120), default="Mountain bike")
    description: Mapped[str] = mapped_column(Text, default="")
    gears: Mapped[str] = mapped_column(String(80), default="To be updated")
    frame_size: Mapped[str] = mapped_column(String(80), default="To be confirmed")
    wheel_size: Mapped[str] = mapped_column(String(80), default="To be confirmed")
    features: Mapped[str] = mapped_column(Text, default="")
    image_url: Mapped[str] = mapped_column(String(500), default="")
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    hourly_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    half_day_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    full_day_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    security_deposit: Mapped[float | None] = mapped_column(Float, nullable=True)
    late_fee_per_hour: Mapped[float | None] = mapped_column(Float, nullable=True)

class Booking(Base):
    __tablename__ = "bookings"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    reference: Mapped[str] = mapped_column(String(20), unique=True, index=True)
    bike_id: Mapped[int] = mapped_column(ForeignKey("bikes.id"))
    customer_name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str] = mapped_column(String(30))
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    duration_hours: Mapped[float] = mapped_column(Float)
    quoted_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    customer_message: Mapped[str] = mapped_column(Text, default="")
    lookup_token_hash: Mapped[str] = mapped_column(String(64), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    bike: Mapped["Bike"] = relationship()

class RentalRoute(Base):
    __tablename__ = "routes"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(160))
    start_location: Mapped[str] = mapped_column(String(160))
    end_location: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text, default="")
    distance_note: Mapped[str] = mapped_column(String(120), default="To be verified")
    duration_note: Mapped[str] = mapped_column(String(120), default="To be verified")
    map_url: Mapped[str] = mapped_column(String(500), default="")
    photo_url: Mapped[str] = mapped_column(String(500), default="")
    difficulty: Mapped[str] = mapped_column(String(80), default="To be verified")
    road_condition: Mapped[str] = mapped_column(String(160), default="To be verified")
    terrain: Mapped[str] = mapped_column(String(160), default="To be verified")
    best_time: Mapped[str] = mapped_column(String(160), default="To be verified")
    safety_note: Mapped[str] = mapped_column(Text, default="Check local conditions before riding.")
    active: Mapped[bool] = mapped_column(Boolean, default=True)

class Review(Base):
    __tablename__ = "reviews"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    customer_name: Mapped[str] = mapped_column(String(100))
    rating: Mapped[int] = mapped_column(Integer)
    comment: Mapped[str] = mapped_column(Text)
    approved: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

class GalleryImage(Base):
    __tablename__ = "gallery_images"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    image_url: Mapped[str] = mapped_column(String(500))
    category: Mapped[str] = mapped_column(String(60), default="Island Landscapes")
    alt_text: Mapped[str] = mapped_column(String(180), default="Andaman island cycling")
    active: Mapped[bool] = mapped_column(Boolean, default=True)

class ContactMessage(Base):
    __tablename__ = "contact_messages"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255))
    phone: Mapped[str] = mapped_column(String(30), default="")
    message: Mapped[str] = mapped_column(Text)
    read: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
