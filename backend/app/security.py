from datetime import datetime, timedelta, timezone
from hashlib import sha256
from jose import jwt, JWTError
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from .database import get_db, settings
from .models import Admin

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/admin/login")

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(password: str, hashed: str) -> bool:
    return pwd_context.verify(password, hashed)

def create_access_token(subject: str, password_hash: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=8)
    token_version = sha256(password_hash.encode()).hexdigest()
    return jwt.encode({"sub": subject, "pwdv": token_version, "exp": expire}, settings.secret_key, algorithm="HS256")

def current_admin(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    error = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired login")
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
        email = payload.get("sub")
        if not email:
            raise error
    except JWTError:
        raise error
    admin = db.query(Admin).filter(Admin.email == email).first()
    token_version = sha256(admin.password_hash.encode()).hexdigest() if admin else ""
    if not admin or payload.get("pwdv") != token_version:
        raise error
    return admin
