"""
PCWIP Authentication & Role-Based Access Control (RBAC) Module
Uses bcrypt for secure password hashing and PyJWT for signed tokens.
"""

import os
import time
from datetime import datetime, timedelta
from typing import Optional, Dict, List
import jwt
import bcrypt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel

# Secret key & token config
SECRET_KEY = os.getenv("PCWIP_SECRET_KEY", "pcwip-secret-key-cybercrime-intelligence-2026-auth")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 Hours

security = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    """Hash plain password with bcrypt salt."""
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify plain password against bcrypt hash."""
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False


# Pre-hashed Demo Users Store (Bcrypt hashed, no plaintext)
DEMO_USERS_DB: Dict[str, dict] = {
    "officer1": {
        "username": "officer1",
        "hashed_password": hash_password("pass123"),
        "full_name": "Inspector R. Patil",
        "role": "LEA Officer",
        "badge_number": "MH-CYBER-8821",
        "unit": "Pune Cyber Crime Cell",
        "status": "Active",
        "created_at": "2026-01-15"
    },
    "officer2": {
        "username": "officer2",
        "hashed_password": hash_password("pass123"),
        "full_name": "Sub-Inspector S. Shinde",
        "role": "LEA Officer",
        "badge_number": "MH-CYBER-9402",
        "unit": "Mumbai Cyber Crime Cell",
        "status": "Active",
        "created_at": "2026-02-10"
    },
    "admin1": {
        "username": "admin1",
        "hashed_password": hash_password("adminpass"),
        "full_name": "Chief Admin K. Deshmukh",
        "role": "Admin",
        "badge_number": "HQ-ADMIN-001",
        "unit": "Cyber Defense Command HQ",
        "status": "Active",
        "created_at": "2026-01-01"
    }
}


class LoginRequest(BaseModel):
    username: str
    password: str


class UserProfile(BaseModel):
    username: str
    full_name: str
    role: str
    badge_number: str
    unit: str
    status: str
    created_at: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserProfile


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "iat": datetime.utcnow()})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> dict:
    """Dependency to validate JWT and retrieve current authenticated user."""
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None or username not in DEMO_USERS_DB:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token claims",
                headers={"WWW-Authenticate": "Bearer"},
            )
        user = DEMO_USERS_DB[username].copy()
        user.pop("hashed_password", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


def require_admin(current_user: dict = Depends(get_current_user)) -> dict:
    """Dependency to restrict access to Admin role only."""
    if current_user.get("role") != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrative privileges required to access this resource"
        )
    return current_user
