from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field

class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)

class PasswordChange(BaseModel):
    current_password: str = Field(min_length=8)
    new_password: str = Field(min_length=12, max_length=128)

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"

class BikeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    model: str
    description: str
    gears: str
    frame_size: str = "To be confirmed"
    wheel_size: str = "To be confirmed"
    features: str = ""
    image_url: str
    active: bool
    hourly_rate: float | None
    half_day_rate: float | None
    full_day_rate: float | None
    security_deposit: float | None
    late_fee_per_hour: float | None

class BikeUpdate(BaseModel):
    name: str | None = None
    model: str | None = None
    description: str | None = None
    gears: str | None = None
    frame_size: str | None = None
    wheel_size: str | None = None
    features: str | None = None
    image_url: str | None = None
    active: bool | None = None
    hourly_rate: float | None = Field(default=None, ge=0)
    half_day_rate: float | None = Field(default=None, ge=0)
    full_day_rate: float | None = Field(default=None, ge=0)
    security_deposit: float | None = Field(default=None, ge=0)
    late_fee_per_hour: float | None = Field(default=None, ge=0)

class BikeCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    model: str = "Mountain bike"
    description: str = ""
    gears: str = "To be confirmed"
    frame_size: str = "To be confirmed"
    wheel_size: str = "To be confirmed"
    features: str = ""
    image_url: str = ""
    active: bool = True
    hourly_rate: float | None = Field(default=None, ge=0)
    half_day_rate: float | None = Field(default=None, ge=0)
    full_day_rate: float | None = Field(default=None, ge=0)
    security_deposit: float | None = Field(default=None, ge=0)
    late_fee_per_hour: float | None = Field(default=None, ge=0)

class BookingCreate(BaseModel):
    bike_id: int
    customer_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=7, max_length=30)
    email: EmailStr | None = None
    start_at: datetime
    duration_hours: float = Field(gt=0, le=24)
    customer_message: str = Field(default="", max_length=1000)

class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    reference: str
    bike_id: int
    customer_name: str
    phone: str
    email: str | None
    start_at: datetime
    end_at: datetime
    duration_hours: float
    quoted_price: float | None
    status: str
    customer_message: str = ""

class BookingCreated(BookingOut):
    lookup_token: str

class BookingLookupIn(BaseModel):
    reference: str = Field(min_length=8, max_length=24)
    lookup_token: str = Field(min_length=32, max_length=128)

class StatusUpdate(BaseModel):
    status: str

class RouteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    start_location: str
    end_location: str
    description: str
    distance_note: str
    duration_note: str
    map_url: str
    photo_url: str = ""
    difficulty: str = "To be verified"
    road_condition: str = "To be verified"
    terrain: str = "To be verified"
    best_time: str = "To be verified"
    safety_note: str = "Check local conditions before riding."
    active: bool

class RouteCreate(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    start_location: str = Field(min_length=2, max_length=160)
    end_location: str = Field(min_length=2, max_length=160)
    description: str = ""
    distance_note: str = "To be verified"
    duration_note: str = "To be verified"
    map_url: str = ""
    photo_url: str = ""
    difficulty: str = "To be verified"
    road_condition: str = "To be verified"
    terrain: str = "To be verified"
    best_time: str = "To be verified"
    safety_note: str = "Check local conditions before riding."
    active: bool = True

class RouteUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=160)
    start_location: str | None = Field(default=None, min_length=2, max_length=160)
    end_location: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=5000)
    distance_note: str | None = Field(default=None, max_length=120)
    duration_note: str | None = Field(default=None, max_length=120)
    map_url: str | None = Field(default=None, max_length=500)
    photo_url: str | None = Field(default=None, max_length=500)
    difficulty: str | None = Field(default=None, max_length=80)
    road_condition: str | None = Field(default=None, max_length=160)
    terrain: str | None = Field(default=None, max_length=160)
    best_time: str | None = Field(default=None, max_length=160)
    safety_note: str | None = Field(default=None, max_length=5000)
    active: bool | None = None

class ReviewCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=100)
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=10, max_length=2000)

class ReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    customer_name: str
    rating: int
    comment: str
    created_at: datetime
    approved: bool = False

class GalleryImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    image_url: str
    category: str
    alt_text: str
    active: bool

class GalleryImageCreate(BaseModel):
    image_url: str = Field(min_length=8, max_length=500)
    category: str = Field(min_length=2, max_length=60)
    alt_text: str = Field(min_length=2, max_length=180)
    active: bool = True

class ContactMessageCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(default="", max_length=30)
    message: str = Field(min_length=10, max_length=3000)

class ContactMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: EmailStr
    phone: str
    message: str
    read: bool
    created_at: datetime
